// Keyboard mapper view
const KeyboardMapperView = {
  layout: null,
  mappings: [],
  characters: [],
  selectedKey: null,
  modifiers: { shift: false, ctrl: false, alt: false },

  // Standard QWERTY layout key codes
  keyRows: [
    ['Backquote','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal'],
    ['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP','BracketLeft','BracketRight','Backslash'],
    ['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','Semicolon','Quote'],
    ['KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM','Comma','Period','Slash']
  ],
  keyLabels: {
    Backquote: '`', Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4', Digit5: '5',
    Digit6: '6', Digit7: '7', Digit8: '8', Digit9: '9', Digit0: '0', Minus: '-', Equal: '=',
    KeyQ: 'Q', KeyW: 'W', KeyE: 'E', KeyR: 'R', KeyT: 'T', KeyY: 'Y', KeyU: 'U',
    KeyI: 'I', KeyO: 'O', KeyP: 'P', BracketLeft: '[', BracketRight: ']', Backslash: '\\',
    KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyF: 'F', KeyG: 'G', KeyH: 'H', KeyJ: 'J',
    KeyK: 'K', KeyL: 'L', Semicolon: ';', Quote: "'",
    KeyZ: 'Z', KeyX: 'X', KeyC: 'C', KeyV: 'V', KeyB: 'B', KeyN: 'N', KeyM: 'M',
    Comma: ',', Period: '.', Slash: '/'
  },

  async render(container) {
    const langId = Sidebar.getCurrentLangId();
    if (!langId) { container.innerHTML = '<p class="text-muted">Select a language first.</p>'; return; }

    const lang = await window.api.languages.get(langId);
    this.layout = await window.api.keyboard.getLayout(langId);
    this.mappings = await window.api.keyboard.getMappings(this.layout.id);
    this.characters = await window.api.characters.list(langId);

    // Build mapping lookup
    const mappingMap = {};
    for (const m of this.mappings) {
      const key = `${m.key_code}_${m.shift}_${m.ctrl}_${m.alt}`;
      mappingMap[key] = m;
    }

    container.innerHTML = `
      <div class="flex-between mb-16">
        <div>
          <h1>Keyboard Mapper</h1>
          <p class="text-muted">${lang.name} — Map physical keys to characters</p>
        </div>
        <button class="btn btn-sm" id="kbd-help" title="Help">?</button>
      </div>

      <div class="card mb-16">
        <h4>Modifier Layers</h4>
        <div class="flex-row mt-8">
          <button class="btn btn-sm ${!this.modifiers.shift && !this.modifiers.ctrl && !this.modifiers.alt ? 'btn-primary' : ''}"
            id="mod-none">Normal</button>
          <button class="btn btn-sm ${this.modifiers.shift ? 'btn-primary' : ''}" id="mod-shift">Shift</button>
          <button class="btn btn-sm ${this.modifiers.ctrl ? 'btn-primary' : ''}" id="mod-ctrl">Ctrl</button>
          <button class="btn btn-sm ${this.modifiers.alt ? 'btn-primary' : ''}" id="mod-alt">Alt</button>
        </div>
      </div>

      <div class="card mb-16" style="overflow-x: auto;">
        <div id="virtual-keyboard" style="min-width: 700px;">
          ${this.keyRows.map((row, rowIdx) => `
            <div class="flex-row mb-8" style="justify-content: center;">
              ${rowIdx === 3 ? '<div style="width: 40px;"></div>' : ''}
              ${row.map(code => {
                const mk = `${code}_${this.modifiers.shift ? 1 : 0}_${this.modifiers.ctrl ? 1 : 0}_${this.modifiers.alt ? 1 : 0}`;
                const mapping = mappingMap[mk];
                const isSelected = this.selectedKey === code;
                return `<div class="glyph-cell ${isSelected ? 'text-accent' : ''}" data-key="${code}"
                  style="width: 52px; height: 52px; flex-shrink: 0; border-color: ${mapping ? 'var(--accent)' : 'var(--border)'}; position: relative;">
                  <div style="text-align: center;">
                    ${mapping ? `<div style="font-size: 14px; font-weight: bold;">${mapping.char_name}</div>
                      <div style="font-size: 9px; color: var(--text-muted);">${mapping.romanization}</div>`
                    : `<div style="font-size: 11px; color: var(--text-muted);">${this.keyLabels[code] || code}</div>`}
                  </div>
                </div>`;
              }).join('')}
            </div>
          `).join('')}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h4>Assign Character</h4>
          <p class="text-sm text-muted mb-8">Click a key above, then select a character below to assign it.</p>
          <p id="kbd-selected-key" class="mb-8">Selected key: <strong>${this.selectedKey ? (this.keyLabels[this.selectedKey] || this.selectedKey) : 'None'}</strong></p>

          <div style="max-height: 300px; overflow-y: auto;">
            ${this.characters.length > 0 ? `
              <table class="data-table">
                <thead><tr><th>Name</th><th>Roman</th><th>IPA</th><th></th></tr></thead>
                <tbody>
                  ${this.characters.map(c => `
                    <tr>
                      <td>${c.name}</td>
                      <td class="text-mono">${c.romanization}</td>
                      <td class="ipa-display">${c.ipa || ''}</td>
                      <td><button class="btn btn-sm assign-char" data-char-id="${c.id}" ${!this.selectedKey ? 'disabled' : ''}>Assign</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : '<p class="text-muted">No characters defined. Add characters in Alphabet first.</p>'}
          </div>
        </div>

        <div class="card">
          <h4>Current Mappings</h4>
          <div style="max-height: 400px; overflow-y: auto;">
            ${this.mappings.length > 0 ? `
              <table class="data-table">
                <thead><tr><th>Key</th><th>Mods</th><th>Character</th><th></th></tr></thead>
                <tbody>
                  ${this.mappings.map(m => {
                    const mods = [];
                    if (m.shift) mods.push('Shift');
                    if (m.ctrl) mods.push('Ctrl');
                    if (m.alt) mods.push('Alt');
                    return `<tr>
                      <td>${this.keyLabels[m.key_code] || m.key_code}</td>
                      <td>${mods.join('+') || '—'}</td>
                      <td>${m.char_name} (${m.romanization})</td>
                      <td><button class="btn btn-sm btn-danger remove-mapping" data-key="${m.key_code}"
                        data-shift="${m.shift}" data-ctrl="${m.ctrl}" data-alt="${m.alt}">Remove</button></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            ` : '<p class="text-muted">No mappings yet.</p>'}
          </div>
        </div>
      </div>
    `;

    this.bindEvents(container, langId);
  },

  bindEvents(container, langId) {
    // Help
    document.getElementById('kbd-help').onclick = () => HelpSystem.show('keyboard');

    // Key selection
    document.querySelectorAll('.glyph-cell[data-key]').forEach(cell => {
      cell.onclick = () => {
        this.selectedKey = cell.dataset.key;
        this.render(container);
      };
      cell.oncontextmenu = (e) => {
        e.preventDefault();
        const keyCode = cell.dataset.key;
        ContextMenu.show(e.clientX, e.clientY, [
          { label: 'Remove mapping', action: 'remove', danger: true, onClick: async () => {
            await window.api.keyboard.removeMapping(this.layout.id, keyCode, this.modifiers);
            this.render(container);
          }}
        ]);
      };
    });

    // Modifier buttons
    document.getElementById('mod-none').onclick = () => {
      this.modifiers = { shift: false, ctrl: false, alt: false };
      this.render(container);
    };
    document.getElementById('mod-shift').onclick = () => {
      this.modifiers.shift = !this.modifiers.shift;
      this.render(container);
    };
    document.getElementById('mod-ctrl').onclick = () => {
      this.modifiers.ctrl = !this.modifiers.ctrl;
      this.render(container);
    };
    document.getElementById('mod-alt').onclick = () => {
      this.modifiers.alt = !this.modifiers.alt;
      this.render(container);
    };

    // Assign character
    document.querySelectorAll('.assign-char').forEach(btn => {
      btn.onclick = async () => {
        if (!this.selectedKey) return;
        await window.api.keyboard.setMapping({
          layout_id: this.layout.id,
          character_id: parseInt(btn.dataset.charId),
          key_code: this.selectedKey,
          shift: this.modifiers.shift ? 1 : 0,
          ctrl: this.modifiers.ctrl ? 1 : 0,
          alt: this.modifiers.alt ? 1 : 0
        });
        Toast.success('Key mapped');
        this.render(container);
      };
    });

    // Remove mapping
    document.querySelectorAll('.remove-mapping').forEach(btn => {
      btn.onclick = async () => {
        await window.api.keyboard.removeMapping(this.layout.id, btn.dataset.key, {
          shift: parseInt(btn.dataset.shift),
          ctrl: parseInt(btn.dataset.ctrl),
          alt: parseInt(btn.dataset.alt)
        });
        this.render(container);
      };
    });
  }
};
