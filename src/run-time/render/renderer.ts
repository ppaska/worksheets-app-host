import {
  BindInfo,
  applyBindings,
  getKeysToResolve,
  getPropertyName,
  resolveBrackets,
  setOptions,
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

    for (let i = 0; i < attribs.length; i++) {
      const aName = attribs[i].name;
      const aValue = attribs[i].value;

      // two way binging for input elements
      if (aName === ':bind' && elm.tagName === 'INPUT') {
        setValue(elm, 'value', dataContext[aValue]);
        addBindings(aValue, { htmlElement: elm, attribuleName: 'value' });

        elm.oninput = ev => (ev.target as HTMLInputElement).value;

        continue;
      }

      // two way binging for SELECT elements
      if (aName === ':bind' && elm.tagName === 'SELECT') {
        setValue(elm, 'value', dataContext[aValue]);
        addBindings(aValue, { htmlElement: elm, attribuleName: 'value' });

        elm.onchange = ev => (dataContext[aValue] = (ev.target as HTMLSelectElement).value);

        continue;
      }

      // two way binging for SELECT elements
      if (aName === ':options' && elm.tagName === 'SELECT') {
        setOptions(elm as HTMLSelectElement, dataContext[aValue] as unknown[]);
        addBindings(aValue, { htmlElement: elm, setOptions: true });
        continue;
      }

      // set properties to bind (one way)
      if (aName.startsWith(':')) {
        const jsProp = aName.substring(aName.indexOf(':') + 1);

        setValue(elm, getPropertyName(jsProp), dataContext[aValue]);
        addBindings(aValue, { htmlElement: elm, attribuleName: jsProp });
        continue;
      }

      // set style properties to bind (one way)
      if (aName.startsWith('style:')) {
        const jsProp = aName.substring(aName.indexOf(':') + 1);

        setValue(elm.style, getPropertyName(jsProp), dataContext[aValue]);
        addBindings(aValue, { htmlElement: elm, styleProperty: jsProp });
        continue;
      }

      // raise events on all 'jspy:*' attributes
      if (aName.startsWith('jspy:')) {
        const jsEvent = aName.substring(aName.indexOf(':') + 1);
        let fName = aValue;
        if (fName.indexOf('(') > 0) {
          fName = fName.substring(0, fName.indexOf('('));
        }

        setValue(elm, jsEvent, (ev: Event) => this.onEvent(fName, ev));
        continue;
      }
    }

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
