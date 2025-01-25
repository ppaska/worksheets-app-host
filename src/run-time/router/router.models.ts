export interface Type<T> extends Function {
  new (...args: any[]): T;
}

export interface RoutedPage {
  onInit?(): void | Promise<void>;
  onDestroy?(): void | Promise<void>;
  onRouteParamChanged?(): void | Promise<void>;
}

export interface Route {
  path: string;
  page: Type<RoutedPage>;
}
