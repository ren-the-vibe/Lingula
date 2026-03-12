// Vocabulary / Dictionary view
const VocabularyView = {
  searchQuery: '',
  sortBy: 'romanization',
  sortDir: 'asc',
  filterPOS: null,

  async render(container) {
    const langId = Sidebar.getCurrentLangId();
    if (!langId) { container.innerHTML = '<p class="text-muted">Select a language first.</p>'; return; }

    const lang = await window.api.languages.get(langId);
    const pos = await window.api.partsOfSpeech.list(langId);

    let words;
    if (this.searchQuery) {
      words = await window.api.vocabulary.search(langId, this.searchQuery);
    } else {
      words = await window.api.vocabulary.list(langId, {
        sortBy: this.sortBy,
        sortDir: this.sortDir,
        partOfSpeechId: this.filterPOS
      });
    }

    container.innerHTML = `
      <div class="flex-between mb-16">
        <div>
          <h1>Dictionary</h1>
          <p class="text-muted">${lang.name} — ${words.length} word(s)</p>
        </div>
        <div class="flex-row">
          <button class="btn btn-sm" id="vocab-help" title="Help">?</button>
          <button class="btn" id="vocab-import">Import</button>
          <button class="btn" id="vocab-export">Export</button>
          <button class="btn btn-primary" id="vocab-add">+ Add Word</button>
        </div>
      </div>

      <div class="toolbar">
        <input type="search" id="vocab-search" placeholder="Search words, definitions, IPA..."
          value="${this.searchQuery}" style="width: 300px;">
        <select id="vocab-pos-filter" style="width: 160px;">
          <option value="">All parts of speech</option>
          ${pos.map(p => `<option value="${p.id}" ${this.filterPOS == p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
        </select>
      </div>

      ${words.length > 0 ? `
        <table class="data-table">
          <thead>
            <tr>
              <th data-sort="word">Word</th>
              <th data-sort="romanization">Romanization</th>
              <th data-sort="ipa">IPA</th>
              <th>Part of Speech</th>
              <th data-sort="definition">Definition</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${words.map(w => `
              <tr data-word-id="${w.id}">
                <td><strong>${w.word || '—'}</strong></td>
                <td class="text-mono">${w.romanization}</td>
                <td class="ipa-display">${w.ipa || '—'}</td>
                <td>${w.pos_name ? `<span class="badge">${w.pos_abbr || w.pos_name}</span>` : '—'}</td>
                <td>${w.definition}</td>
                <td>
                  <div class="flex-row">
                    <button class="btn btn-sm word-edit" data-id="${w.id}">Edit</button>
                    <button class="btn btn-sm btn-danger word-delete" data-id="${w.id}">Del</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : `
        <div class="empty-state">
          <h3>${this.searchQuery ? 'No results found' : 'No words yet'}</h3>
          <p>${this.searchQuery ? 'Try a different search term.' : 'Add your first word to the dictionary.'}</p>
        </div>
      `}
    `;

    this.bindEvents(container, langId, pos);
  },

  bindEvents(container, langId, pos) {
    // Help
    document.getElementById('vocab-help').onclick = () => HelpSystem.show('vocabulary');

    // Search
    const searchInput = document.getElementById('vocab-search');
    let searchTimeout;
    searchInput.oninput = () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        this.searchQuery = searchInput.value;
        this.render(container);
      }, 300);
    };

    // POS filter
    document.getElementById('vocab-pos-filter').onchange = (e) => {
      this.filterPOS = e.target.value || null;
      this.render(container);
    };

    // Column sort
    document.querySelectorAll('th[data-sort]').forEach(th => {
      th.onclick = () => {
        const col = th.dataset.sort;
        if (this.sortBy === col) {
          this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          this.sortBy = col;
          this.sortDir = 'asc';
        }
        this.render(container);
      };
    });

    // Add word
    document.getElementById('vocab-add').onclick = () => this.showWordModal(langId, null, pos, container);

    // Edit word
    document.querySelectorAll('.word-edit').forEach(btn => {
      btn.onclick = async () => {
        const word = await window.api.vocabulary.get(parseInt(btn.dataset.id));
        this.showWordModal(langId, word, pos, container);
      };
    });

    // Delete word
    document.querySelectorAll('.word-delete').forEach(btn => {
      btn.onclick = async () => {
        await window.api.vocabulary.delete(parseInt(btn.dataset.id));
        this.render(container);
      };
    });

    // Context menu on rows
    document.querySelectorAll('[data-word-id]').forEach(row => {
      row.oncontextmenu = (e) => {
        e.preventDefault();
        const id = parseInt(row.dataset.wordId);
        ContextMenu.show(e.clientX, e.clientY, [
          { label: 'Edit', action: 'edit', onClick: async () => {
            const word = await window.api.vocabulary.get(id);
            this.showWordModal(langId, word, pos, container);
          }},
          { separator: true },
          { label: 'Delete', action: 'delete', danger: true, onClick: async () => {
            await window.api.vocabulary.delete(id);
            this.render(container);
          }}
        ]);
      };
    });

    // Import
    document.getElementById('vocab-import').onclick = async () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const text = await file.text();
        try {
          const words = JSON.parse(text);
          if (!Array.isArray(words)) throw new Error('Expected JSON array');
          await window.api.vocabulary.importJSON(langId, words);
          Toast.success(`Imported ${words.length} words`);
          this.render(container);
        } catch (err) {
          Toast.error(`Import failed: ${err.message}`);
        }
      };
      input.click();
    };

    // Export
    document.getElementById('vocab-export').onclick = async () => {
      const words = await window.api.vocabulary.exportJSON(langId);
      const blob = new Blob([JSON.stringify(words, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(await window.api.languages.get(langId)).name}_vocabulary.json`;
      a.click();
      URL.revokeObjectURL(url);
      Toast.success(`Exported ${words.length} words`);
    };
  },

  showWordModal(langId, existing, pos, container) {
    const isEdit = !!existing;
    Modal.show(isEdit ? 'Edit Word' : 'Add Word', `
      <div class="grid-2">
        <div class="form-group"><label>Word (custom script)</label>
          <input type="text" id="word-word" value="${existing?.word || ''}">
        </div>
        <div class="form-group"><label>Romanization</label>
          <input type="text" id="word-roman" value="${existing?.romanization || ''}">
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group"><label>IPA</label>
          <input type="text" id="word-ipa" value="${existing?.ipa || ''}">
        </div>
        <div class="form-group"><label>Part of Speech</label>
          <select id="word-pos">
            <option value="">None</option>
            ${pos.map(p => `<option value="${p.id}" ${existing?.part_of_speech_id === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group"><label>Definition</label>
        <textarea id="word-def">${existing?.definition || ''}</textarea>
      </div>
      <div class="form-group"><label>Notes</label>
        <textarea id="word-notes" style="min-height: 40px;">${existing?.notes || ''}</textarea>
      </div>
      <div class="grid-2">
        <div class="form-group"><label>Example Sentence</label>
          <input type="text" id="word-example" value="${existing?.example_sentence || ''}">
        </div>
        <div class="form-group"><label>Example Translation</label>
          <input type="text" id="word-example-trans" value="${existing?.example_translation || ''}">
        </div>
      </div>
      <div class="form-group"><label>Tags (comma-separated)</label>
        <input type="text" id="word-tags" value="${existing?.tags || ''}">
      </div>
    `, {
      buttons: [
        { label: 'Cancel', action: 'cancel', onClick: () => Modal.hide() },
        { label: isEdit ? 'Save' : 'Add', action: 'save', class: 'btn-primary', onClick: async () => {
          const data = {
            language_id: langId,
            word: document.getElementById('word-word').value,
            romanization: document.getElementById('word-roman').value,
            ipa: document.getElementById('word-ipa').value,
            part_of_speech_id: document.getElementById('word-pos').value ? parseInt(document.getElementById('word-pos').value) : null,
            definition: document.getElementById('word-def').value,
            notes: document.getElementById('word-notes').value,
            example_sentence: document.getElementById('word-example').value,
            example_translation: document.getElementById('word-example-trans').value,
            tags: document.getElementById('word-tags').value
          };
          if (!data.definition && !data.word) { Toast.error('Word or definition required'); return; }
          if (isEdit) await window.api.vocabulary.update(existing.id, data);
          else await window.api.vocabulary.create(data);
          Modal.hide();
          this.render(container);
        }}
      ]
    });
  }
};
