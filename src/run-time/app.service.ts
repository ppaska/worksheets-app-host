import { AppInfo, PageInfo } from './app-runner.models';
import { PageService } from './page.service';

export class AppService {
  private currentPage!: PageInfo;

  constructor(private readonly hostElement: HTMLElement, private readonly appInfo: AppInfo) {}

  renderPage(pageInfo: PageInfo): Promise<void> {
    this.currentPage = pageInfo;

    return new PageService(this.hostElement, pageInfo).render();
  }
}
