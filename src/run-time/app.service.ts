import { PageInfo } from './app-runner.models';
import { createScriptScope, PageService } from './page.service';
import { releaseAlpineHost, renderAlpinePage } from './render/alpine-renderer';

export class AppService {
  //private _currentPage!: PageInfo;

  constructor(private readonly hostElement: HTMLElement) {}

  renderPage(pageInfo: PageInfo): Promise<void> {
    //this.currentPage = pageInfo;

    // <body renderer="alpine"> pages are rendered by Alpine.js with JSPython expressions
    if (pageInfo.htmlBody.getAttribute('renderer') === 'alpine') {
      return renderAlpinePage(this.hostElement, pageInfo, createScriptScope);
    }

    releaseAlpineHost(this.hostElement);
    return new PageService(this.hostElement, pageInfo).render();
  }
}
