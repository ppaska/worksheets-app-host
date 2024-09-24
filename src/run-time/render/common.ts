export interface BindInfo {
  textTemplate?: string;
  attribuleName?: string;
  styleProperty?: string;
  setOptions?: boolean;
  htmlElement: HTMLElement;
}

// all attributes transformed to lower case.
// and it doesn't corresponds to original property
// the work around is to maintain a map
const attributesToPropertyMap: Record<string, string> = {
  innerhtml: 'innerHTML',
  outerhtml: 'outerHTML',
  innertext: 'innerText',
  outertext: 'outerText',
  textcontent: 'textContent',
  inputmode: 'inputMode',
  tabindex: 'tabIndex'
};

export function getPropertyName(attrName: string): string {
  return attributesToPropertyMap[attrName] || attrName;
}

export function applyBindings(
  bInfo: BindInfo,
  dataContext: Record<string, unknown>,
  bindKey: string
) {
  // set all dependent elements
  if (bInfo.textTemplate) {
    bInfo.htmlElement.textContent = resolveBrackets(bInfo.textTemplate!, dataContext);
  } else if (bInfo.attribuleName) {
    setValue(bInfo.htmlElement, getPropertyName(bInfo.attribuleName), dataContext[bindKey]);
  } else if (bInfo.styleProperty) {
    setValue(bInfo.htmlElement.style, getPropertyName(bInfo.styleProperty), dataContext[bindKey]);
  } else if (bInfo.setOptions) {
    setOptions(bInfo.htmlElement as HTMLSelectElement, dataContext[bindKey] as unknown[]);
  }
}

export function getKeysToResolve(textContent: string): string[] {
  if (!textContent) {
    return [];
  }

  const keysToResolve: string[] = [];

  let start = -2;

  while (textContent.indexOf('{{', start + 1) >= 0) {
    start = textContent.indexOf('{{', start + 1);
    const end = textContent.indexOf('}}', start);

    if (start < 0 || end < 0) {
      continue;
    }

    const key = textContent.substring(start + 2, end).trim();
    keysToResolve.push(key);
  }

  return keysToResolve;
}

export function resolveBrackets(txt: string, dc: Record<string, unknown>): string {
  let start = -2;

  while (txt.indexOf('{{', start + 1) >= 0) {
    start = txt.indexOf('{{', start + 1);
    const end = txt.indexOf('}}', start);

    if (start < 0 || end < 0) {
      continue;
    }

    const key = txt.substring(start + 2, end).trim();
    txt = txt.replace(txt.substring(start, end + 2), toStringValue(getValue(dc, key)));
  }

  return txt;
}

export function getValue(obj: Record<string, unknown>, key: string): unknown {
  return obj[key];
}

export function setValue(obj: unknown, propName: string, value: unknown): void {
  (obj as Record<string, unknown>)[propName] = value;
}

export function toStringValue(str?: unknown): string {
  return String(str !== undefined && str !== null ? str : '');
}

export function setOptions(elm: HTMLSelectElement, items: Record<string, unknown>[] | unknown[]): void {
  elm.innerHTML = '';

  if (!items?.length) {
    return;
  }

  const first = items[0] as Record<string, unknown>;
  const valueKey: string | null = first.hasOwnProperty('key')
    ? 'key'
    : first.hasOwnProperty('value')
    ? 'value'
    : null;
  const labelKey = first.hasOwnProperty('name')
    ? 'name'
    : first.hasOwnProperty('label')
    ? 'label'
    : null;

  for (let i = 0; i < items.length; i++) {
    const item = items[i] as Record<string, unknown>;
    const opt = document.createElement('option');
    opt.value = valueKey ? String(item[valueKey]) : String(item);
    opt.textContent = labelKey ? String(item[labelKey]) : String(item);
    elm.appendChild(opt);
  }
}
