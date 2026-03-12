// Sidebar component
const Sidebar = {
  currentLangId: null,
  languages: [],

  async init() {
    await this.loadLanguages();
    this.render();
  },

  async loadLanguages() {
    this.languages = await window.api.languages.list();
  },

  render() {
    const sidebar = document.getElementById('sidebar');
    const conlangs = this.languages.filter(l => l.is_conlang);
    const natlangs = this.languages.filter(l => !l.is_conlang);

    sidebar.innerHTML = `
      <div class="sidebar-header">
        <div class="sidebar-logo">Lingula</div>
        <div class="sidebar-subtitle">Conlang Creation Tool</div>
      </div>

      <div class="sidebar-lang-selector">
        <select id="sidebar-lang-select">
          <option value="">-- Select Language --</option>
          ${conlangs.length ? `<optgroup label="Constructed Languages">
            ${conlangs.map(l => `<option value="${l.id}" ${l.id === this.currentLangId ? 'selected' : ''}>${l.name}</option>`).join('')}
          </optgroup>` : ''}
          ${natlangs.length ? `<optgroup label="Natural Languages">
            ${natlangs.map(l => `<option value="${l.id}" ${l.id === this.currentLangId ? 'selected' : ''}>${l.name}</option>`).join('')}
          </optgroup>` : ''}
        </select>
        <div class="sidebar-lang-actions">
          <button class="btn btn-sm btn-primary" id="sidebar-new-lang">+ New Language</button>
          <button class="btn btn-sm" id="sidebar-manage-langs">Manage</button>
        </div>
      </div>

      <div class="sidebar-nav">
        <div class="sidebar-item" data-view="home">
          <span class="sidebar-item-icon">&#9751;</span>
          <span>Dashboard</span>
        </div>

        ${this.currentLangId ? `
          <div class="sidebar-section-label">Script & Writing</div>
          <div class="sidebar-item" data-view="alphabet">
            <span class="sidebar-item-icon">&#9000;</span>
            <span>Alphabet</span>
          </div>
          <div class="sidebar-item" data-view="fonts">
            <span class="sidebar-item-icon">&#9998;</span>
            <span>Fonts</span>
          </div>
          <div class="sidebar-item" data-view="keyboard">
            <span class="sidebar-item-icon">&#9000;</span>
            <span>Keyboard</span>
          </div>

          <div class="sidebar-section-label">Language</div>
          <div class="sidebar-item" data-view="pronunciation">
            <span class="sidebar-item-icon">&#9835;</span>
            <span>Pronunciation</span>
          </div>
          <div class="sidebar-item" data-view="grammar">
            <span class="sidebar-item-icon">&#9997;</span>
            <span>Grammar</span>
          </div>
          <div class="sidebar-item" data-view="vocabulary">
            <span class="sidebar-item-icon">&#9776;</span>
            <span>Dictionary</span>
          </div>

          <div class="sidebar-section-label">Tools</div>
          <div class="sidebar-item" data-view="text-editor">
            <span class="sidebar-item-icon">&#9998;</span>
            <span>Text Editor</span>
          </div>
          <div class="sidebar-item" data-view="translator">
            <span class="sidebar-item-icon">&#8644;</span>
            <span>Translator</span>
          </div>
          <div class="sidebar-item" data-view="spellchecker">
            <span class="sidebar-item-icon">&#10003;</span>
            <span>Spell Checker</span>
          </div>
          <div class="sidebar-item" data-view="language-settings">
            <span class="sidebar-item-icon">&#9881;</span>
            <span>Settings</span>
          </div>
        ` : ''}
      </div>

      <div class="sidebar-footer">
        <button class="btn btn-sm" id="sidebar-theme-toggle" title="Toggle theme">Theme</button>
      </div>
    `;

    this.bindEvents();
    this.highlightActiveView();
  },

  bindEvents() {
    // Language selector
    const select = document.getElementById('sidebar-lang-select');
    if (select) {
      select.onchange = () => {
        this.currentLangId = select.value ? parseInt(select.value) : null;
        this.render();
        if (this.currentLangId) {
          App.navigate('alphabet');
        } else {
          App.navigate('home');
        }
      };
    }

    // New language
    const newBtn = document.getElementById('sidebar-new-lang');
    if (newBtn) {
      newBtn.onclick = async () => {
        const name = await Modal.prompt('New Language', 'Language name:');
        if (!name) return;
        const lang = await window.api.languages.create({ name, is_conlang: 1 });
        await this.loadLanguages();
        this.currentLangId = lang.id;
        this.render();
        App.navigate('language-settings');
        Toast.success(`Created "${name}"`);
      };
    }

    // Manage languages
    const manageBtn = document.getElementById('sidebar-manage-langs');
    if (manageBtn) {
      manageBtn.onclick = () => App.navigate('home');
    }

    // Nav items
    document.querySelectorAll('.sidebar-item').forEach(item => {
      item.onclick = () => {
        const view = item.dataset.view;
        App.navigate(view);
      };

      // Context menu for language items
      item.oncontextmenu = (e) => {
        e.preventDefault();
        const view = item.dataset.view;
        const items = [
          { label: `Open ${view}`, action: 'open', onClick: () => App.navigate(view) }
        ];
        ContextMenu.show(e.clientX, e.clientY, items);
      };
    });

    // Theme toggle
    const themeBtn = document.getElementById('sidebar-theme-toggle');
    if (themeBtn) {
      themeBtn.onclick = () => {
        const html = document.documentElement;
        const current = html.getAttribute('data-theme');
        html.setAttribute('data-theme', current === 'light' ? 'dark' : 'light');
      };
    }
  },

  highlightActiveView() {
    document.querySelectorAll('.sidebar-item').forEach(item => {
      item.classList.toggle('active', item.dataset.view === App.currentView);
    });
  },

  getCurrentLangId() {
    return this.currentLangId;
  }
};
