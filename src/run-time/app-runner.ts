import { PageUrl } from './app-runner.models';
import { CreateContentProvider } from './content-provider/content.provider';

export class AppRunner {
  private readonly hostElement: HTMLElement;

  private pageUrl!: PageUrl;

  constructor(hostSelector: string) {
    this.hostElement = document.getElementById(hostSelector)!;
  }

  domContentLoaded(pageUrl: PageUrl): Promise<void> {
    return this.renderPage(pageUrl);
  }

  hashChanged(pageUrl: PageUrl): Promise<void> {
    return this.renderPage(pageUrl);
  }

  private async renderPage(pageUrl: PageUrl): Promise<void> {
    this.pageUrl = pageUrl;
    const { owner, name, page } = this.pageUrl;
    const pageContent = await getPageContent(owner, name, page);
    
    this.hostElement.innerHTML = pageContent.htmlBody.innerHTML;
  }
}

async function getPageContent(
  owner: string,
  app: string,
  page: string
): Promise<{ htmlBody: HTMLElement; jspyScript: string }> {
  const contentProvider = CreateContentProvider(owner, app);
  const htmlString = await contentProvider.getContent(page);

  const htmlDoc = new DOMParser().parseFromString(htmlString, 'text/html');

  const jspyPath = htmlDoc.body.getAttribute(':code');

  const jspyScript = jspyPath ? await contentProvider.getContent(jspyPath) : '';

  return { htmlBody: htmlDoc.body, jspyScript };
}
