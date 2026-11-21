import { LocalContentProvider } from './local-content.provider';

export interface ContentProvider {
  getContent(path: string): Promise<string>;
}

export function CreateContentProvider(owner: string, app: string): ContentProvider {
  return new LocalContentProvider(owner, app);
}
