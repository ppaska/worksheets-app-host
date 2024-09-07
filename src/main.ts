import './style.css';
import { _run } from './run-time/app-runner.ts';

document.getElementById('time')!.innerText = new Date().toTimeString();

_run('app');

