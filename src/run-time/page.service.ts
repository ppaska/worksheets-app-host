import { Interpreter, jsPython } from 'jspython-interpreter';
import { PageInfo } from './app-runner.models';
import { AstBlock } from 'jspython-interpreter/dist/common';
import { Renderer } from './render/renderer';
import { format, toSeries } from '../common/utils';

export class PageService {
  private readonly interpreter: Interpreter;
  private readonly astBlock: AstBlock;
  private readonly pageRenderer: Renderer;
  private readonly dataContext: Record<string, unknown> = new Proxy<Record<string, unknown>>(
    {},
    {
      set: (target, prop: string, value) => {
        target[prop] = value;
        this.pageRenderer.setBinding(prop);
        return true;
      },
      get(target, prop: string) {
        return target[prop];
      }
    }
  );

  constructor(private hostElement: HTMLElement, private readonly pageInfo: PageInfo) {
    this.interpreter = this.createInterpreter();
    this.astBlock = this.interpreter.parse(pageInfo.jspyScript, pageInfo.jspyPath);
    this.pageRenderer = new Renderer(
      this.hostElement,
      (fName, ev) => this.onEvent(fName, ev),
      this.dataContext
    );
  }

  async render(): Promise<void> {
    await this.runJspyFunc('onLoad', null, false);
    this.pageRenderer.render(this.pageInfo.htmlBody);
  }

  private onEvent(funcName: string, ev: Event): void | Promise<void> {
    this.runJspyFunc(funcName, ev);
  }

  private runJspyFunc(
    funcName: string,
    params?: unknown,
    ignoreNotFoundError: boolean = false
  ): Promise<void> {
    const fInfo = this.astBlock.funcs.find(f => f.funcAst.name === funcName);

    if (!fInfo) {
      if (!ignoreNotFoundError) {
        console.error(`Function '${funcName}' not found in '${this.astBlock.name}'`);
      }
      return Promise.resolve();
    }

    const scope = {
      fetch,
      print: console.log,
      Object,
      dataContext: this.dataContext,
      JSON: JSON,
      Number,
      format,
      dateTime: (p: unknown) => (p ? new Date(p as string) : new Date()),
      toSeries
    };

    if (fInfo?.isAsync) {
      return this.interpreter
        .evalAsync(this.astBlock, scope, [funcName, params], this.pageInfo.jspyPath)
        .then();
    } else {
      this.interpreter.eval(this.astBlock, scope, [funcName, params], this.pageInfo.jspyPath);
      return Promise.resolve();
    }
  }

  private createInterpreter(): Interpreter {
    return jsPython();
  }
}
