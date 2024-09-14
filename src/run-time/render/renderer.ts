import {
  BindInfo,
  applyBindings,
  getKeysToResolve,
  getPropertyName,
  resolveBrackets,
  setValue
} from './common';

export class Renderer {
  private readonly bindingsMap: Record<string, BindInfo[]> = {};

  constructor(
    private hostElement: HTMLElement,
    private onEvent: (funcName: string, ev: Event) => void | Promise<void>,
    private readonly dataContext: Record<string, unknown>
  ) {}

  setBinding(bindingKey: string): void {
    const bindings = this.bindingsMap[bindingKey];

    if (!bindings) {
      return;
    }

    // applyBindings
    for (let i = 0; i < bindings.length; i++) {
      applyBindings(bindings[i], this.dataContext, bindingKey);
    }
  }

  render(renderElement: HTMLElement): void {
    this.hostElement.innerHTML = renderElement.innerHTML;

    // initialize bindings
    this.traverseDomElements(this.hostElement.children, this.dataContext, this.bindingsMap);
  }

  private traverseDomElements(
    elms: HTMLCollection,
    dataContext: Record<string, unknown>,
    bindInfo: Record<string, BindInfo[]>
  ) {
    for (let i = 0; i < elms.length; i++) {
      const elm = elms[i];

      this.processElement(elm as HTMLElement, dataContext, bindInfo);

      if (elm.childNodes?.length) {
        this.traverseDomElements(elm.children, dataContext, bindInfo);
      }
    }
  }

  private processElement(
    elm: HTMLElement,
    dataContext: Record<string, unknown>,
    bindingsMap: Record<string, BindInfo[]>
  ): void {
    function addBindings(key: string, bInfo: BindInfo): void {
      if (!bindingsMap[key]) {
        bindingsMap[key] = [];
      }
      bindingsMap[key].push(bInfo);
    }

    const attribs = Array.from(elm.attributes);

    // set properties to bind (one way)
    attribs
      .filter(a => a.name.startsWith(':') && !a.name.startsWith(':bind'))
      .forEach(a => {
        const jsProp = a.name.substring(a.name.indexOf(':') + 1);

        setValue(elm, getPropertyName(jsProp), dataContext[a.value]);
        addBindings(a.value, { htmlElement: elm, attribuleName: jsProp });
      });

    // set style properties to bind (one way)
    attribs
      .filter(a => a.name.startsWith('style:'))
      .forEach(a => {
        const jsProp = a.name.substring(a.name.indexOf(':') + 1);
        
        setValue(elm.style, getPropertyName(jsProp), dataContext[a.value]);
        addBindings(a.value, { htmlElement: elm, styleProperty: jsProp });
      });

    // raise events on all 'jspy:*' attributes
    attribs
      .filter(a => a.name.startsWith('jspy:'))
      .forEach(a => {
        const jsEvent = a.name.substring(a.name.indexOf(':') + 1);
        let fName = a.value;
        if (fName.indexOf('(') > 0) {
          fName = fName.substring(0, fName.indexOf('('));
        }

        setValue(elm, jsEvent, (ev: Event) => this.onEvent(fName, ev));
      });

    // {{ resolveBrackets }}
    if (!elm.children?.length && elm.textContent && elm.textContent.indexOf('{{') >= 0) {
      const keys = getKeysToResolve(elm.textContent);

      for (let i = 0; i < keys.length; i++) {
        addBindings(keys[i], { textTemplate: elm.textContent, htmlElement: elm });
      }
      elm.textContent = resolveBrackets(elm.textContent, dataContext);
    }
  }
}
