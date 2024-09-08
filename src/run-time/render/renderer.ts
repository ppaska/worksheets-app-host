import {
  BindInfo,
  applyBindings,
  getKeysToResolve,
  getValue,
  resolveBrackets,
  toStringValue
} from './common';

export class Renderer {
  constructor(
    private hostElement: HTMLElement,
    private onEvent: (funcName: string, ev: Event) => void | Promise<void>,
    private readonly dataContext: Object
  ) {

  }

  render(renderElement: HTMLElement): void {
    this.hostElement.innerHTML = renderElement.innerHTML;

    const bindings: Record<string, BindInfo[]> = {};

    // initialize bindings
    this.traverseDomElements(this.hostElement.children, this.dataContext, bindings);

    // return new Proxy(dataContext, {
    //   set: (obj: Object, key: string, value): any => {
    //     // Update the property
    //     (obj as any)[key] = value;

    //     // applyBindings
    //     if (bindings[key]) {
    //       bindings[key].forEach(b => applyBindings(key, value, b, dataContext));
    //     }
    //   }
    // });
  }

  private traverseDomElements(
    elms: HTMLCollection,
    dataContext: Object,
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
    dataContext: Object,
    bindings: Record<string, BindInfo[]>
  ): void {
    function addBindings(key: string, bInfo: BindInfo): void {
      if (!bindings[key]) {
        bindings[key] = [];
      }
      bindings[key].push(bInfo);
    }

    if (elm.hasAttribute(':repeat')) {
      const bKey = elm.getAttribute(':repeat') as string;

      elm.removeAttribute(':repeat');

      const items = getValue(dataContext, bKey);

      for (let j = 0; j < items.length; j++) {
        const newNode = elm.cloneNode(true);

        elm.parentElement?.appendChild(newNode);
      }
    }

    // input :bind
    if (elm instanceof HTMLInputElement && elm.hasAttribute(':bind')) {
      const bKey = elm.getAttribute(':bind') as string;
      addBindings(bKey, { htmlElement: elm });
      (elm as HTMLInputElement).value = toStringValue(getValue(dataContext, bKey));
      (elm as HTMLInputElement).oninput = e => {
        const htmlInput = e.target as HTMLInputElement;
        const bindKey = htmlInput.getAttribute(':bind');

        if (bindKey && bindings[bindKey]) {
          bindings[bindKey].forEach(b => applyBindings(bindKey, htmlInput.value, b, dataContext));
        }
      };
    }

    // input :bind
    if (elm instanceof HTMLSelectElement && elm.hasAttribute(':bind')) {
      const bKey = elm.getAttribute(':bind') as string;
      addBindings(bKey, { htmlElement: elm });
      (elm as HTMLSelectElement).value = toStringValue(getValue(dataContext, bKey));
      (elm as HTMLSelectElement).onchange = e => {
        const htmlInput = e.target as HTMLInputElement;
        const bindKey = htmlInput.getAttribute(':bind');

        (elm as HTMLSelectElement).onchange = (ev: Event) => ev.target;

        if (bindKey && bindings[bindKey]) {
          bindings[bindKey].forEach(b => applyBindings(bindKey, htmlInput.value, b, dataContext));
        }
      };
    }

    const attribs = Array.from(elm.attributes);

    // set properties to bind
    attribs
      .filter(a => a.name.startsWith(':') && !a.name.startsWith(':bind'))
      .forEach(a => {
        const jsProp = a.name.substring(a.name.indexOf(':') + 1);
        (elm as any)[jsProp] = getValue(dataContext, a.value);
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

        (elm as any)[jsEvent] = (ev: Event) => this.onEvent(fName, ev);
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
