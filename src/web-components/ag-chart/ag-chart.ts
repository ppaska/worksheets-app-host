import { LineSparklineOptions } from '@ag-grid-community/core';
import {
  AgAxisLabelFormatterParams,
  AgBarSeriesOptions,
  AgBaseCartesianChartOptions,
  AgCartesianAxisOptions,
  AgCartesianSeriesOptions,
  AgCategoryAxisOptions,
  AgChartCaptionOptions,
  AgChartInstance,
  AgChartLegendOptions,
  AgChartOptions,
  AgChartSubtitleOptions,
  AgCharts,
  AgLineSeriesOptions,
  AgNumberAxisOptions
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

  private testAgChartOptions(): AgChartOptions {
    return {
      container: this.#wrapper,
      // Chart Title
      title: { text: 'Ice Cream Sales and Avg Temp' } as AgChartCaptionOptions,
      // Chart Subtitle
      subtitle: { text: 'Data from 2022' } as AgChartSubtitleOptions,
      // Data: Data to be displayed within the chart
      data: this.#data,
      // Series: Defines which chart type and data to use
      series: [
        {
          type: 'bar',
          xKey: 'month',
          yKey: 'iceCreamSales',
          yName: 'Ice Cream Sales'
        } as AgBarSeriesOptions,
        {
          type: 'line',
          xKey: 'month',
          yKey: 'avgTemp',
          yName: 'Average Temperature (°C)'
        } as AgLineSeriesOptions
      ],
      // Axes: Configure the axes for the chart
      axes: [
        // Display category (xKey) as the bottom axis
        {
          type: 'category',
          position: 'bottom'
        } as AgCategoryAxisOptions,
        // Use left axis for 'iceCreamSales' series
        {
          type: 'number',
          position: 'left',
          keys: ['iceCreamSales'],
          // Format the label applied to this axis
          label: {
            formatter: params => {
              return parseFloat(params.value).toLocaleString();
            }
          }
        } as AgNumberAxisOptions,
        // Use right axis for 'avgTemp' series
        {
          type: 'number',
          position: 'right',
          keys: ['avgTemp'],
          // Format the label applied to this axis (append ' °C')
          label: {
            formatter: params => {
              return params.value + ' °C';
            }
          }
        } as AgNumberAxisOptions
      ],
      // Legend: Matches visual elements to their corresponding series or data categories.
      legend: {
        position: 'right'
      } as AgChartLegendOptions
    };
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

      console.log(chartOptions);
    }

    this.appendChild(this.#wrapper);

    this.#chartOptions = chartOptions;
  }

  connectedCallback() {
    //this.#chartOptions = this.testAgChartOptions();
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
    return input.replace(/-([a-z])/g, (match, letter) => letter.toUpperCase());
  }

  const obj: Record<string, unknown> = {};
  const attrNames = elm.getAttributeNames() || [];

  for (let i = 0; i < attrNames.length; i++) {
    setterFunc(obj, convertToCamelCase(attrNames[i]), elm.getAttribute(attrNames[i]));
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
