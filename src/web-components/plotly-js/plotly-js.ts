import Plotly from 'plotly.js-dist-min'

class PlotlyJSWebComponent extends HTMLElement {
  readonly #wrapper: HTMLElement;
  #data!: Partial<Plotly.PlotData>[];
  #layout!:Partial<Plotly.Layout>;

  constructor() {
    super();

    this.#wrapper = document.createElement('div');
    this.#wrapper.style.height = '100%';
    this.#wrapper.style.width = '100%';

    this.appendChild(this.#wrapper);
  }

  get data(): Partial<Plotly.PlotData>[] {
    return this.#data;
  }

  set data(value: Partial<Plotly.PlotData>[]) {
    this.#data = value;
    if (this.#data && this.#layout) {
      Plotly.newPlot(this.#wrapper, this.#data, this.#layout);
    }
  }

  get layout(): Partial<Plotly.Layout> {
    return this.#layout;
  }

  set layout(value: Partial<Plotly.Layout>) {
    this.#layout = value;
    if (this.#data && this.#layout) {
      Plotly.newPlot(this.#wrapper, this.#data, this.#layout);
    }
  }

  connectedCallback() {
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

export function registerPlotlyJs(): void {
  customElements.define('plotly-js', PlotlyJSWebComponent);
}
