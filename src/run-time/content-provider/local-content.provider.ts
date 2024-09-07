import { ContentProvider } from './content.provider';

export class LocalContentProvider implements ContentProvider {
  constructor(private owner: string, private app: string) {}

  getContent(path: string): Promise<string> {
    return fetch(`/${this.owner}/${this.app}/${path}`).then(response => response.text());
  }
}
