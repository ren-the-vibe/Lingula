// Home / Dashboard view
const HomeView = {
  async render(container) {
    const languages = await window.api.languages.list();
    const conlangs = languages.filter(l => l.is_conlang);
    const natlangs = languages.filter(l => !l.is_conlang);

    container.innerHTML = `
      <div class="flex-between">
        <h1>Dashboard</h1>
        <button class="btn btn-sm" id="home-help" title="Help">?</button>
      </div>
      <p class="text-muted mb-16">Manage your constructed languages and project settings.</p>

      <div class="flex-between mb-16">
        <h2>Constructed Languages (${conlangs.length})</h2>
        <div class="flex-row">
          <button class="btn btn-primary" id="home-new-conlang">+ New Conlang</button>
          <button class="btn" id="home-new-natlang">+ Add Natural Language</button>
        </div>
      </div>

      ${conlangs.length === 0 ? `
        <div class="empty-state">
          <h3>No constructed languages yet</h3>
          <p>Create your first conlang to get started!</p>
        </div>
      ` : `
        <div class="grid-3 mb-16">
          ${conlangs.map(l => `
            <div class="card lang-card" data-id="${l.id}">
              <div class="card-header">
                <h3>${l.name}</h3>
                <span class="ws-badge ws-${l.writing_system_type}">${l.writing_system_type}</span>
              </div>
              <p class="text-sm text-muted">${l.description || 'No description'}</p>
              <p class="text-sm text-muted mt-8">Word order: ${l.word_order}</p>
              ${l.author ? `<p class="text-sm text-muted">Author: ${l.author}</p>` : ''}
              <div class="flex-row mt-8">
                <button class="btn btn-sm lang-open" data-id="${l.id}">Open</button>
                <button class="btn btn-sm btn-danger lang-delete" data-id="${l.id}" data-name="${l.name}">Delete</button>
              </div>
            </div>
          `).join('')}
        </div>
      `}

      ${natlangs.length > 0 ? `
        <h3 class="mb-8">Natural Languages</h3>
        <div class="grid-3">
          ${natlangs.map(l => `
            <div class="card" data-id="${l.id}">
              <div class="flex-between">
                <h4>${l.name}</h4>
                <span class="badge">Base</span>
              </div>
              <p class="text-sm text-muted">${l.description || 'Reference language'}</p>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <div class="card mt-16">
        <h3>Project Actions</h3>
        <div class="flex-row mt-8">
          <button class="btn" id="home-save">Save Project</button>
          <button class="btn" id="home-save-as">Save As...</button>
          <button class="btn" id="home-open">Open Project...</button>
          <button class="btn" id="home-new-project">New Project</button>
        </div>
      </div>
    `;

    // Bind events
    document.getElementById('home-new-conlang').onclick = async () => {
      const name = await Modal.prompt('New Conlang', 'Language name:');
      if (!name) return;
      const lang = await window.api.languages.create({ name, is_conlang: 1 });
      Sidebar.currentLangId = lang.id;
      await Sidebar.loadLanguages();
      Sidebar.render();
      App.navigate('language-settings');
      Toast.success(`Created "${name}"`);
    };

    document.getElementById('home-new-natlang').onclick = async () => {
      const name = await Modal.prompt('Add Natural Language', 'Language name (e.g., French, Japanese):');
      if (!name) return;
      await window.api.languages.create({ name, is_conlang: 0 });
      await Sidebar.loadLanguages();
      Sidebar.render();
      HomeView.render(container);
      Toast.success(`Added "${name}"`);
    };

    document.querySelectorAll('.lang-open').forEach(btn => {
      btn.onclick = () => {
        const id = parseInt(btn.dataset.id);
        Sidebar.currentLangId = id;
        Sidebar.render();
        App.navigate('alphabet');
      };
    });

    document.querySelectorAll('.lang-delete').forEach(btn => {
      btn.onclick = async () => {
        const id = parseInt(btn.dataset.id);
        const name = btn.dataset.name;
        const confirmed = await Modal.confirm('Delete Language', `Are you sure you want to delete "${name}"? This cannot be undone.`);
        if (!confirmed) return;
        await window.api.languages.delete(id);
        if (Sidebar.currentLangId === id) Sidebar.currentLangId = null;
        await Sidebar.loadLanguages();
        Sidebar.render();
        HomeView.render(container);
        Toast.success(`Deleted "${name}"`);
      };
    });

    // Context menu for language cards
    document.querySelectorAll('.lang-card').forEach(card => {
      card.oncontextmenu = (e) => {
        e.preventDefault();
        const id = parseInt(card.dataset.id);
        ContextMenu.show(e.clientX, e.clientY, [
          { label: 'Open', action: 'open', onClick: () => {
            Sidebar.currentLangId = id;
            Sidebar.render();
            App.navigate('alphabet');
          }},
          { label: 'Settings', action: 'settings', onClick: () => {
            Sidebar.currentLangId = id;
            Sidebar.render();
            App.navigate('language-settings');
          }},
          { separator: true },
          { label: 'Delete', action: 'delete', danger: true, onClick: async () => {
            const confirmed = await Modal.confirm('Delete', 'Delete this language?');
            if (!confirmed) return;
            await window.api.languages.delete(id);
            if (Sidebar.currentLangId === id) Sidebar.currentLangId = null;
            await Sidebar.loadLanguages();
            Sidebar.render();
            HomeView.render(container);
          }}
        ]);
      };
    });

    // Help
    document.getElementById('home-help').onclick = () => HelpSystem.show('home');

    // Project actions
    document.getElementById('home-save').onclick = () => window.api.project.save();
    document.getElementById('home-save-as').onclick = () => window.api.project.saveAs();
    document.getElementById('home-open').onclick = () => window.api.project.open();
    document.getElementById('home-new-project').onclick = async () => {
      const confirmed = await Modal.confirm('New Project', 'Create a new project? Unsaved changes will be lost.');
      if (confirmed) window.api.project.new();
    };
  }
};
