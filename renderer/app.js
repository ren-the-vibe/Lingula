// App router and initialization
const App = {
  currentView: 'home',
  viewParams: {},

  views: {
    'home': HomeView,
    'language-settings': LanguageSettingsView,
    'alphabet': AlphabetView,
    'fonts': FontsView,
    'glyph-editor-canvas': GlyphEditorCanvasView,
    'glyph-editor-vector': GlyphEditorVectorView,
    'keyboard': KeyboardMapperView,
    'pronunciation': PronunciationView,
    'grammar': GrammarView,
    'vocabulary': VocabularyView,
    'text-editor': TextEditorView,
    'translator': TranslatorView,
    'spellchecker': SpellcheckerView
  },

  async init() {
    await Sidebar.init();
    this.navigate('home');

    // Listen for project changes
    window.api.on('project-changed', () => {
      Sidebar.currentLangId = null;
      Sidebar.loadLanguages().then(() => {
        Sidebar.render();
        this.navigate('home');
      });
    });

    // Listen for theme toggle from menu
    window.api.on('menu:toggleTheme', () => {
      const html = document.documentElement;
      const current = html.getAttribute('data-theme');
      html.setAttribute('data-theme', current === 'light' ? 'dark' : 'light');
    });

    // Listen for undo/redo from menu
    window.api.on('menu:undo', async () => {
      await window.api.invoke('undo:perform');
      // Refresh current view
      this.refreshCurrentView();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        window.api.project.save();
      }
    });
  },

  navigate(viewName, params = {}) {
    this.currentView = viewName;
    this.viewParams = params;
    const container = document.getElementById('view-container');
    const view = this.views[viewName];

    if (view) {
      view.render(container, params);
    } else {
      container.innerHTML = `<h2>View not found: ${viewName}</h2>`;
    }

    Sidebar.highlightActiveView();
  },

  refreshCurrentView() {
    const container = document.getElementById('view-container');
    const view = this.views[this.currentView];
    if (view) view.render(container, this.viewParams);
  }
};

// Boot
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
