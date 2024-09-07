//const jsPythonInt = require('jspython-interpreter');

import { jsPython } from 'jspython-interpreter';

export async function _run(sel: string): Promise<void> {
  console.log('==> ', jsPython().eval('5 + 5'));

  window.addEventListener('hashchange', () =>
    console.log(' * hash has changed', parseUrl(window.location.toString()))
  );
  window.addEventListener('DOMContentLoaded', async () => {
    const appUrl = parseUrl(window.location.toString());

    const pageContent = await getPageContent(appUrl.owner, appUrl.name, appUrl.page);

    console.log(' * DOMContentLoaded ', pageContent);

    const elem = document.getElementById(sel);

    if (!elem) {
      console.error(`Can't element with id ${sel}`);
      return;
    }

    elem.innerHTML = pageContent;
  });
}

async function getPageContent(owner: string, app: string, page?: string): Promise<any> {
  if (!page?.toLowerCase()?.endsWith('.html')) {
    page = (page || 'index.html') + '.html';
  }

  const htmlString = await fetch(`/${owner}/${app}/${page}`).then(response => response.text());

  const doc3 = new DOMParser().parseFromString(htmlString, 'text/html');

  return doc3.body.innerHTML;
}

export interface AppUrl {
  owner: string;
  name: string;
  page?: string;
  searchParams?: Record<string, string>;
}

function parseUrl(url: string): AppUrl {
  const [hash, query] = url.split('#')[1].split('?');
  const [owner, name, page] = hash.split('/');
  const searchParams = Object.fromEntries(new URLSearchParams(query));
  return { owner, name, page, searchParams };
}
