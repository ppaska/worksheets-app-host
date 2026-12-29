import { Interpreter, jsPython } from 'jspython-interpreter';
import { PageInfo } from './app-runner.models';
import { AstBlock } from 'jspython-interpreter/dist/common';
import { Renderer } from './render/renderer';
import { format, toSeries } from '../common/utils';
import { setBaseUrl, sqlDataApi } from 'sql-data-api';

// the globals available to .jspy scripts, for both rendering engines
export function createScriptScope(dataContext: Record<string, unknown>): Record<string, unknown> {
  setBaseUrl('https://api.worksheet.systems');

  return {
    sqlDataApi,
    fetch,
    print: console.log,
    Object,
    dataContext,
    JSON: JSON,
    Number,
    format,
    dateTime: (p: unknown) => (p ? new Date(p as string) : new Date()),
    toSeries
  };
}

export class PageService {
  private readonly interpreter: Interpreter;
  private readonly astBlock: AstBlock;
  private readonly pageRenderer: Renderer;

  constructor(private hostElement: HTMLElement, private readonly pageInfo: PageInfo) {
    this.interpreter = this.createInterpreter();
    this.astBlock = this.interpreter.parse(pageInfo.jspyScript, pageInfo.jspyPath);
    this.pageRenderer = new Renderer(
      this.hostElement,
      (fName, ev) => this.onEvent(fName, ev)
    );
  }

  async render(): Promise<void> {
    // a page without a script has no onLoad to report as missing
    await this.runJspyFunc('onLoad', null, !this.pageInfo.jspyScript);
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

    const scope = createScriptScope(this.pageRenderer.dataContext);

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
