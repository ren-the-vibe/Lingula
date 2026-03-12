// Alphabet / character system view
const AlphabetView = {
  async render(container) {
    const langId = Sidebar.getCurrentLangId();
    if (!langId) { container.innerHTML = '<p class="text-muted">Select a language first.</p>'; return; }

    const lang = await window.api.languages.get(langId);
    const groups = await window.api.charGroups.list(langId);
    const chars = await window.api.characters.list(langId);

    // Group characters
    const grouped = {};
    const ungrouped = [];
    for (const c of chars) {
      if (c.group_id) {
        if (!grouped[c.group_id]) grouped[c.group_id] = [];
        grouped[c.group_id].push(c);
      } else {
        ungrouped.push(c);
      }
    }

    // Determine available char types based on writing system
    const charTypes = this.getCharTypesForSystem(lang.writing_system_type);
    const groupTypes = this.getGroupTypesForSystem(lang.writing_system_type);

    container.innerHTML = `
      <div class="flex-between mb-16">
        <div>
          <h1>Alphabet</h1>
          <p class="text-muted">
            ${lang.name} &mdash;
            <span class="ws-badge ws-${lang.writing_system_type}">${lang.writing_system_type}</span>
            &mdash; ${chars.length} characters
          </p>
        </div>
        <div class="flex-row">
          <button class="btn btn-sm" id="alpha-help" title="Help">?</button>
          <button class="btn" id="alpha-add-group">+ Group</button>
          <button class="btn btn-primary" id="alpha-add-char">+ Character</button>
        </div>
      </div>

      ${groups.map(g => `
        <div class="card" data-group-id="${g.id}">
          <div class="card-header">
            <div class="flex-row">
              <h3>${g.name}</h3>
              <span class="badge">${g.group_type}</span>
              <span class="text-sm text-muted">(${(grouped[g.id] || []).length})</span>
            </div>
            <div class="flex-row">
              <button class="btn btn-sm group-add-char" data-group-id="${g.id}">+ Add</button>
              <button class="btn btn-sm group-edit" data-group-id="${g.id}">Edit</button>
              <button class="btn btn-sm btn-danger group-delete" data-group-id="${g.id}">Del</button>
            </div>
          </div>
          ${(grouped[g.id] || []).length > 0 ? `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Romanization</th>
                  <th>IPA</th>
                  <th>Type</th>
                  ${lang.writing_system_type === 'abjad' || lang.writing_system_type === 'abugida' ? '<th>Position</th>' : ''}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${(grouped[g.id] || []).map(c => this.renderCharRow(c, lang)).join('')}
              </tbody>
            </table>
          ` : '<p class="text-muted text-sm">No characters in this group yet.</p>'}
        </div>
      `).join('')}

      ${ungrouped.length > 0 ? `
        <div class="card">
          <div class="card-header">
            <h3>Ungrouped (${ungrouped.length})</h3>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Romanization</th>
                <th>IPA</th>
                <th>Type</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${ungrouped.map(c => this.renderCharRow(c, lang)).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      ${chars.length === 0 && groups.length === 0 ? `
        <div class="empty-state">
          <h3>No characters defined</h3>
          <p>Start by creating character groups (e.g., Consonants, Vowels), then add characters.</p>
        </div>
      ` : ''}
    `;

    this.bindEvents(container, langId, lang, groups, charTypes, groupTypes);
  },

  renderCharRow(c, lang) {
    const showPosition = lang.writing_system_type === 'abjad' || lang.writing_system_type === 'abugida';
    return `<tr data-char-id="${c.id}">
      <td><strong>${c.name}</strong></td>
      <td class="text-mono">${c.romanization}</td>
      <td class="ipa-display">${c.ipa || '—'}</td>
      <td><span class="badge">${c.char_type}</span></td>
      ${showPosition ? `<td>${c.diacritic_position || '—'}</td>` : ''}
      <td>
        <div class="flex-row">
          <button class="btn btn-sm char-edit" data-id="${c.id}">Edit</button>
          <button class="btn btn-sm btn-danger char-delete" data-id="${c.id}">Del</button>
        </div>
      </td>
    </tr>`;
  },

  getCharTypesForSystem(ws) {
    const base = ['letter', 'punctuation'];
    switch (ws) {
      case 'abjad': return ['letter', 'vowel_mark', 'diacritic', 'punctuation'];
      case 'abugida': return ['letter', 'vowel_mark', 'diacritic', 'tone_mark', 'punctuation'];
      case 'syllabary': return ['letter', 'punctuation'];
      case 'logographic': return ['logograph', 'radical', 'punctuation'];
      case 'mixed': return ['letter', 'vowel_mark', 'diacritic', 'tone_mark', 'radical', 'logograph', 'punctuation'];
      default: return base;
    }
  },

  getGroupTypesForSystem(ws) {
    const base = ['consonant', 'vowel', 'punctuation', 'normal'];
    switch (ws) {
      case 'abjad': return ['consonant', 'vowel', 'diacritic', 'punctuation', 'normal'];
      case 'abugida': return ['consonant', 'vowel', 'diacritic', 'tone', 'punctuation', 'normal'];
      case 'syllabary': return ['syllable', 'punctuation', 'normal'];
      case 'logographic': return ['radical', 'logograph', 'punctuation', 'normal'];
      case 'mixed': return ['consonant', 'vowel', 'diacritic', 'tone', 'radical', 'syllable', 'logograph', 'punctuation', 'normal'];
      default: return base;
    }
  },

  bindEvents(container, langId, lang, groups, charTypes, groupTypes) {
    // Help
    document.getElementById('alpha-help').onclick = () => HelpSystem.show('alphabet');

    // Add group
    document.getElementById('alpha-add-group').onclick = () => {
      this.showGroupModal(langId, null, groupTypes, container, lang);
    };

    // Add character (ungrouped)
    document.getElementById('alpha-add-char').onclick = () => {
      this.showCharModal(langId, null, null, groups, charTypes, lang, container);
    };

    // Group actions
    document.querySelectorAll('.group-add-char').forEach(btn => {
      btn.onclick = () => {
        const groupId = parseInt(btn.dataset.groupId);
        this.showCharModal(langId, null, groupId, groups, charTypes, lang, container);
      };
    });

    document.querySelectorAll('.group-edit').forEach(btn => {
      btn.onclick = () => {
        const groupId = parseInt(btn.dataset.groupId);
        const group = groups.find(g => g.id === groupId);
        this.showGroupModal(langId, group, groupTypes, container, lang);
      };
    });

    document.querySelectorAll('.group-delete').forEach(btn => {
      btn.onclick = async () => {
        const confirmed = await Modal.confirm('Delete Group', 'Delete this group? Characters will become ungrouped.');
        if (!confirmed) return;
        await window.api.charGroups.delete(parseInt(btn.dataset.groupId));
        this.render(container);
      };
    });

    // Character actions
    document.querySelectorAll('.char-edit').forEach(btn => {
      btn.onclick = async () => {
        const char = await window.api.characters.get(parseInt(btn.dataset.id));
        this.showCharModal(langId, char, char.group_id, groups, charTypes, lang, container);
      };
    });

    document.querySelectorAll('.char-delete').forEach(btn => {
      btn.onclick = async () => {
        const confirmed = await Modal.confirm('Delete Character', 'Delete this character?');
        if (!confirmed) return;
        await window.api.characters.delete(parseInt(btn.dataset.id));
        this.render(container);
      };
    });

    // Row context menus
    document.querySelectorAll('[data-char-id]').forEach(row => {
      row.oncontextmenu = (e) => {
        e.preventDefault();
        const charId = parseInt(row.dataset.charId);
        ContextMenu.show(e.clientX, e.clientY, [
          { label: 'Edit', action: 'edit', onClick: async () => {
            const char = await window.api.characters.get(charId);
            this.showCharModal(langId, char, char.group_id, groups, charTypes, lang, container);
          }},
          { separator: true },
          { label: 'Delete', action: 'delete', danger: true, onClick: async () => {
            await window.api.characters.delete(charId);
            this.render(container);
          }}
        ]);
      };
    });
  },

  showGroupModal(langId, existing, groupTypes, container, lang) {
    const isEdit = !!existing;
    Modal.show(isEdit ? 'Edit Group' : 'New Group', `
      <div class="form-group">
        <label>Group Name</label>
        <input type="text" id="group-name" value="${existing ? existing.name : ''}">
      </div>
      <div class="form-group">
        <label>Type</label>
        <select id="group-type">
          ${groupTypes.map(t => `<option value="${t}" ${existing && existing.group_type === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
      </div>
    `, {
      buttons: [
        { label: 'Cancel', action: 'cancel', onClick: () => Modal.hide() },
        { label: isEdit ? 'Save' : 'Create', action: 'save', class: 'btn-primary', onClick: async () => {
          const name = document.getElementById('group-name').value;
          const groupType = document.getElementById('group-type').value;
          if (!name) { Toast.error('Name is required'); return; }
          if (isEdit) {
            await window.api.charGroups.update(existing.id, { name, group_type: groupType });
          } else {
            await window.api.charGroups.create({ language_id: langId, name, group_type: groupType });
          }
          Modal.hide();
          this.render(container);
        }}
      ]
    });
  },

  showCharModal(langId, existing, groupId, groups, charTypes, lang, container) {
    const isEdit = !!existing;
    const showDiacriticPos = lang.writing_system_type === 'abjad' || lang.writing_system_type === 'abugida' || lang.writing_system_type === 'mixed';

    Modal.show(isEdit ? 'Edit Character' : 'New Character', `
      <div class="grid-2">
        <div class="form-group">
          <label>Name</label>
          <input type="text" id="char-name" value="${existing ? existing.name : ''}" placeholder="e.g., Alpha">
        </div>
        <div class="form-group">
          <label>Romanization</label>
          <input type="text" id="char-roman" value="${existing ? existing.romanization : ''}" placeholder="e.g., a">
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label>IPA</label>
          <input type="text" id="char-ipa" value="${existing ? existing.ipa : ''}" placeholder="e.g., a">
        </div>
        <div class="form-group">
          <label>Type</label>
          <select id="char-type">
            ${charTypes.map(t => `<option value="${t}" ${existing && existing.char_type === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label>Group</label>
          <select id="char-group">
            <option value="">None</option>
            ${groups.map(g => `<option value="${g.id}" ${groupId === g.id ? 'selected' : ''}>${g.name}</option>`).join('')}
          </select>
        </div>
        ${showDiacriticPos ? `
          <div class="form-group" id="char-diac-pos-group">
            <label>Diacritic Position</label>
            <select id="char-diac-pos">
              <option value="">N/A</option>
              <option value="above" ${existing?.diacritic_position === 'above' ? 'selected' : ''}>Above</option>
              <option value="below" ${existing?.diacritic_position === 'below' ? 'selected' : ''}>Below</option>
              <option value="before" ${existing?.diacritic_position === 'before' ? 'selected' : ''}>Before</option>
              <option value="after" ${existing?.diacritic_position === 'after' ? 'selected' : ''}>After</option>
              <option value="overlay" ${existing?.diacritic_position === 'overlay' ? 'selected' : ''}>Overlay</option>
            </select>
          </div>
        ` : '<div></div>'}
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label>Is Uppercase?</label>
          <select id="char-uppercase">
            <option value="0" ${existing && !existing.is_uppercase ? 'selected' : ''}>No</option>
            <option value="1" ${existing?.is_uppercase ? 'selected' : ''}>Yes</option>
          </select>
        </div>
        <div class="form-group">
          <label>Sort Order</label>
          <input type="number" id="char-sort" value="${existing ? existing.sort_order : 0}">
        </div>
      </div>
    `, {
      buttons: [
        { label: 'Cancel', action: 'cancel', onClick: () => Modal.hide() },
        { label: isEdit ? 'Save' : 'Create', action: 'save', class: 'btn-primary', onClick: async () => {
          const data = {
            language_id: langId,
            name: document.getElementById('char-name').value,
            romanization: document.getElementById('char-roman').value,
            ipa: document.getElementById('char-ipa').value,
            char_type: document.getElementById('char-type').value,
            group_id: document.getElementById('char-group').value ? parseInt(document.getElementById('char-group').value) : null,
            diacritic_position: document.getElementById('char-diac-pos')?.value || null,
            is_uppercase: parseInt(document.getElementById('char-uppercase').value),
            sort_order: parseInt(document.getElementById('char-sort').value) || 0
          };
          if (!data.name) { Toast.error('Name is required'); return; }
          if (isEdit) {
            await window.api.characters.update(existing.id, data);
          } else {
            await window.api.characters.create(data);
          }
          Modal.hide();
          this.render(container);
        }}
      ]
    });
  }
};
