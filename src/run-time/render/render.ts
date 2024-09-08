import {
  BindInfo,
  applyBindings,
  getKeysToResolve,
  getValue,
  resolveBrackets,
  toStringValue
} from './common';

export function render(
  hostElement: HTMLElement,
  renderElement: HTMLElement,
  dataContext: Object
): Object {
  // should be a better way!
  hostElement.innerHTML = renderElement.innerHTML;

  const bindings: Record<string, BindInfo[]> = {};

  // initialize bindings
  traverseDomElements(hostElement.children, dataContext, bindings);

  return new Proxy(dataContext, {
    set: (obj: Object, key: string, value): any => {
      // Update the property
      (obj as any)[key] = value;

      // applyBindings
      if (bindings[key]) {
        bindings[key].forEach(b => applyBindings(key, value, b, dataContext));
      }
    }
  });
}

function traverseDomElements(
  elms: HTMLCollection,
  dataContext: Object,
  bindInfo: Record<string, BindInfo[]>
) {
  for (let i = 0; i < elms.length; i++) {
    const elm = elms[i];

    processElement(elm as HTMLElement, dataContext, bindInfo);

    if (elm.childNodes?.length) {
      traverseDomElements(elm.children, dataContext, bindInfo);
    }
  }
}

function processElement(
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
    (elm as HTMLInputElement).addEventListener('input', e => {
      const htmlInput = e.target as HTMLInputElement;
      const bindKey = htmlInput.getAttribute(':bind');

      if (bindKey && bindings[bindKey]) {
        bindings[bindKey].forEach(b => applyBindings(bindKey, htmlInput.value, b, dataContext));
      }
    });
  }

  // input :bind
  if (elm instanceof HTMLSelectElement && elm.hasAttribute(':bind')) {
    const bKey = elm.getAttribute(':bind') as string;
    addBindings(bKey, { htmlElement: elm });
    (elm as HTMLSelectElement).value = toStringValue(getValue(dataContext, bKey));
    (elm as HTMLSelectElement).addEventListener('change', e => {
      const htmlInput = e.target as HTMLInputElement;
      const bindKey = htmlInput.getAttribute(':bind');

      if (bindKey && bindings[bindKey]) {
        bindings[bindKey].forEach(b => applyBindings(bindKey, htmlInput.value, b, dataContext));
      }
    });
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
