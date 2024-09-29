import { Observable } from 'rxjs';
import {
  BindInfo,
  applyBindings,
  getKeysToResolve,
  getPropertyName,
  resolveBrackets,
  setOptions,
  setPropertyValue
} from './common';
import { toCamelCase } from '../../common/utils';

export class Renderer {
  private readonly bindingsMap: Record<string, BindInfo[]> = {};

  readonly #dataContext: Record<string, unknown> = new Proxy<Record<string, unknown>>(
    {},
    {
      set: (target, prop: string, value) => {
        target[prop] = value;
        this.setBinding(prop);
        return true;
      },
      get(target, prop: string) {
        return target[prop];
      }
    }
  );

  get dataContext(): Record<string, unknown> {
    return this.#dataContext;
  }

  constructor(
    private hostElement: HTMLElement,
    private onEvent: (funcName: string, ev: Event) => void | Promise<void>
  ) {}

  setBinding(bindingKey: string): void {
    const bindings = this.bindingsMap[bindingKey];

    if (!bindings) {
      return;
    }

    // applyBindings
    for (let i = 0; i < bindings.length; i++) {
      applyBindings(bindings[i], this.#dataContext, bindingKey);
    }
  }

  render(renderElement: HTMLElement): void {
    this.hostElement.innerHTML = renderElement.innerHTML;

    // initialize bindings
    this.traverseDomElements(this.hostElement.children, this.#dataContext, this.bindingsMap);
  }

  private traverseDomElements(
    elms: HTMLCollection,
    dataContext: Record<string, unknown>,
    bindInfo: Record<string, BindInfo[]>
  ) {
    for (let i = 0; i < elms.length; i++) {
      const elm = elms[i];

      this.processElement(elm as HTMLElement, dataContext);

      if (this.isTraverseAllowed(elm) && elm.childNodes?.length) {
        this.traverseDomElements(elm.children, dataContext, bindInfo);
      }
    }
  }

  private isTraverseAllowed(elm: Element): boolean {
    return (elm as unknown as Record<string, unknown>)?.['__noTraverse'] !== true;
  }

  private processElement(
    elm: HTMLElement,
    dataContext: Record<string, unknown>
  ): void {
    const attribs = Array.from(elm.attributes);

    this.processAttributes(elm, attribs, dataContext);

    // {{ resolveBrackets }}
    if (!elm.children?.length && elm.textContent && elm.textContent.indexOf('{{') >= 0) {
      const keys = getKeysToResolve(elm.textContent);

      for (let i = 0; i < keys.length; i++) {
        this.addBindings(keys[i], { textTemplate: elm.textContent, htmlElement: elm });
      }
      elm.textContent = resolveBrackets(elm.textContent, dataContext);
    }
  }

  private addBindings(key: string, bInfo: BindInfo): void {
    if (!this.bindingsMap[key]) {
      this.bindingsMap[key] = [];
    }
    this.bindingsMap[key].push(bInfo);
  }

  private processAttributes(
    elm: HTMLElement,
    attribs: Attr[],
    dataContext: Record<string, unknown>
  ) {
    for (let i = 0; i < attribs.length; i++) {
      const aName = toCamelCase(attribs[i].name);
      const aValue = attribs[i].value;

      //getAttachedAttribute(aName)?.processAttribute(elm, aValue, dataContext, addBindings);

      // two way binging for input elements
      if (aName === ':bind' && elm.tagName === 'INPUT') {
        setPropertyValue(elm, 'value', dataContext[aValue]);
        this.addBindings(aValue, { htmlElement: elm, attribuleName: 'value' });
        elm.oninput = ev => (dataContext[aValue] = (ev.target as HTMLInputElement).value);
        continue;
      }

      // two way binging for SELECT elements
      if (aName === ':bind' && elm.tagName === 'SELECT') {
        setPropertyValue(elm, 'value', dataContext[aValue]);
        this.addBindings(aValue, { htmlElement: elm, attribuleName: 'value' });

        elm.onchange = ev => (dataContext[aValue] = (ev.target as HTMLSelectElement).value);

        continue;
      }

      // two way binging for SELECT elements
      if (aName === ':options' && elm.tagName === 'SELECT') {
        setOptions(elm as HTMLSelectElement, dataContext[aValue] as unknown[]);
        this.addBindings(aValue, { htmlElement: elm, setOptions: true });
        continue;
      }

      // set properties to bind (one way)
      if (aName.startsWith(':')) {
        const jsProp = aName.substring(aName.indexOf(':') + 1);

        setPropertyValue(elm, getPropertyName(jsProp), dataContext[aValue]);
        this.addBindings(aValue, { htmlElement: elm, attribuleName: jsProp });
        continue;
      }

      // set style properties to bind (one way)
      if (aName.startsWith('style:')) {
        const jsProp = aName.substring(aName.indexOf(':') + 1);

        setPropertyValue(elm.style, getPropertyName(jsProp), dataContext[aValue]);
        this.addBindings(aValue, { htmlElement: elm, styleProperty: jsProp });
        continue;
      }

      // raise events on all 'jspy:*' attributes
      if (aName.startsWith('jspy:')) {
        const jsEvent = aName.substring(aName.indexOf(':') + 1);
        let fName = aValue;
        if (fName.indexOf('(') > 0) {
          fName = fName.substring(0, fName.indexOf('('));
        }

        setPropertyValue(elm, jsEvent, (ev: Event) => this.onEvent(fName, ev));
        continue;
      }
    }
  }
}
function getAttachedAttribute(aName: string) {
  return {
    processAttribute: (
      elm: HTMLElement,
      aValue: string,
      dataContext: Record<string, unknown>,
      addBindings: (key: string, bInfo: BindInfo) => void
    ) => {
      // Example implementation: log the attribute processing
      console.log(`Processing attribute ${aName} with value ${aValue}`);
      // Add your custom attribute processing logic here
    }
  };
}
