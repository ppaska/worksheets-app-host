import './style.css';

import { AppRunner } from './run-time/app-runner.ts';
import { parseUrl } from './run-time/app-runner.utils.ts';

document.getElementById('time')!.innerText = new Date().toTimeString();

const appRunner = new AppRunner('app');

window.addEventListener('DOMContentLoaded', async () =>
  appRunner.domContentLoaded(parseUrl(window.location.toString()))
);
window.addEventListener('hashchange', async () =>
  appRunner.hashChanged(parseUrl(window.location.toString()))
);


