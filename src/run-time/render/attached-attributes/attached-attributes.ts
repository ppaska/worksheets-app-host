import { BindInfo } from '../common';

export interface AttachedAttribute {
  processAttribute(
    elm: HTMLElement,
    aValue: string,
    dataContext: Record<string, unknown>,
    addBindings: (key: string, bInfo: BindInfo) => void
  ): void;
}
