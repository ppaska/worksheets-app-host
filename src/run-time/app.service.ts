import { PageInfo } from './app-runner.models';
import { PageService } from './page.service';

export class AppService {
  //private _currentPage!: PageInfo;

  constructor(private readonly hostElement: HTMLElement) {}

  renderPage(pageInfo: PageInfo): Promise<void> {
    //this.currentPage = pageInfo;

    return new PageService(this.hostElement, pageInfo).render();
  }
}
