// Grammar system view
const GrammarView = {
  activeTab: 'pos',

  async render(container) {
    const langId = Sidebar.getCurrentLangId();
    if (!langId) { container.innerHTML = '<p class="text-muted">Select a language first.</p>'; return; }

    const lang = await window.api.languages.get(langId);
    const pos = await window.api.partsOfSpeech.list(langId);
    const rules = await window.api.grammar.listRules(langId);
    const tables = await window.api.grammar.listTables(langId);

    // Group rules by category
    const rulesByCategory = {};
    for (const r of rules) {
      if (!rulesByCategory[r.category]) rulesByCategory[r.category] = [];
      rulesByCategory[r.category].push(r);
    }

    container.innerHTML = `
      <div class="flex-between">
        <h1>Grammar</h1>
        <button class="btn btn-sm" id="grammar-help" title="Help">?</button>
      </div>
      <p class="text-muted mb-16">${lang.name} — Word order: ${lang.word_order}</p>

      <div class="tabs">
        <button class="tab ${this.activeTab === 'pos' ? 'active' : ''}" data-tab="pos">Parts of Speech</button>
        <button class="tab ${this.activeTab === 'rules' ? 'active' : ''}" data-tab="rules">Grammar Rules</button>
        <button class="tab ${this.activeTab === 'tables' ? 'active' : ''}" data-tab="tables">Inflection Tables</button>
      </div>

      <!-- Parts of Speech -->
      <div id="grammar-tab-pos" class="${this.activeTab !== 'pos' ? 'hidden' : ''}">
        <div class="flex-between mb-8">
          <h3>Parts of Speech (${pos.length})</h3>
          <button class="btn btn-primary" id="pos-add">+ Add</button>
        </div>
        ${pos.length > 0 ? `
          <table class="data-table">
            <thead><tr><th>Name</th><th>Abbreviation</th><th>Actions</th></tr></thead>
            <tbody>
              ${pos.map(p => `
                <tr>
                  <td><strong>${p.name}</strong></td>
                  <td class="text-mono">${p.abbreviation || '—'}</td>
                  <td class="flex-row">
                    <button class="btn btn-sm pos-edit" data-id="${p.id}">Edit</button>
                    <button class="btn btn-sm btn-danger pos-delete" data-id="${p.id}">Delete</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : '<p class="text-muted">No parts of speech defined.</p>'}
      </div>

      <!-- Grammar Rules -->
      <div id="grammar-tab-rules" class="${this.activeTab !== 'rules' ? 'hidden' : ''}">
        <div class="flex-between mb-8">
          <h3>Grammar Rules (${rules.length})</h3>
          <button class="btn btn-primary" id="rule-add">+ Add Rule</button>
        </div>
        ${Object.entries(rulesByCategory).map(([cat, catRules]) => `
          <div class="card">
            <h4 style="text-transform: capitalize;">${cat} (${catRules.length})</h4>
            ${catRules.map(r => `
              <div class="flex-between mt-8" style="padding: 8px; border: 1px solid var(--border); border-radius: var(--radius);">
                <div>
                  <strong>${r.name}</strong>
                  <p class="text-sm text-muted">${r.description || ''}</p>
                </div>
                <div class="flex-row">
                  <button class="btn btn-sm rule-edit" data-id="${r.id}">Edit</button>
                  <button class="btn btn-sm btn-danger rule-delete" data-id="${r.id}">Delete</button>
                </div>
              </div>
            `).join('')}
          </div>
        `).join('')}
        ${rules.length === 0 ? '<p class="text-muted">No grammar rules defined.</p>' : ''}
      </div>

      <!-- Inflection Tables -->
      <div id="grammar-tab-tables" class="${this.activeTab !== 'tables' ? 'hidden' : ''}">
        <div class="flex-between mb-8">
          <h3>Inflection Tables (${tables.length})</h3>
          <button class="btn btn-primary" id="table-add">+ Add Table</button>
        </div>
        ${tables.map(t => this.renderInflectionTable(t, pos)).join('')}
        ${tables.length === 0 ? '<p class="text-muted">No inflection tables defined.</p>' : ''}
      </div>
    `;

    this.bindEvents(container, langId, pos);
  },

  renderInflectionTable(table, pos) {
    let rows = [], cols = [], cells = {};
    try { rows = JSON.parse(table.rows_json); } catch (e) {}
    try { cols = JSON.parse(table.cols_json); } catch (e) {}
    try { cells = JSON.parse(table.cells_json); } catch (e) {}
    const posName = pos.find(p => p.id === table.part_of_speech_id)?.name || '';

    return `
      <div class="card" data-table-id="${table.id}">
        <div class="flex-between mb-8">
          <div>
            <h4>${table.name} ${posName ? `<span class="badge">${posName}</span>` : ''}</h4>
            ${table.pattern ? `<p class="text-sm text-mono">${table.pattern}</p>` : ''}
          </div>
          <div class="flex-row">
            <button class="btn btn-sm table-edit" data-id="${table.id}">Edit</button>
            <button class="btn btn-sm btn-danger table-delete" data-id="${table.id}">Delete</button>
          </div>
        </div>
        ${rows.length > 0 && cols.length > 0 ? `
          <table class="data-table">
            <thead><tr><th></th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td style="font-weight: 600;">${r}</td>
                  ${cols.map(c => `<td class="text-mono">${cells[`${r}_${c}`] || '—'}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : '<p class="text-muted text-sm">Add rows and columns to this table.</p>'}
      </div>
    `;
  },

  bindEvents(container, langId, pos) {
    // Help
    document.getElementById('grammar-help').onclick = () => HelpSystem.show('grammar');

    // Tab switching
    document.querySelectorAll('.tab[data-tab]').forEach(tab => {
      tab.onclick = () => {
        this.activeTab = tab.dataset.tab;
        document.querySelectorAll('.tab[data-tab]').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('grammar-tab-pos').classList.add('hidden');
        document.getElementById('grammar-tab-rules').classList.add('hidden');
        document.getElementById('grammar-tab-tables').classList.add('hidden');
        document.getElementById(`grammar-tab-${tab.dataset.tab}`).classList.remove('hidden');
      };
    });

    // POS CRUD
    document.getElementById('pos-add').onclick = () => this.showPOSModal(langId, null, container);
    document.querySelectorAll('.pos-edit').forEach(btn => {
      btn.onclick = async () => {
        const allPos = await window.api.partsOfSpeech.list(langId);
        const p = allPos.find(x => x.id === parseInt(btn.dataset.id));
        this.showPOSModal(langId, p, container);
      };
    });
    document.querySelectorAll('.pos-delete').forEach(btn => {
      btn.onclick = async () => {
        await window.api.partsOfSpeech.delete(parseInt(btn.dataset.id));
        this.render(container);
      };
    });

    // Rules CRUD
    document.getElementById('rule-add').onclick = () => this.showRuleModal(langId, null, container);
    document.querySelectorAll('.rule-edit').forEach(btn => {
      btn.onclick = async () => {
        const allRules = await window.api.grammar.listRules(langId);
        const r = allRules.find(x => x.id === parseInt(btn.dataset.id));
        this.showRuleModal(langId, r, container);
      };
    });
    document.querySelectorAll('.rule-delete').forEach(btn => {
      btn.onclick = async () => {
        await window.api.grammar.deleteRule(parseInt(btn.dataset.id));
        this.render(container);
      };
    });

    // Tables CRUD
    document.getElementById('table-add').onclick = () => this.showTableModal(langId, null, pos, container);
    document.querySelectorAll('.table-edit').forEach(btn => {
      btn.onclick = async () => {
        const allTables = await window.api.grammar.listTables(langId);
        const t = allTables.find(x => x.id === parseInt(btn.dataset.id));
        this.showTableModal(langId, t, pos, container);
      };
    });
    document.querySelectorAll('.table-delete').forEach(btn => {
      btn.onclick = async () => {
        await window.api.grammar.deleteTable(parseInt(btn.dataset.id));
        this.render(container);
      };
    });
  },

  showPOSModal(langId, existing, container) {
    const isEdit = !!existing;
    Modal.show(isEdit ? 'Edit Part of Speech' : 'New Part of Speech', `
      <div class="form-group"><label>Name</label><input type="text" id="pos-name" value="${existing?.name || ''}"></div>
      <div class="form-group"><label>Abbreviation</label><input type="text" id="pos-abbr" value="${existing?.abbreviation || ''}"></div>
    `, {
      buttons: [
        { label: 'Cancel', action: 'cancel', onClick: () => Modal.hide() },
        { label: isEdit ? 'Save' : 'Create', action: 'save', class: 'btn-primary', onClick: async () => {
          const data = { language_id: langId, name: document.getElementById('pos-name').value, abbreviation: document.getElementById('pos-abbr').value };
          if (!data.name) { Toast.error('Name required'); return; }
          if (isEdit) await window.api.partsOfSpeech.update(existing.id, data);
          else await window.api.partsOfSpeech.create(data);
          Modal.hide();
          this.render(container);
        }}
      ]
    });
  },

  showRuleModal(langId, existing, container) {
    const isEdit = !!existing;
    let ruleData = {};
    try { ruleData = JSON.parse(existing?.rule_data || '{}'); } catch (e) {}

    Modal.show(isEdit ? 'Edit Grammar Rule' : 'New Grammar Rule', `
      <div class="grid-2">
        <div class="form-group"><label>Name</label><input type="text" id="rule-name" value="${existing?.name || ''}"></div>
        <div class="form-group"><label>Category</label>
          <select id="rule-category">
            ${['morphology', 'syntax', 'phonology', 'semantics', 'pragmatics'].map(c =>
              `<option value="${c}" ${existing?.category === c ? 'selected' : ''}>${c}</option>`
            ).join('')}
          </select>
        </div>
      </div>
      <div class="form-group"><label>Description</label><textarea id="rule-desc">${existing?.description || ''}</textarea></div>
      <div class="form-group"><label>Rule Data (JSON)</label><textarea id="rule-data" class="text-mono" style="font-size: 12px;">${JSON.stringify(ruleData, null, 2)}</textarea></div>
    `, {
      buttons: [
        { label: 'Cancel', action: 'cancel', onClick: () => Modal.hide() },
        { label: isEdit ? 'Save' : 'Create', action: 'save', class: 'btn-primary', onClick: async () => {
          const data = {
            language_id: langId,
            name: document.getElementById('rule-name').value,
            category: document.getElementById('rule-category').value,
            description: document.getElementById('rule-desc').value,
            rule_data: document.getElementById('rule-data').value
          };
          if (!data.name) { Toast.error('Name required'); return; }
          if (isEdit) await window.api.grammar.updateRule(existing.id, data);
          else await window.api.grammar.createRule(data);
          Modal.hide();
          this.render(container);
        }}
      ]
    });
  },

  showTableModal(langId, existing, pos, container) {
    const isEdit = !!existing;
    let rows = [], cols = [], cells = {};
    if (existing) {
      try { rows = JSON.parse(existing.rows_json); } catch (e) {}
      try { cols = JSON.parse(existing.cols_json); } catch (e) {}
      try { cells = JSON.parse(existing.cells_json); } catch (e) {}
    }

    Modal.show(isEdit ? 'Edit Inflection Table' : 'New Inflection Table', `
      <div class="grid-2">
        <div class="form-group"><label>Table Name</label><input type="text" id="tbl-name" value="${existing?.name || ''}"></div>
        <div class="form-group"><label>Part of Speech</label>
          <select id="tbl-pos">
            <option value="">None</option>
            ${pos.map(p => `<option value="${p.id}" ${existing?.part_of_speech_id === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group"><label>Pattern Template</label><input type="text" id="tbl-pattern" value="${existing?.pattern || ''}" placeholder="e.g., {root}+{suffix}"></div>
      <div class="grid-2">
        <div class="form-group"><label>Row Labels (comma-separated)</label>
          <input type="text" id="tbl-rows" value="${rows.join(', ')}" placeholder="e.g., 1st Person, 2nd Person, 3rd Person">
        </div>
        <div class="form-group"><label>Column Labels (comma-separated)</label>
          <input type="text" id="tbl-cols" value="${cols.join(', ')}" placeholder="e.g., Singular, Plural">
        </div>
      </div>
      <div id="tbl-cells-container" class="mt-8"></div>
    `, {
      buttons: [
        { label: 'Cancel', action: 'cancel', onClick: () => Modal.hide() },
        { label: isEdit ? 'Save' : 'Create', action: 'save', class: 'btn-primary', onClick: async () => {
          const newRows = document.getElementById('tbl-rows').value.split(',').map(s => s.trim()).filter(Boolean);
          const newCols = document.getElementById('tbl-cols').value.split(',').map(s => s.trim()).filter(Boolean);
          const newCells = {};
          for (const r of newRows) {
            for (const c of newCols) {
              const input = document.getElementById(`tbl-cell-${r}-${c}`);
              if (input && input.value) newCells[`${r}_${c}`] = input.value;
            }
          }
          const data = {
            language_id: langId,
            name: document.getElementById('tbl-name').value,
            part_of_speech_id: document.getElementById('tbl-pos').value ? parseInt(document.getElementById('tbl-pos').value) : null,
            pattern: document.getElementById('tbl-pattern').value,
            rows_json: JSON.stringify(newRows),
            cols_json: JSON.stringify(newCols),
            cells_json: JSON.stringify(newCells)
          };
          if (!data.name) { Toast.error('Name required'); return; }
          if (isEdit) await window.api.grammar.updateTable(existing.id, data);
          else await window.api.grammar.createTable(data);
          Modal.hide();
          this.render(container);
        }}
      ],
      onShow: () => {
        // Generate cell inputs when rows/cols change
        const updateCells = () => {
          const r = document.getElementById('tbl-rows').value.split(',').map(s => s.trim()).filter(Boolean);
          const c = document.getElementById('tbl-cols').value.split(',').map(s => s.trim()).filter(Boolean);
          const cont = document.getElementById('tbl-cells-container');
          if (r.length === 0 || c.length === 0) { cont.innerHTML = ''; return; }
          let html = '<table class="data-table"><thead><tr><th></th>';
          for (const col of c) html += `<th>${col}</th>`;
          html += '</tr></thead><tbody>';
          for (const row of r) {
            html += `<tr><td style="font-weight:600;">${row}</td>`;
            for (const col of c) {
              const val = cells[`${row}_${col}`] || '';
              html += `<td><input type="text" id="tbl-cell-${row}-${col}" value="${val}" style="padding:4px;width:100%;"></td>`;
            }
            html += '</tr>';
          }
          html += '</tbody></table>';
          cont.innerHTML = html;
        };
        document.getElementById('tbl-rows').oninput = updateCells;
        document.getElementById('tbl-cols').oninput = updateCells;
        updateCells();
      }
    });
  }
};
