export interface BindInfo {
  textTemplate?: string;
  htmlElement: HTMLElement;
}

export function applyBindings(bindKey: string, value: any, bInfo: BindInfo, dataContext: Object) {
  // set data context
  (dataContext as any)[bindKey] = value;

  // set all dependent elements
  if (bInfo.htmlElement instanceof HTMLInputElement) {
    bInfo.htmlElement.value = toStringValue(value);
  } else {
    bInfo.htmlElement.textContent = resolveBrackets(bInfo.textTemplate!, dataContext);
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

export function resolveBrackets(txt: string, dc: Object): string {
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


export function getValue(obj: Object, key: string): any {
  return (obj as any)[key] as any;
}

export function toStringValue(str?: string | null): string {
  return str !== undefined && str !== null ? str : '';
}