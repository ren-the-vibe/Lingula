// In-app text editor with custom glyph rendering
const TextEditorView = {
  activeLangId: null,
  activeFontId: null,
  keyMappings: {},
  glyphMap: {},
  charMap: {},
  content: [],  // Array of { charId, romanization }
  cursorPos: 0,
  spellCheckEnabled: false,
  undoStack: [],
  redoStack: [],

  async render(container) {
    const langId = Sidebar.getCurrentLangId();
    if (!langId) { container.innerHTML = '<p class="text-muted">Select a language first.</p>'; return; }

    this.activeLangId = langId;
    const lang = await window.api.languages.get(langId);
    const fonts = await window.api.fonts.list(langId);
    const allLangs = await window.api.languages.list();

    if (!this.activeFontId && fonts.length > 0) {
      this.activeFontId = fonts[0].id;
    }

    // Load keyboard mappings
    await this.loadKeyMappings(langId);
    if (this.activeFontId) {
      await this.loadGlyphs(this.activeFontId);
    }

    container.innerHTML = `
      <div class="flex-between">
        <h1>Text Editor</h1>
        <button class="btn btn-sm" id="te-help" title="Help">?</button>
      </div>
      <p class="text-muted mb-8">${lang.name} — Type using your custom keyboard layout</p>

      <div class="text-editor-wrapper">
        <div class="text-editor-toolbar">
          <label class="text-sm">Language:</label>
          <select id="te-lang" style="width: 150px;">
            ${allLangs.filter(l => l.is_conlang).map(l =>
              `<option value="${l.id}" ${l.id === langId ? 'selected' : ''}>${l.name}</option>`
            ).join('')}
          </select>
          <label class="text-sm">Font:</label>
          <select id="te-font" style="width: 150px;">
            ${fonts.map(f => `<option value="${f.id}" ${f.id === this.activeFontId ? 'selected' : ''}>${f.name}</option>`).join('')}
            ${fonts.length === 0 ? '<option value="">No fonts</option>' : ''}
          </select>
          <div class="toolbar-separator"></div>
          <button class="btn btn-sm" id="te-clear">Clear</button>
          <button class="btn btn-sm" id="te-copy-roman">Copy Romanized</button>
          <button class="btn btn-sm" id="te-copy-text">Copy as Text</button>
          <div class="toolbar-separator"></div>
          <label class="text-sm">
            <input type="checkbox" id="te-spellcheck" ${this.spellCheckEnabled ? 'checked' : ''}> Spell Check
          </label>
        </div>

        <div class="text-editor-area">
          <div id="te-content" class="text-editor-content" tabindex="0"></div>
          <div id="te-romanization" class="text-editor-romanization"></div>
        </div>
      </div>
    `;

    this.renderContent();
    this.bindEvents(container);
  },

  async loadKeyMappings(langId) {
    try {
      const layout = await window.api.keyboard.getLayout(langId);
      const mappings = await window.api.keyboard.getMappings(layout.id);
      this.keyMappings = {};
      this.charMap = {};
      for (const m of mappings) {
        const key = `${m.key_code}_${m.shift}_${m.ctrl}_${m.alt}`;
        this.keyMappings[key] = m;
        this.charMap[m.character_id] = m;
      }
    } catch (e) {
      this.keyMappings = {};
    }
  },

  async loadGlyphs(fontId) {
    try {
      const glyphs = await window.api.glyphs.listForFont(fontId);
      this.glyphMap = {};
      for (const g of glyphs) {
        this.glyphMap[g.character_id] = g;
      }
    } catch (e) {
      this.glyphMap = {};
    }
  },

  renderContent() {
    const contentEl = document.getElementById('te-content');
    const romanEl = document.getElementById('te-romanization');
    if (!contentEl) return;

    let html = '';
    let romanText = '';

    for (let i = 0; i < this.content.length; i++) {
      const item = this.content[i];
      if (item.type === 'space') {
        html += '&nbsp;';
        romanText += ' ';
      } else if (item.type === 'newline') {
        html += '<br>';
        romanText += '\n';
      } else if (item.type === 'char') {
        const glyph = this.glyphMap[item.charId];
        const charInfo = this.charMap[item.charId];
        const roman = item.romanization || charInfo?.romanization || '?';
        const misspelled = item.misspelled ? 'misspelled' : '';

        if (glyph && glyph.svg_data) {
          html += `<span class="text-glyph ${misspelled}" data-idx="${i}" title="${roman}">
            <svg viewBox="0 0 ${glyph.width} ${glyph.height}" height="1.5em"><path d="${glyph.svg_data}" fill="currentColor"/></svg>
          </span>`;
        } else if (glyph && glyph.canvas_data && glyph.canvas_data.startsWith('data:image')) {
          html += `<span class="text-glyph ${misspelled}" data-idx="${i}" title="${roman}">
            <img src="${glyph.canvas_data}" alt="${roman}">
          </span>`;
        } else {
          // Fallback: show romanization
          html += `<span class="${misspelled}" data-idx="${i}" style="color: var(--accent);" title="No glyph">[${roman}]</span>`;
        }
        romanText += roman;
      } else if (item.type === 'text') {
        html += item.text;
        romanText += item.text;
      }
    }

    // Add cursor placeholder
    html += '<span id="te-cursor" class="text-accent">|</span>';

    contentEl.innerHTML = html;
    romanEl.textContent = romanText;

    // Blink cursor
    const cursor = document.getElementById('te-cursor');
    if (cursor) {
      cursor.style.animation = 'none';
      cursor.style.opacity = '1';
      let visible = true;
      clearInterval(this._cursorInterval);
      this._cursorInterval = setInterval(() => {
        visible = !visible;
        cursor.style.opacity = visible ? '1' : '0';
      }, 530);
    }
  },

  pushUndo() {
    this.undoStack.push(JSON.parse(JSON.stringify(this.content)));
    this.redoStack = [];
  },

  bindEvents(container) {
    // Help
    document.getElementById('te-help').onclick = () => HelpSystem.show('text-editor');

    const contentEl = document.getElementById('te-content');

    // Keyboard input
    contentEl.onkeydown = (e) => {
      // Undo/redo
      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        if (this.undoStack.length > 0) {
          this.redoStack.push(JSON.parse(JSON.stringify(this.content)));
          this.content = this.undoStack.pop();
          this.renderContent();
        }
        return;
      }
      if (e.ctrlKey && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) {
        e.preventDefault();
        if (this.redoStack.length > 0) {
          this.undoStack.push(JSON.parse(JSON.stringify(this.content)));
          this.content = this.redoStack.pop();
          this.renderContent();
        }
        return;
      }

      // Backspace
      if (e.key === 'Backspace') {
        e.preventDefault();
        if (this.content.length > 0) {
          this.pushUndo();
          this.content.pop();
          this.renderContent();
        }
        return;
      }

      // Enter
      if (e.key === 'Enter') {
        e.preventDefault();
        this.pushUndo();
        this.content.push({ type: 'newline' });
        this.renderContent();
        return;
      }

      // Space
      if (e.key === ' ') {
        e.preventDefault();
        this.pushUndo();
        this.content.push({ type: 'space' });
        this.renderContent();
        return;
      }

      // Check keyboard mapping
      const mappingKey = `${e.code}_${e.shiftKey ? 1 : 0}_${e.ctrlKey ? 1 : 0}_${e.altKey ? 1 : 0}`;
      const mapping = this.keyMappings[mappingKey];

      if (mapping) {
        e.preventDefault();
        this.pushUndo();
        this.content.push({
          type: 'char',
          charId: mapping.character_id,
          romanization: mapping.romanization
        });
        this.renderContent();
        return;
      }

      // Let regular typing pass through for unmapped keys
      if (e.key.length === 1 && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        this.pushUndo();
        this.content.push({ type: 'text', text: e.key });
        this.renderContent();
      }
    };

    // Focus on click
    contentEl.onclick = () => contentEl.focus();

    // Font change
    document.getElementById('te-font').onchange = async (e) => {
      this.activeFontId = parseInt(e.target.value) || null;
      if (this.activeFontId) await this.loadGlyphs(this.activeFontId);
      this.renderContent();
    };

    // Language change
    document.getElementById('te-lang').onchange = async (e) => {
      const newLangId = parseInt(e.target.value);
      Sidebar.currentLangId = newLangId;
      Sidebar.render();
      this.render(container);
    };

    // Clear
    document.getElementById('te-clear').onclick = async () => {
      const confirmed = await Modal.confirm('Clear', 'Clear all text?');
      if (!confirmed) return;
      this.pushUndo();
      this.content = [];
      this.renderContent();
    };

    // Copy romanized
    document.getElementById('te-copy-roman').onclick = () => {
      const text = this.content.map(item => {
        if (item.type === 'space') return ' ';
        if (item.type === 'newline') return '\n';
        if (item.type === 'char') return item.romanization || '?';
        if (item.type === 'text') return item.text;
        return '';
      }).join('');
      navigator.clipboard.writeText(text);
      Toast.success('Copied romanized text');
    };

    // Copy as text
    document.getElementById('te-copy-text').onclick = () => {
      const el = document.getElementById('te-content');
      navigator.clipboard.writeText(el.innerText);
      Toast.success('Copied');
    };

    // Spell check toggle
    document.getElementById('te-spellcheck').onchange = async (e) => {
      this.spellCheckEnabled = e.target.checked;
      if (this.spellCheckEnabled) {
        await this.runSpellCheck();
      } else {
        this.content.forEach(item => delete item.misspelled);
        this.renderContent();
      }
    };

    // IPC events
    window.api.on('menu:undo', () => {
      if (this.undoStack.length > 0) {
        this.redoStack.push(JSON.parse(JSON.stringify(this.content)));
        this.content = this.undoStack.pop();
        this.renderContent();
      }
    });
    window.api.on('menu:redo', () => {
      if (this.redoStack.length > 0) {
        this.undoStack.push(JSON.parse(JSON.stringify(this.content)));
        this.content = this.redoStack.pop();
        this.renderContent();
      }
    });
  },

  async runSpellCheck() {
    if (!this.spellCheckEnabled || !this.activeLangId) return;

    // Build romanized text and find word boundaries
    let text = '';
    for (const item of this.content) {
      if (item.type === 'space') text += ' ';
      else if (item.type === 'newline') text += ' ';
      else if (item.type === 'char') text += item.romanization || '';
      else if (item.type === 'text') text += item.text;
    }

    const results = await window.api.spellcheck.check(this.activeLangId, text);
    // Mark misspelled items (simplified: mark all chars in a misspelled word)
    // For now just re-render with misspelled highlights
    this.renderContent();
  }
};
