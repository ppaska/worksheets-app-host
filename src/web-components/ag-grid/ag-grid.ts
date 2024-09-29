import { ColDef, createGrid, GridApi, GridOptions, ModuleRegistry } from '@ag-grid-community/core';
import { ClientSideRowModelModule } from '@ag-grid-community/client-side-row-model';

import { LicenseManager } from '@ag-grid-enterprise/core';
import { format, toCamelCase } from '../../common/utils';
import { RangeSelectionModule } from '@ag-grid-enterprise/range-selection';
import { fromString, setPropertyValue } from '../../run-time/render/common';

class AgGridWebComponent extends HTMLElement {
  __noTraverse = true;

  private readonly customAttributes = ['format', 'type'];

  readonly #wrapper: HTMLElement;
  readonly #gridOptions: GridOptions = {};
  #gridApi!: GridApi;

  constructor() {
    super();

    this.#wrapper = document.createElement('div');
    this.#wrapper.classList.add(this.getAttribute('theme') || 'ag-theme-quartz');
    this.#wrapper.style.height = '100%';
    this.#wrapper.style.width = '100%';

    this.setGridOptionsFromAttributes(this.getAttributeNames());

    const xml = this.innerHTML;
    if (xml) {
      const xmlNode = new DOMParser().parseFromString(xml, 'text/xml');

      this.#gridOptions.columnDefs = Array.from(
        Array.from(xmlNode.children || []).find(n => n.nodeName === 'columns')?.children || []
      ).map(c => this.createColDef(c));
    }

    this.innerHTML = `<!-- ${this.innerHTML} -->`;
    this.appendChild(this.#wrapper);
  }

  get columnDefs(): ColDef[] | undefined {
    return this.#gridApi?.getGridOption('columnDefs') as ColDef[] | undefined;
  }

  set columnDefs(value: ColDef[] | undefined) {
    if (this.#gridApi) {
      this.#gridApi!.setGridOption('columnDefs', value);
    }
  }

  get rowData(): unknown[] | undefined {
    return this.#gridApi?.getGridOption('rowData') as unknown[] | undefined;
  }

  set rowData(value: unknown[] | undefined) {
    if (this.#gridApi) {
      this.#gridApi!.setGridOption('rowData', value);
    }
  }

  get loading(): boolean {
    return this.#gridApi?.getGridOption('loading') as boolean;
  }

  set loading(value: boolean) {
    if (this.#gridApi) {
      this.#gridApi!.setGridOption('loading', value);
    }
  }

  connectedCallback() {
    this.#gridApi = createGrid(this.#wrapper, this.#gridOptions);
  }

  disconnectedCallback() {
    this.#gridApi?.destroy();
    this.#wrapper.innerHTML = '';
  }

  private getFunction(name: string): ((ev: unknown) => unknown) | undefined {
    const fn = (this as Record<string, unknown>)[name] as (ev: unknown) => unknown;
    return typeof fn === 'function' ? fn : undefined;
  }

  private setGridOptionsFromAttributes(aNames: string[]) {
    for (let aName of aNames) {
      if (aName.startsWith('*')) {
        setPropertyValue(
          this.#gridOptions,
          toCamelCase(aName.substring(1)),
          fromString(this.getAttribute(aName) as string)
        );
        continue;
      }

      if (aName.startsWith('jspy:')) {
        const fnName = toCamelCase(aName.substring(5));
        setPropertyValue(this.#gridOptions, fnName, (params: unknown) =>
          this.getFunction(fnName)?.(params)
        );
      }
    }
  }

  private createColDef(el: Element): ColDef {
    const colDef: ColDef = {};

    el.getAttributeNames()
      .filter(n => !this.customAttributes.includes(n))
      .forEach(n =>
        setPropertyValue(colDef, toCamelCase(n), fromString(el.getAttribute(n) as string))
      );

    const type = el.getAttribute('type') || 'text';
    const displayFormat = el.getAttribute('format');

    if (type && type === 'numeric') {
      colDef.cellDataType = 'number';
      colDef.type = 'rightAligned';
      colDef.valueFormatter = p =>
        p.value === null || p.value === undefined ? '' : format(p.value, displayFormat as string);
    }

    return colDef;
  }
}

export function registerAgGrid(): void {
  ModuleRegistry.registerModules([ClientSideRowModelModule, RangeSelectionModule]);

  LicenseManager.setLicenseKey(
    'Using_this_AG_Grid_Enterprise_key_( AG-048956 )_in_excess_of_the_licence_granted_is_not_permitted___Please_report_misuse_to_( legal@ag-grid.com )___For_help_with_changing_this_key_please_contact_( info@ag-grid.com )___( FalconSoft Ltd )_is_granted_a_( Single Application )_Developer_License_for_the_application_( Worksheet Systems )_only_for_( 1 )_Front-End_JavaScript_developer___All_Front-End_JavaScript_developers_working_on_( Worksheet Systems )_need_to_be_licensed___( Worksheet Systems )_has_been_granted_a_Deployment_License_Add-on_for_( 1 )_Production_Environment___This_key_works_with_AG_Grid_Enterprise_versions_released_before_( 9 October 2024 )____[v2]_MTcyODQyODQwMDAwMA==b531dde873c8dcc9fdaeca2244433c67'
  );

  customElements.define('ag-grid', AgGridWebComponent);
}
