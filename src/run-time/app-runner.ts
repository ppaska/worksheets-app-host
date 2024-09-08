import { PageInfo, PageUrl } from './app-runner.models';
import { AppService } from './app.service';
import { CreateContentProvider } from './content-provider/content.provider';

export class AppRunner {
  private readonly appService: AppService;

  private pageUrl!: PageUrl;

  constructor(hostSelector: string) {
    const hostElement = document.getElementById(hostSelector)!;
    this.appService = new AppService(hostElement, { owner: '', name: '' });
  }

  domContentLoaded(pageUrl: PageUrl): Promise<void> {
    return this.renderPage(pageUrl);
  }

  hashChanged(pageUrl: PageUrl): Promise<void> {
    return this.renderPage(pageUrl);
  }

  private renderPage(pageUrl: PageUrl): Promise<void> {
    this.pageUrl = pageUrl;
    const { owner, name, page } = this.pageUrl;
    return getPageContent(owner, name, page).then(pageInfo => this.appService.renderPage(pageInfo));
  }
}

async function getPageContent(owner: string, app: string, page: string): Promise<PageInfo> {
  const contentProvider = CreateContentProvider(owner, app);
  const htmlString = await contentProvider.getContent(page);

  const htmlDoc = new DOMParser().parseFromString(htmlString, 'text/html');

  const jspyPath = htmlDoc.body.getAttribute(':code') || undefined;

  const jspyScript = jspyPath ? await contentProvider.getContent(jspyPath) : '';

  return { htmlBody: htmlDoc.body, jspyScript, jspyPath };
}
