import { AppRunner } from './run-time/app-runner.ts';
import { parseUrl } from './run-time/app-runner.utils.ts';

import './css/style.css';
import { registerAgGrid } from './web-components/ag-grid/ag-grid.ts';
import { registerAgChart } from './web-components/ag-chart/ag-chart.ts';
import { registerPlotlyJs } from './web-components/plotly-js/plotly-js.ts';
import { registerTabPanel } from './web-components/tab-panel/tab-panel.ts';

// register webComponents
registerAgGrid();
registerAgChart();
registerPlotlyJs();
registerTabPanel();

//document.getElementById('time')!.innerText = new Date().toTimeString();

const appRunner = new AppRunner('app');

window.addEventListener('DOMContentLoaded', async () =>
  appRunner.domContentLoaded(parseUrl(window.location.toString()))
);
window.addEventListener('hashchange', async () =>
  appRunner.hashChanged(parseUrl(window.location.toString()))
);

