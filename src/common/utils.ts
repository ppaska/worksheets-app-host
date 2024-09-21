import { format as formatDate } from 'date-fns';

export function format(
  value: Date | number,
  displayFormat: string | Record<string, string> = ''
): string {
  if (value instanceof Date) {
    const dt = value as Date;
    displayFormat = displayFormat || 'dd-MMM-yyyy HH:mm:ss';
    return formatDate(dt, String(displayFormat)).replace(' 00:00:00', '');
  }

  if (typeof value === 'object') {
    return JSON.stringify(value);
  }

  if (typeof value === 'number') {
    const num = +value;
    return formatNumber(num, displayFormat as string);
  }
  return String(value);
}

export function fromAttributes<T>(
  elm?: Element,
  setterFunc?: (obj: Record<string, unknown>, key: string, value: unknown) => void
): T | undefined {
  if (!elm) {
    return undefined;
  }

  if (typeof setterFunc !== 'function') {
    setterFunc = (o, k, v) => (o[k] = v);
  }

  function convertToCamelCase(input: string): string {
    return input.replace(/-([a-z])/g, (_match, letter) => letter.toUpperCase());
  }

  const obj: Record<string, unknown> = {};
  const attrNames = elm.getAttributeNames() || [];

  for (let i = 0; i < attrNames.length; i++) {
    const str = elm.getAttribute(attrNames[i]);
    const num = Number(str);
    setterFunc(obj, convertToCamelCase(attrNames[i]), !Number.isNaN(num) ? num : str);
  }

  return obj as unknown as T;
}
export function formatNumber(num: number, displayFormat?: string): string {
  const firstChar = !displayFormat ? 'D' : displayFormat[0].toUpperCase();

  if (!displayFormat || firstChar === 'D' || firstChar === 'S') {
    return num.toString();
  }

  if (firstChar === 'F') {
    return num.toFixed(+displayFormat.slice(1));
  }

  if (firstChar === 'L') {
    return num.toLocaleString(undefined, {
      maximumFractionDigits: +displayFormat.slice(1)
    });
  }

  if (firstChar === 'G') {
    return num.toLocaleString(undefined, {
      minimumFractionDigits: +displayFormat.slice(1),
      maximumFractionDigits: +displayFormat.slice(1)
    });
  }

  if (firstChar === 'C') {
    // C:GBP:2 or 'C|GBP|2'
    const t = displayFormat.indexOf(':') > 0 ? displayFormat.split(':') : displayFormat.split('|');
    return num.toLocaleString(undefined, {
      style: 'currency',
      currency: t[1] || 'USD',
      minimumFractionDigits: +(t[2] || '2'),
      maximumFractionDigits: +(t[2] || '2')
    });
  }

  if (firstChar === 'P') {
    return num.toLocaleString(undefined, { style: 'percent' });
  }

  return num.toLocaleString();
}

export function toSeries(
  array: any[],
  propertyName?: string | string[]
): Record<string, unknown[]> | unknown[] {
  if (!array?.length) {
    return {};
  }

  // a single property
  if (typeof propertyName == 'string') {
    return array.map(r => (r[propertyName] === undefined ? null : r[propertyName]));
  }

  const seriesRecord: Record<string, unknown[]> = {};

  const seriesNames =
    Array.isArray(propertyName) && propertyName.length ? propertyName : Object.keys(array[0]);

  for (let i = 0; i < array.length; i++) {
    for (let j = 0; j < seriesNames.length; j++) {
      const seriesName = seriesNames[j];
      if (!seriesRecord[seriesName]) {
        seriesRecord[seriesName] = [];
      }
      const value = array[i][seriesName];
      seriesRecord[seriesName].push(value === undefined ? null : value);
    }
  }

  return seriesRecord;
}