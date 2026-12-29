import Alpine from 'alpinejs';
import { jsPython } from 'jspython-interpreter';
import { AstBlock } from 'jspython-interpreter/dist/common';
import { PageInfo } from '../app-runner.models';
import { toCamelCase } from '../../common/utils';

// Alpine.js as the rendering engine, with JSPython as its expression language.
// Pages opt in with <body renderer="alpine">; other pages keep using Renderer.
//
// - template expressions (x-text, x-for, @click, ...) are evaluated by JSPython, synchronously,
//   so Alpine tracks what they read
// - the page script runs once per navigation; its functions are callable from templates
// - `dataContext` is one Alpine-reactive object shared by the script and the template

type Scope = Record<string, unknown>;
type AlpineElement = Parameters<typeof Alpine.destroyTree>[0];
type Receiver = (value: unknown) => void;

interface EvalExtras {
  scope?: object;
  params?: unknown[];
}

interface ActivePage {
  dataContext: Scope;
  globals: Scope;
  funcs: Scope;
}

interface CompiledExpression {
  ast: AstBlock;
  // identifiers the expression mentions: only these are read from Alpine's scope,
  // so an expression depends on what it uses and nothing else
  names: string[];
}

const interpreter = jsPython();
const compiled = new Map<string, CompiledExpression>();

let activePage: ActivePage | undefined;
let started = false;
let navigation = 0;

export async function renderAlpinePage(
  hostElement: HTMLElement,
  pageInfo: PageInfo,
  createScope: (dataContext: Scope) => Scope
): Promise<void> {
  start();

  const host = hostElement as AlpineElement;
  const token = ++navigation;
  const dataContext = Alpine.reactive<Scope>({});
  const globals = createScope(dataContext);
  let errorMessage = '';
  let funcs: Scope = {};

  try {
    funcs = await runScript(pageInfo, globals);
    if (typeof funcs.onLoad === 'function') {
      await funcs.onLoad();
    }
  } catch (error) {
    errorMessage = toMessage(error);
    console.error(`[jspy] ${errorMessage}`);
  }

  // a newer navigation started while this page was loading
  if (token !== navigation) {
    return;
  }

  // tear down the previous page before its state goes away
  Alpine.destroyTree(host);
  hostElement.innerHTML = '';

  if (errorMessage) {
    releaseAlpineHost(hostElement);
    const pre = document.createElement('pre');
    pre.className = 'alert alert-danger m-3';
    pre.textContent = errorMessage;
    hostElement.appendChild(pre);
    return;
  }

  activePage = { dataContext, globals, funcs };
  delete host._x_ignore;
  host._x_dataStack = [dataContext];
  hostElement.innerHTML = pageInfo.htmlBody.innerHTML;
  Alpine.initTree(host);
}

// Called before a page is rendered by the classic Renderer. Alpine observes the whole
// document, and the classic `:prop="key"` syntax would look like Alpine bindings to it.
export function releaseAlpineHost(hostElement: HTMLElement): void {
  const host = hostElement as AlpineElement;
  navigation++;
  if (started) {
    Alpine.destroyTree(host);
  }
  host._x_ignore = true;
  delete host._x_dataStack;
  activePage = undefined;
}

function start(): void {
  if (started) {
    return;
  }
  started = true;

  Alpine.setEvaluator(evaluator as Parameters<typeof Alpine.setEvaluator>[0]);

  // Components that own their inner markup (ag-grid, tab-panel) are bound themselves, but
  // not walked into. Their children are flagged, not the component: Alpine's ignore flag
  // also switches off the directives of the element that carries it.
  Alpine.interceptInit((el, skip) => {
    if ((el as unknown as Scope).__noTraverse === true) {
      skip();
      for (const child of Array.from(el.children)) {
        (child as AlpineElement)._x_ignore = true;
      }
    }
  });

  // x-prop:row-data="orders" sets a DOM / component *property*; Alpine's :attr sets attributes
  Alpine.directive('prop', (el, { value, expression }, { evaluateLater, effect }) => {
    const propertyName = toCamelCase(value);
    const getValue = evaluateLater<unknown>(expression);

    effect(() =>
      getValue(v => {
        // components get plain objects, not reactive proxies; walking the array also
        // makes push / splice re-run this effect
        (el as unknown as Scope)[propertyName] = Array.isArray(v)
          ? v.map(item => Alpine.raw(item))
          : Alpine.raw(v);
      })
    );
  });

  Alpine.start();
}

// Runs the page module once and returns its functions as plain JS callables.
async function runScript(pageInfo: PageInfo, globals: Scope): Promise<Scope> {
  const funcs: Scope = {};

  if (!pageInfo.jspyScript) {
    return funcs;
  }

  const ast = interpreter.parse(pageInfo.jspyScript, pageInfo.jspyPath);
  let moduleScope: { get(key: string): unknown } | undefined;

  await interpreter.evalAsync(ast, globals, undefined, pageInfo.jspyPath, ctx => {
    moduleScope = ctx.blockScope;
  });

  for (const func of ast.funcs || []) {
    const name = func.funcAst.name;
    funcs[name] = moduleScope?.get(name);
  }

  return funcs;
}

function compile(expression: string): CompiledExpression {
  let hit = compiled.get(expression);

  if (!hit) {
    hit = {
      ast: interpreter.parse(expression, 'template'),
      names: Array.from(new Set(expression.match(/[A-Za-z_$][\w$]*/g) || []))
    };
    compiled.set(expression, hit);
  }

  return hit;
}

function evaluator(el: AlpineElement, expression?: string | (() => unknown)) {
  const magics: Scope = {};
  Alpine.injectMagics(magics, el);
  const dataStack = [magics, ...Alpine.closestDataStack(el)] as Scope[];

  return (receiver: Receiver = () => {}, { scope = {}, params = [] }: EvalExtras = {}): void => {
    try {
      const merged = Alpine.mergeProxies([scope as Scope, ...dataStack]);

      // Alpine passes functions for some of its internal expressions
      if (typeof expression === 'function') {
        settle(expression.apply(merged, params as []), receiver, el, String(expression));
        return;
      }

      if (!expression || !activePage) {
        receiver(undefined);
        return;
      }

      const { ast, names } = compile(expression);
      const { globals, funcs } = activePage;
      const evalScope: Scope = { ...globals, ...funcs };

      for (const name of names) {
        if (name in merged) {
          evalScope[name] = merged[name];
        }
      }

      const before: Scope = {};
      for (const name of names) {
        before[name] = evalScope[name];
      }

      let result = interpreter.eval(ast, evalScope, undefined, 'template');

      // `count = count + 1`, or x-model's `name = __placeholder`: JSPython assigned a local
      // variable, so names that changed are copied back to the reactive state
      const after = interpreter.lastExecutionContext || {};
      for (const name of names) {
        if (name in after && after[name] !== before[name]) {
          merged[name] = after[name];
        }
      }

      // `@click="save"`, a bare function reference, is called with the event
      if (typeof result === 'function') {
        result = result.apply(merged, params);
      }

      settle(result, receiver, el, expression);
    } catch (error) {
      report(error, el, String(expression));
    }
  };
}

function settle(result: unknown, receiver: Receiver, el: AlpineElement, expression: string): void {
  if (result instanceof Promise) {
    result.then(receiver).catch(error => report(error, el, expression));
  } else {
    receiver(result);
  }
}

function report(error: unknown, el: AlpineElement, expression: string): void {
  console.error(`[jspy] ${toMessage(error)}\n  in expression: ${expression}\n  on element:`, el);
}

function toMessage(error: unknown): string {
  return String((error as Error)?.message ?? error);
}
