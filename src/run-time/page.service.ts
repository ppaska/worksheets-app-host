import { Interpreter, jsPython } from 'jspython-interpreter';
import { PageInfo } from './app-runner.models';
import { AstBlock } from 'jspython-interpreter/dist/common';
import { render } from './render/render';

export class PageService {
  private readonly interpreter: Interpreter;
  private readonly astBlock: AstBlock;
  private readonly dataContext = {};

  constructor(private hostElement: HTMLElement, private readonly pageInfo: PageInfo) {
    this.interpreter = this.createInterpreter();
    this.astBlock = this.interpreter.parse(pageInfo.jspyScript, pageInfo.jspyPath);
  }

  async render(): Promise<void> {
    await this.runJspyFunc('onLoad');
    render(this.hostElement, this.pageInfo.htmlBody, this.dataContext)
  }

  private runJspyFunc(funcName: string, ignoreNotFoundError: boolean = false): Promise<void> {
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
        .evalAsync(this.astBlock, scope, [funcName], this.pageInfo.jspyPath)
        .then();
    } else {
      this.interpreter.eval(this.astBlock, scope, [funcName], this.pageInfo.jspyPath);
      return Promise.resolve();
    }
  }

  private createInterpreter(): Interpreter {
    return jsPython();
  }
}
