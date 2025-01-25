class TabPanel extends HTMLElement {
  __noTraverse = true;
  constructor() {
    super();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    const tabs = Array.from(this.querySelectorAll('tab'));
    const tabTitles = tabs.map(tab => tab.getAttribute('title'));

    this.innerHTML = `
      <ul class="nav nav-tabs" role="tablist">
        ${tabTitles
          .map(
            (title, index) => `
          <li class="nav-item" role="presentation">
            <button class="nav-link ${
              index === 0 ? 'active' : ''
            }" id="tab-${index}-tab" data-bs-toggle="tab" data-bs-target="#tab-${index}" type="button" role="tab" aria-controls="tab-${index}" aria-selected="${
              index === 0
            }">${title}</button>
          </li>
        `
          )
          .join('')}
      </ul>
      <div class="tab-content">
        ${tabs
          .map(
            (tab, index) => `
          <div class="tab-pane fade ${
            index === 0 ? 'show active' : ''
          }" id="tab-${index}" role="tabpanel" aria-labelledby="tab-${index}-tab">
            ${tab.innerHTML}
          </div>
        `
          )
          .join('')}
      </div>
    `;

    // Initialize Bootstrap tab functionality
    this.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', event => {
        event.preventDefault();
        this.activateTab(link as HTMLElement);
      });
    });
  }

  activateTab(link: HTMLElement) {
    const tabs = this.querySelectorAll('.nav-link');
    const tabPanes = this.querySelectorAll('.tab-pane');

    tabs.forEach(tab => tab.classList.remove('active'));
    tabPanes.forEach(pane => pane.classList.remove('show', 'active'));

    link.classList.add('active');
    const target = this.querySelector(link.getAttribute('data-bs-target')!) as HTMLElement;
    target.classList.add('show', 'active');
  }
}

export function registerTabPanel() {
  customElements.define('tab-panel', TabPanel);
}
