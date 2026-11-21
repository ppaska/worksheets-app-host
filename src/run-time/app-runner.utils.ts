import { PageUrl } from "./app-runner.models";

// shown when the URL has no hash
const WELCOME_PAGE = '@local-apps/welcome/index.html';

export function parseUrl(url: string): PageUrl {
  const [hash, query] = (url.split('#')[1] || WELCOME_PAGE).split('?');
  const searchParams = Object.fromEntries(new URLSearchParams(query));

  const first = hash.indexOf('/');
  const second = hash.indexOf('/', first + 1);
  const owner = hash.substring(0, first);
  const name = second > 0 ? hash.substring(first + 1, second) : hash.substring(first + 1);
  let page = second > 0 ? hash.substring(second + 1) : 'index.html';

  if (!page.toLowerCase().endsWith('.html')) {
    page = page + '.html';
  }

  return { owner, name, page, searchParams };
}
