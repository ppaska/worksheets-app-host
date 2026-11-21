# worksheets-app-host

A browser runtime for small data apps written as plain HTML plus a [JSPython](https://jspython.dev) script. An app page needs no build step: the host fetches the HTML and its script at run time, runs the script, and keeps the page in sync with the script's data through declarative bindings.

The host ships with web components for data grids ([AG Grid Community](https://www.ag-grid.com/)), charts ([AG Charts](https://www.ag-grid.com/charts/), [Plotly](https://plotly.com/javascript/)) and tab panels, and gives scripts access to SQL data through [sql-data-api](https://www.npmjs.com/package/sql-data-api).

## Getting started

Requires [Node.js](https://nodejs.org/) 18 or later.

```bash
npm install
npm run dev
```

Vite prints the local address, normally `http://localhost:5173`. The root URL opens a welcome page that links to every sample app.

## Running the public apps

Apps live under [public/](public/) and are addressed as:

```
http://localhost:5173/#<owner>/<app>/<page>
```

which loads `public/<owner>/<app>/<page>.html`. The `.html` extension is optional, and the page defaults to `index.html` when omitted. Changing the hash navigates to another page without a reload.

The welcome page at the root URL is itself an app page, `public/@local-apps/welcome/index.html`; add a card there when you add an app. The sample apps in this repository:

| URL hash | Shows |
| --- | --- |
| `#@local-apps/test-app1/home` | Text interpolation, property binding, events, show/hide |
| `#@local-apps/test-app1/bind-home` | Two-way binding on inputs and selects |
| `#@local-apps/test-app1/home-select` | Filling a `<select>` from data |
| `#@local-apps/test-app1/countries-grid` | AG Grid with a region filter |
| `#@local-apps/test-app1/test-sql-query` | AG Grid over a SQL table, with dependent country and city filters |
| `#@local-apps/test-app1/ag-chart-example` | AG Charts: donut, bar and line |
| `#@local-apps/test-app1/plotly-example` | Plotly charts |
| `#@local-apps/test-app1/tabs-panel` | Tab panel component |
| `#@local-apps/test-app1/theme-buttons` | Theme button styles |
| `#@local-apps/alphavantage-app/timeseries-daily` | Daily stock prices from Alpha Vantage in a Plotly chart |

Notes:

- The pages cannot be opened directly as files. Each one is only a `<body>` fragment that the host loads.
- `test-sql-query` reads from `https://api.worksheet.systems` and needs network access.
- `timeseries-daily` uses Alpha Vantage's `demo` API key, which only serves the IBM symbol. Set your own key in `API_KEY` in its `.jspy` script to fetch other symbols.
- Script errors are reported in the browser console only.

## Writing an app

Create a folder `public/<owner>/<app>/`, add an HTML page, and point its `<body>` at a script with the `:code` attribute (the path is relative to the app folder):

```html
<!-- public/@local-apps/my-app/hello.html -->
<body :code="jspy/hello.jspy">
  <div class="container">
    <h1>Hello, {{name}}!</h1>
    <input type="text" :bind="name" class="form-control">
    <button jspy:onclick="onReset()" class="btn btn-primary">Reset</button>
  </div>
</body>
```

```python
# public/@local-apps/my-app/jspy/hello.jspy
async def onLoad():
  dataContext.name = 'World'

def onReset():
  dataContext.name = 'World'
```

Open it at `http://localhost:5173/#@local-apps/my-app/hello`.

`onLoad` runs before the page is rendered. Assigning a property on `dataContext` updates every element bound to it. Only top-level assignments are tracked: to update a list or object, assign a new value rather than changing it in place.

### Binding syntax

| Syntax | Meaning |
| --- | --- |
| `{{key}}` | Text interpolation (in elements without child elements) |
| `:prop="key"` | One-way binding to an element property, e.g. `:hidden`, `:innerHTML`, `:row-data` |
| `:bind="key"` | Two-way binding for `<input>` and `<select>` |
| `:options="key"` | Fills a `<select>` from an array of `{value, label}` or `{key, name}` items |
| `style:prop="key"` | One-way binding to a style property |
| `jspy:onclick="fn()"` | Calls the script function `fn` with the DOM event; works for any `on*` event |

Binding values are `dataContext` property names, not expressions.

### Available in scripts

| Name | Purpose |
| --- | --- |
| `dataContext` | The page's bound data |
| `sqlDataApi` | SQL data access via `sql-data-api` |
| `fetch` | HTTP requests |
| `format(value, fmt)` | Formats dates and numbers |
| `dateTime(str)` | Parses a date, or returns the current time when called without arguments |
| `toSeries(rows)` | Turns an array of rows into column arrays, for charts |
| `print` | Logs to the browser console |
| `JSON`, `Object`, `Number` | The standard JavaScript objects |

### Components

**`<ag-grid>`** — bind rows with `:row-data` and declare columns as child elements. Attributes prefixed with `*` are passed to AG Grid as grid options.

```html
<ag-grid class="w-100 h-100" :row-data="orders" :loading="loading" *animate-rows="false">
  <columns>
    <column field="customerName" width="150"></column>
    <column field="sales" type="numeric" format="L0" width="110"></column>
  </columns>
</ag-grid>
```

Number formats: `F2` (fixed decimals), `L0` (locale grouping, maximum decimals), `G2` (locale grouping, exact decimals), `C:GBP:2` (currency), `P` (percent).

**`<ag-chart>`** — bind `:data` and describe the chart with `<title>`, `<series>`, `<axis>` and `<legend>` child elements.

**`<plotly-js>`** — bind `:data` and `:layout` to Plotly trace and layout objects.

**`<tab-panel>`** — wrap content in `<tab title="...">` child elements.

See the sample apps for complete examples of each.

## Building

```bash
npm run build     # type-check, then bundle into dist/
npm run preview   # serve the built bundle locally
```

The contents of `public/`, including the sample apps, are copied into `dist/` as-is.

## Project layout

```
src/
  main.ts            entry point: registers components, starts the app runner
  run-time/          URL parsing, content loading, script execution, rendering and bindings
  web-components/    ag-grid, ag-chart, plotly-js, tab-panel
  css/               Bootstrap-based theme
public/
  @local-apps/       sample apps
```

## License

[GPL-3.0](LICENSE)
