import { Interpreter, jsPython } from 'jspython-interpreter';
import { PageInfo } from './app-runner.models';
import { AstBlock } from 'jspython-interpreter/dist/common';
import { Renderer } from './render/renderer';

export class PageService {
  private readonly interpreter: Interpreter;
  private readonly astBlock: AstBlock;
  private readonly dataContext: Object = new Proxy<Object>(
    {},
    {
      set(target, prop, value, receiver) {
        (target as any)[prop] = value;
        console.log(`property set: ${prop as any} = ${value}`);
        return true;
      },
      get(target, prop) {
        return (target as any)[prop];
      }
    }
  );

  constructor(private hostElement: HTMLElement, private readonly pageInfo: PageInfo) {
    this.interpreter = this.createInterpreter();
    this.astBlock = this.interpreter.parse(pageInfo.jspyScript, pageInfo.jspyPath);
  }

  async render(): Promise<void> {
    await this.runJspyFunc('onLoad', null, false);
    new Renderer(this.hostElement, (fName, ev) => this.onEvent(fName, ev), this.dataContext).render(
      this.pageInfo.htmlBody
    );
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

    const scope = { print: console.log, dataContext: this.dataContext };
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
