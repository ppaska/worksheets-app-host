import {
  AgAxisLabelFormatterParams,
  AgBaseCartesianChartOptions,
  AgCartesianAxisOptions,
  AgCartesianSeriesOptions,
  AgChartInstance,
  AgChartOptions,
  AgCharts
} from 'ag-charts-community';
import { format } from '../../common/utils';

class AgChartWebComponent extends HTMLElement {
  readonly #wrapper: HTMLElement;

  #data?: unknown[];
  #chart!: AgChartInstance;
  #chartOptions!: AgChartOptions;

  get data(): unknown[] | undefined {
    return this.#data;
  }
  set data(value: unknown[] | undefined) {
    this.#data = value;
    if (this.#chart && this.#chartOptions) {
      this.#chartOptions.data = value;
      this.#chart.update(this.#chartOptions);
    }
  }

  constructor() {
    super();

    this.#wrapper = document.createElement('div');
    this.#wrapper.classList.add('ag-theme-quartz');
    this.#wrapper.style.height = '100%';
    this.#wrapper.style.width = '100%';

    const chartOptions = {
      container: this.#wrapper
    } as AgChartOptions;
    const xml = this.innerHTML;
    if (xml) {
      const xmlNode = new DOMParser().parseFromString(`<options>${xml}</options>`, 'text/xml');

      const optionsXml = Array.from(xmlNode.children[0]?.children || []);

      chartOptions.title = fromAttributes(optionsXml.find(e => e.tagName === 'title'));
      chartOptions.subtitle = fromAttributes(optionsXml.find(e => e.tagName === 'subtitle'));
      chartOptions.legend = fromAttributes(optionsXml.find(e => e.tagName === 'legend'));

      (chartOptions as AgBaseCartesianChartOptions).axes = optionsXml
        .filter(e => e.tagName === 'axis')
        .map(elm => fromAttributes(elm, axisPropertySetter) as AgCartesianAxisOptions);

      chartOptions.series = optionsXml
        .filter(e => e.tagName === 'series')
        .map(elm => fromAttributes(elm) as AgCartesianSeriesOptions);
    }

    this.appendChild(this.#wrapper);

    this.#chartOptions = chartOptions;
  }

  connectedCallback() {
    this.#chart = AgCharts.create(this.#chartOptions);
  }

  disconnectedCallback() {
    console.log('Custom square element removed from page.');
  }

  adoptedCallback() {
    console.log('Custom square element moved to new page.');
  }

  attributeChangedCallback(name: unknown, oldValue: unknown, newValue: unknown) {
    console.log(`element attributes changed. ${name}, ${oldValue}, ${newValue}`);
  }
}

export function registerAgChart(): void {
  customElements.define('ag-chart', AgChartWebComponent);
}

function fromAttributes<T>(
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
function axisPropertySetter(obj: Record<string, unknown>, key: string, value: unknown): void {
  if (key === 'keys') {
    obj[key] = (value as string).split(',');
    return;
  }

  if (key === 'labelFormat') {
    obj.label = {
      formatter: (p: AgAxisLabelFormatterParams) => format(parseFloat(p.value), value as string)
    };
    return;
  }
  obj[key] = value;
}
