// Language settings view
const LanguageSettingsView = {
  async render(container) {
    const langId = Sidebar.getCurrentLangId();
    if (!langId) { container.innerHTML = '<p class="text-muted">Select a language first.</p>'; return; }

    const lang = await window.api.languages.get(langId);
    if (!lang) { container.innerHTML = '<p class="text-muted">Language not found.</p>'; return; }

    const writingSystems = [
      { value: 'alphabet', label: 'Alphabet', desc: 'Each character represents a phoneme (e.g., Latin, Cyrillic)' },
      { value: 'abjad', label: 'Abjad', desc: 'Consonants are full letters, vowels are optional diacritics (e.g., Arabic, Hebrew)' },
      { value: 'abugida', label: 'Abugida', desc: 'Consonants carry inherent vowels, modified by diacritics (e.g., Devanagari, Thai)' },
      { value: 'syllabary', label: 'Syllabary', desc: 'Each character represents a syllable (e.g., Japanese Hiragana/Katakana)' },
      { value: 'logographic', label: 'Logographic', desc: 'Characters represent words or morphemes, may be composed of radicals (e.g., Chinese, Kanji)' },
      { value: 'mixed', label: 'Mixed', desc: 'Combination of multiple writing system types' }
    ];

    container.innerHTML = `
      <div class="flex-between">
        <h1>Language Settings</h1>
        <button class="btn btn-sm" id="langsettings-help" title="Help">?</button>
      </div>
      <p class="text-muted mb-16">Configure "${lang.name}"</p>

      <div class="card">
        <h3>Basic Information</h3>
        <div class="grid-2 mt-8">
          <div class="form-group">
            <label>Name</label>
            <input type="text" id="lang-name" value="${lang.name}">
          </div>
          <div class="form-group">
            <label>Author</label>
            <input type="text" id="lang-author" value="${lang.author || ''}">
          </div>
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea id="lang-description">${lang.description || ''}</textarea>
        </div>
      </div>

      <div class="card">
        <h3>Writing System</h3>
        <div class="form-group mt-8">
          <label>Type</label>
          <select id="lang-writing-system">
            ${writingSystems.map(ws => `
              <option value="${ws.value}" ${lang.writing_system_type === ws.value ? 'selected' : ''}>
                ${ws.label}
              </option>
            `).join('')}
          </select>
        </div>
        <div id="ws-description" class="text-sm text-muted mt-8">
          ${writingSystems.find(w => w.value === lang.writing_system_type)?.desc || ''}
        </div>
      </div>

      <div class="card">
        <h3>Grammar</h3>
        <div class="grid-2 mt-8">
          <div class="form-group">
            <label>Default Word Order</label>
            <select id="lang-word-order">
              ${['SVO', 'SOV', 'VSO', 'VOS', 'OSV', 'OVS', 'Free'].map(wo =>
                `<option value="${wo}" ${lang.word_order === wo ? 'selected' : ''}>${wo}</option>`
              ).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Language Type</label>
            <select id="lang-is-conlang">
              <option value="1" ${lang.is_conlang ? 'selected' : ''}>Constructed Language</option>
              <option value="0" ${!lang.is_conlang ? 'selected' : ''}>Natural Language</option>
            </select>
          </div>
        </div>
      </div>

      <div class="flex-row mt-16">
        <button class="btn btn-primary" id="lang-save">Save Changes</button>
        <button class="btn btn-danger" id="lang-delete">Delete Language</button>
      </div>
    `;

    // Writing system description update
    document.getElementById('lang-writing-system').onchange = function() {
      const ws = writingSystems.find(w => w.value === this.value);
      document.getElementById('ws-description').textContent = ws ? ws.desc : '';
    };

    // Save
    document.getElementById('lang-save').onclick = async () => {
      await window.api.languages.update(langId, {
        name: document.getElementById('lang-name').value,
        author: document.getElementById('lang-author').value,
        description: document.getElementById('lang-description').value,
        writing_system_type: document.getElementById('lang-writing-system').value,
        word_order: document.getElementById('lang-word-order').value,
        is_conlang: parseInt(document.getElementById('lang-is-conlang').value)
      });
      await Sidebar.loadLanguages();
      Sidebar.render();
      Toast.success('Settings saved');
    };

    // Help
    document.getElementById('langsettings-help').onclick = () => HelpSystem.show('language-settings');

    // Delete
    document.getElementById('lang-delete').onclick = async () => {
      const confirmed = await Modal.confirm('Delete Language', `Delete "${lang.name}"? This cannot be undone.`);
      if (!confirmed) return;
      await window.api.languages.delete(langId);
      Sidebar.currentLangId = null;
      await Sidebar.loadLanguages();
      Sidebar.render();
      App.navigate('home');
      Toast.success('Language deleted');
    };
  }
};
