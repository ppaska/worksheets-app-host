export interface PageUrl {
  owner: string;
  name: string;
  page: string;
  searchParams?: Record<string, string>;
}

export interface AppInfo {
  owner: string;
  name: string;
}

export interface PageInfo {
  htmlBody: HTMLElement;
  jspyPath?: string;
  jspyScript: string;
  masterPage?: PageInfo
}
