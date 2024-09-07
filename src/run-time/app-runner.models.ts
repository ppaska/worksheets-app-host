export interface PageUrl {
  owner: string;
  name: string;
  page: string;
  searchParams?: Record<string, string>;
}
