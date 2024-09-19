import { ColDef, createGrid, GridApi, GridOptions, ModuleRegistry } from '@ag-grid-community/core';
import { ClientSideRowModelModule } from '@ag-grid-community/client-side-row-model';

import { LicenseManager } from '@ag-grid-enterprise/core';
import { format } from '../../common/utils';
import { RangeSelectionModule } from '@ag-grid-enterprise/range-selection';

class AgGridWebComponent extends HTMLElement {
  readonly #wrapper: HTMLElement;

  #gridApi!: GridApi;

  #items?: unknown[];
  #colDefs!: ColDef[];

  constructor() {
    super();

    this.#wrapper = document.createElement('div');
    this.#wrapper.classList.add('ag-theme-quartz');
    this.#wrapper.style.height = '100%';
    this.#wrapper.style.width = '100%';

    const xml = this.innerHTML;
    if (xml) {
      const xmlNode = new DOMParser().parseFromString(xml, 'text/xml');

      this.#colDefs = Array.from(
        Array.from(xmlNode.children || []).find(n => n.nodeName === 'columns')?.children || []
      ).map(c => createColDef(c));
    }

    this.appendChild(this.#wrapper);
  }

  get items(): unknown[] | undefined {
    return this.#items;
  }
  set items(value: unknown[] | undefined) {
    this.#items = value;
    if (this.#gridApi) {
      this.#gridApi!.setGridOption('rowData', value);
    }
  }

  connectedCallback() {
    const gridOptions: GridOptions = {
      selection: { mode: 'cell' },
      columnDefs: this.#colDefs,
      rowData: this.#items,
      defaultColDef: { width: 150 }
    };

    this.#gridApi = createGrid(this.#wrapper, gridOptions);
  }

  disconnectedCallback() {
    console.log('Custom square element removed from page.');
  }

  adoptedCallback() {
    console.log('Custom square element moved to new page.');
  }

  attributeChangedCallback(name: unknown, oldValue: unknown, newValue: unknown) {
    console.log(`element attributes changed. ${name}, ${oldValue}, ${newValue}`);
  }
}

export function registerAgGrid(): void {
  ModuleRegistry.registerModules([ClientSideRowModelModule, RangeSelectionModule]);

  LicenseManager.setLicenseKey(
    'Using_this_AG_Grid_Enterprise_key_( AG-048956 )_in_excess_of_the_licence_granted_is_not_permitted___Please_report_misuse_to_( legal@ag-grid.com )___For_help_with_changing_this_key_please_contact_( info@ag-grid.com )___( FalconSoft Ltd )_is_granted_a_( Single Application )_Developer_License_for_the_application_( Worksheet Systems )_only_for_( 1 )_Front-End_JavaScript_developer___All_Front-End_JavaScript_developers_working_on_( Worksheet Systems )_need_to_be_licensed___( Worksheet Systems )_has_been_granted_a_Deployment_License_Add-on_for_( 1 )_Production_Environment___This_key_works_with_AG_Grid_Enterprise_versions_released_before_( 9 October 2024 )____[v2]_MTcyODQyODQwMDAwMA==b531dde873c8dcc9fdaeca2244433c67'
  );

  customElements.define('ag-grid', AgGridWebComponent);
}

function createColDef(el: Element): ColDef {
  const colDef: ColDef = {};
  const type = el.getAttribute('type') || 'text';
  const displayFormat = el.getAttribute('format');

  colDef.field = el.getAttribute('field') as string;

  const width = el.getAttribute('width');

  if (width === '*') {
    colDef.flex = 1;
  } else if (width) {
    colDef.width = parseInt(width);
  }

  if (type && type === 'numeric') {
    colDef.cellDataType = 'number';
    colDef.type = 'rightAligned';
    colDef.valueFormatter = p =>
      p.value === null || p.value === undefined ? '' : format(p.value, displayFormat as string);
  }

  colDef.minWidth = el.getAttribute('min-width')
    ? parseInt(el.getAttribute('min-width') as string)
    : undefined;

  return colDef;
}
