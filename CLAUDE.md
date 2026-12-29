# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server. Open a page with a hash URL, e.g. `http://localhost:5173/#@local-apps/test-app1/home` (a URL without a hash loads the welcome page `public/@local-apps/welcome/index.html`, a hand-maintained list of links to the sample apps).
- `npm run build` — `tsc` type-check (strict, `noUnusedLocals`/`noUnusedParameters`, `noEmit`) followed by `vite build`. This is the only type-check/lint step.
- `npm test` — Jest via ts-jest; single test: `npx jest src/run-time/render/renderer.test.ts -t "test name"`.
  - The suite currently does not run: `jest.setup.js` imports `@testing-library/jest-dom` and `jest-fetch-mock`, which are not installed, and mixes ESM `import` with `require`; `testEnvironment` is `node` although the tests need a DOM (`jest-environment-jsdom` is not installed either). `renderer.test.ts` is also stale against `Renderer` (wrong constructor arity, spies on `#private` methods).

Formatting follows `.prettierrc` (100 columns, single quotes, no trailing commas, `arrowParens: avoid`, CRLF line endings). There is no ESLint config.

## What this is

A browser-side host/runtime for "worksheet apps": pages authored as plain HTML plus a [JSPython](https://jspython.dev) script (`.jspy`), with no build step for the apps themselves. The TypeScript in `src/` is the runtime; the apps are static content fetched at run time. Sample apps live in `public/@local-apps/` and double as the manual test bed for runtime features.

## Architecture

### Request flow

1. `src/main.ts` registers the web components, creates `AppRunner('app')`, and re-renders on `DOMContentLoaded` and `hashchange`.
2. `parseUrl` (`app-runner.utils.ts`) maps `#<owner>/<app>/<page>` to a `PageUrl`. Page defaults to `index.html`, and `.html` is appended when missing.
3. `AppRunner` gets a `ContentProvider` (only `LocalContentProvider` exists; it fetches `/<owner>/<app>/<path>`, i.e. from `public/`), parses the page HTML with `DOMParser`, and reads the `<body :code="...">` attribute to fetch the page's `.jspy` script (path relative to the app root).
4. `PageService` (one new instance per navigation) parses the script with `jspython-interpreter`, runs the script's `onLoad` function, **then** hands the body to `Renderer`. So `onLoad` populates `dataContext` before any DOM exists, and the first render reads the initial values.

### Data binding (`src/run-time/render/`)

`Renderer.dataContext` is a `Proxy`; setting a top-level property re-applies every binding registered under that key. Consequences: only top-level assignment triggers updates (mutating a nested object or array in place does not), and binding expressions are plain keys — no dotted paths or expressions.

`Renderer` copies the page body into the host element, then walks the DOM once, interpreting attributes:

| Page syntax | Meaning |
| --- | --- |
| `{{key}}` | Text interpolation; only in elements with no child elements |
| `:prop="key"` | One-way bind to a DOM/component **property** |
| `:bind="key"` | Two-way bind for `INPUT` / `SELECT` |
| `:options="key"` | Fill a `SELECT` from an array (items use `key`/`value` and `name`/`label`) |
| `style:prop="key"` | One-way bind to a style property |
| `jspy:onclick="fn(ev)"` | Sets the `on*` property to call the JSPython function `fn`; the argument list is ignored, the function always receives the event |

Attribute names arrive lower-cased from the HTML parser, so they are converted with `toCamelCase` (`:row-data` → `rowData`); DOM properties that aren't recoverable that way (`innerHTML`, `textContent`, ...) are listed in `attributesToPropertyMap` in `render/common.ts`. Dotted names set nested properties.

### Alpine renderer (opt-in, experimental)

A page with `<body renderer="alpine">` is rendered by `render/alpine-renderer.ts` instead of `Renderer`: [Alpine.js](https://alpinejs.dev) directives (`x-text`, `x-model`, `x-for`, `x-if`, `x-show`, `:class`, `@click`), with JSPython as the expression language through `Alpine.setEvaluator`. Sample: `public/@local-apps/test-app1/sql-orders-alpine.html`. Differences from the classic renderer:

- The page script runs once per navigation and its `def`s become functions callable from template expressions (`@click="select(o.id)"`, `x-text="total()"`). Module-level code no longer re-runs on every handler call.
- `dataContext` is `Alpine.reactive`, so in-place mutation (`dataContext.orders.push(...)`) updates the page, and template expressions read its keys by bare name.
- Template expressions must be synchronous (reads after an `await` are not tracked); `async def` belongs in event handlers and `onLoad`.
- `x-prop:row-data="expr"` is a custom directive that sets a component **property**; Alpine's own `:name` sets attributes.
- `__noTraverse` components are bound themselves but Alpine does not walk into them.
- Alpine observes the whole document, so `AppService` calls `releaseAlpineHost` before a classic page renders; that flags the host as ignored so the classic `:prop` syntax is not picked up as Alpine bindings.
- JSPython has no `!x` or ternary; write `not x` and use a function for conditional values.

### JSPython scope

The globals available to `.jspy` scripts are defined in one place: `createScriptScope` in `page.service.ts`, used by both rendering engines (`dataContext`, `sqlDataApi`, `fetch`, `print`, `format`, `dateTime`, `toSeries`, `JSON`, `Object`, `Number`). Exposing anything new to scripts means adding it there. `sqlDataApi` (from `sql-data-api`) is pointed at `https://api.worksheet.systems`. Functions declared `async def` run through `evalAsync`, others through `eval`.

### Web components (`src/web-components/`)

`ag-grid`, `ag-chart`, `plotly-js`, `tab-panel` are custom elements registered in `main.ts` and driven through the same binding syntax (`:row-data="orders"` sets the element's `rowData` property, so bindable inputs must be property setters). Conventions:

- A component that owns its inner markup sets `__noTraverse = true` so `Renderer` does not descend into it.
- `ag-grid` reads `*`-prefixed attributes as static grid options (`*default-col-def.sortable="false"` → `gridOptions.defaultColDef.sortable`, values coerced by `fromString`) and child `<columns><column .../></columns>` as `ColDef`s, with custom `type="numeric"` and `format` attributes. `format` strings use the codes in `formatNumber` (`src/common/utils.ts`): `F2`, `L0`, `G2`, `C:GBP:2`, `P`.

### Styling

`src/css/theme.css` is a ~31k-line compiled Bootstrap 5 theme with the CSS variable prefix `--ws-`; treat it as generated and don't hand-edit or read it in full. Pages use Bootstrap utility classes directly.

### Unfinished pieces

`router/router.models.ts`, `render/attached-attributes/`, `PageInfo.masterPage`, and the root `app-shell.html` are scaffolding that nothing references yet.
