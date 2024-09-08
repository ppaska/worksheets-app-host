import { BindInfo, resolveBrackets } from './common';
import { BaseHtmlElement, HtmlInput } from './input';

function getHtmlControl(elm: HTMLElement): BaseHtmlElement<HTMLElement> | undefined {
  if (elm instanceof HTMLInputElement) {
    return new HtmlInput();
  }

  return;
}

export class Binder {
  private bindings: Record<string, BindInfo[]> = {};

  addBindings(key: string, bInfo: BindInfo): void {
    if (!this.bindings[key]) {
      this.bindings[key] = [];
    }
    this.bindings[key].push(bInfo);
  }

  applyBindings(bindKey: string, value: any, dataContext: Object): void {
    (dataContext as any)[bindKey] = value;

    if (bindKey && this.bindings[bindKey]) {
      this.bindings[bindKey].forEach(b => {
        getHtmlControl(b.htmlElement)?.applyBinding(b.htmlElement, bindKey, value);
        if(!!b.textTemplate){
          b.htmlElement.textContent = resolveBrackets(b.textTemplate!, dataContext)          
        }
      });
    }
  }
}
