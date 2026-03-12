// Fonts management view
const FontsView = {
  currentFontId: null,

  async render(container) {
    const langId = Sidebar.getCurrentLangId();
    if (!langId) { container.innerHTML = '<p class="text-muted">Select a language first.</p>'; return; }

    const lang = await window.api.languages.get(langId);
    const fonts = await window.api.fonts.list(langId);
    const chars = await window.api.characters.list(langId);

    if (!this.currentFontId && fonts.length > 0) {
      this.currentFontId = fonts[0].id;
    }

    const currentFont = fonts.find(f => f.id === this.currentFontId);
    let glyphs = [];
    if (this.currentFontId) {
      glyphs = await window.api.glyphs.listForFont(this.currentFontId);
    }
    const glyphMap = {};
    for (const g of glyphs) glyphMap[g.character_id] = g;

    container.innerHTML = `
      <div class="flex-between mb-16">
        <div>
          <h1>Fonts</h1>
          <p class="text-muted">${lang.name} &mdash; ${fonts.length} font(s)</p>
        </div>
        <div class="flex-row">
          <button class="btn btn-sm" id="fonts-help" title="Help">?</button>
          <button class="btn btn-primary" id="font-create">+ New Font</button>
          ${currentFont ? `<button class="btn" id="font-export">Export TTF/OTF</button>` : ''}
        </div>
      </div>

      ${fonts.length > 0 ? `
        <div class="tabs mb-16">
          ${fonts.map(f => `
            <button class="tab ${f.id === this.currentFontId ? 'active' : ''}" data-font-id="${f.id}">
              ${f.name}
              <span class="text-sm text-muted">(${f.editor_mode})</span>
            </button>
          `).join('')}
        </div>
      ` : ''}

      ${currentFont ? `
        <div class="card mb-16">
          <div class="flex-between">
            <div>
              <h3>${currentFont.name}</h3>
              <p class="text-sm text-muted">
                Editor: ${currentFont.editor_mode} | UPM: ${currentFont.units_per_em} |
                Ascender: ${currentFont.ascender} | Descender: ${currentFont.descender}
              </p>
            </div>
            <div class="flex-row">
              <button class="btn btn-sm" id="font-edit-meta">Edit Font</button>
              <button class="btn btn-sm btn-danger" id="font-delete">Delete Font</button>
            </div>
          </div>
        </div>

        ${chars.length > 0 ? `
          <h3 class="mb-8">Glyphs (${Object.keys(glyphMap).length}/${chars.length} defined)</h3>
          <div class="glyph-grid">
            ${chars.map(c => {
              const g = glyphMap[c.id];
              const hasGlyph = g && (g.svg_data || g.canvas_data);
              return `
                <div class="glyph-grid-item" data-char-id="${c.id}" data-font-id="${this.currentFontId}">
                  <div class="glyph-preview">
                    ${hasGlyph ? this.renderGlyphPreview(g) : '<span class="glyph-placeholder">Draw</span>'}
                  </div>
                  <div class="glyph-label">${c.name}</div>
                  <div class="glyph-romanization">${c.romanization}</div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <h3>No characters defined</h3>
            <p>Go to Alphabet to add characters first, then draw glyphs here.</p>
          </div>
        `}
      ` : `
        <div class="empty-state">
          <h3>No fonts yet</h3>
          <p>Create a font to start drawing glyphs for your characters.</p>
        </div>
      `}
    `;

    this.bindEvents(container, langId, fonts, currentFont);
  },

  renderGlyphPreview(glyph) {
    if (glyph.svg_data) {
      return `<svg viewBox="0 0 ${glyph.width} ${glyph.height}" width="48" height="48">
        <path d="${glyph.svg_data}" fill="black"/>
      </svg>`;
    }
    if (glyph.canvas_data) {
      if (glyph.canvas_data.startsWith('data:image')) {
        return `<img src="${glyph.canvas_data}" alt="glyph">`;
      }
      return '<span class="glyph-placeholder">Drawn</span>';
    }
    return '<span class="glyph-placeholder">Empty</span>';
  },

  bindEvents(container, langId, fonts, currentFont) {
    // Help
    document.getElementById('fonts-help').onclick = () => HelpSystem.show('fonts');

    // Font tabs
    document.querySelectorAll('.tab[data-font-id]').forEach(tab => {
      tab.onclick = () => {
        this.currentFontId = parseInt(tab.dataset.fontId);
        this.render(container);
      };
    });

    // Create font
    document.getElementById('font-create').onclick = () => {
      Modal.show('New Font', `
        <div class="form-group">
          <label>Font Name</label>
          <input type="text" id="new-font-name" placeholder="e.g., Printed, Noble Script">
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea id="new-font-desc" placeholder="Optional description"></textarea>
        </div>
        <div class="form-group">
          <label>Editor Mode</label>
          <select id="new-font-mode">
            <option value="canvas">Canvas (Freehand Drawing)</option>
            <option value="vector">Vector (SVG Path Editor)</option>
          </select>
        </div>
        <div class="grid-3">
          <div class="form-group">
            <label>Units Per Em</label>
            <input type="number" id="new-font-upm" value="1000">
          </div>
          <div class="form-group">
            <label>Ascender</label>
            <input type="number" id="new-font-asc" value="800">
          </div>
          <div class="form-group">
            <label>Descender</label>
            <input type="number" id="new-font-desc-val" value="-200">
          </div>
        </div>
      `, {
        buttons: [
          { label: 'Cancel', action: 'cancel', onClick: () => Modal.hide() },
          { label: 'Create', action: 'create', class: 'btn-primary', onClick: async () => {
            const name = document.getElementById('new-font-name').value;
            if (!name) { Toast.error('Name required'); return; }
            const font = await window.api.fonts.create({
              language_id: langId,
              name,
              description: document.getElementById('new-font-desc').value,
              editor_mode: document.getElementById('new-font-mode').value,
              units_per_em: parseInt(document.getElementById('new-font-upm').value) || 1000,
              ascender: parseInt(document.getElementById('new-font-asc').value) || 800,
              descender: parseInt(document.getElementById('new-font-desc-val').value) || -200
            });
            this.currentFontId = font.id;
            Modal.hide();
            this.render(container);
            Toast.success(`Font "${name}" created`);
          }}
        ]
      });
    };

    // Edit font metadata
    if (document.getElementById('font-edit-meta') && currentFont) {
      document.getElementById('font-edit-meta').onclick = () => {
        Modal.show('Edit Font', `
          <div class="form-group">
            <label>Name</label>
            <input type="text" id="edit-font-name" value="${currentFont.name}">
          </div>
          <div class="form-group">
            <label>Description</label>
            <textarea id="edit-font-desc">${currentFont.description || ''}</textarea>
          </div>
          <div class="grid-3">
            <div class="form-group">
              <label>Units Per Em</label>
              <input type="number" id="edit-font-upm" value="${currentFont.units_per_em}">
            </div>
            <div class="form-group">
              <label>Ascender</label>
              <input type="number" id="edit-font-asc" value="${currentFont.ascender}">
            </div>
            <div class="form-group">
              <label>Descender</label>
              <input type="number" id="edit-font-desc-val" value="${currentFont.descender}">
            </div>
          </div>
        `, {
          buttons: [
            { label: 'Cancel', action: 'cancel', onClick: () => Modal.hide() },
            { label: 'Save', action: 'save', class: 'btn-primary', onClick: async () => {
              await window.api.fonts.update(currentFont.id, {
                name: document.getElementById('edit-font-name').value,
                description: document.getElementById('edit-font-desc').value,
                units_per_em: parseInt(document.getElementById('edit-font-upm').value),
                ascender: parseInt(document.getElementById('edit-font-asc').value),
                descender: parseInt(document.getElementById('edit-font-desc-val').value)
              });
              Modal.hide();
              this.render(container);
              Toast.success('Font updated');
            }}
          ]
        });
      };
    }

    // Delete font
    if (document.getElementById('font-delete')) {
      document.getElementById('font-delete').onclick = async () => {
        const confirmed = await Modal.confirm('Delete Font', `Delete "${currentFont.name}"?`);
        if (!confirmed) return;
        await window.api.fonts.delete(currentFont.id);
        this.currentFontId = null;
        this.render(container);
        Toast.success('Font deleted');
      };
    }

    // Export
    if (document.getElementById('font-export') && currentFont) {
      document.getElementById('font-export').onclick = async () => {
        const result = await window.api.fonts.exportTTF(currentFont.id);
        if (result.error) Toast.error(result.error);
        else if (!result.canceled) Toast.success(`Exported to ${result.path}`);
      };
    }

    // Glyph cells — open editor
    document.querySelectorAll('.glyph-grid-item').forEach(item => {
      item.onclick = () => {
        const charId = parseInt(item.dataset.charId);
        const fontId = parseInt(item.dataset.fontId);
        if (currentFont.editor_mode === 'vector') {
          App.navigate('glyph-editor-vector', { fontId, charId });
        } else {
          App.navigate('glyph-editor-canvas', { fontId, charId });
        }
      };
    });
  }
};
