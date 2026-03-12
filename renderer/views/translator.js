// Translator view — cross-language translation
const TranslatorView = {
  sourceLangId: null,
  targetLangId: null,
  results: [],
  activeTab: 'translate',

  async render(container) {
    const allLangs = await window.api.languages.list();
    const langId = Sidebar.getCurrentLangId();

    // Default source = English, target = current language
    const english = allLangs.find(l => l.name === 'English');
    if (!this.sourceLangId) this.sourceLangId = english?.id || allLangs[0]?.id;
    if (!this.targetLangId) this.targetLangId = langId || allLangs[1]?.id || allLangs[0]?.id;

    container.innerHTML = `
      <div class="flex-between">
        <h1>Translator</h1>
        <button class="btn btn-sm" id="trans-help" title="Help">?</button>
      </div>
      <p class="text-muted mb-16">Translate between any languages in your project</p>

      <div class="tabs">
        <button class="tab ${this.activeTab === 'translate' ? 'active' : ''}" data-tab="translate">Translate</button>
        <button class="tab ${this.activeTab === 'rules' ? 'active' : ''}" data-tab="rules">Translation Rules</button>
        <button class="tab ${this.activeTab === 'phrases' ? 'active' : ''}" data-tab="phrases">Phrase Book</button>
      </div>

      <div id="trans-tab-translate" class="${this.activeTab !== 'translate' ? 'hidden' : ''}">
        <div class="translator-container">
          <div class="translator-pane">
            <div class="translator-pane-header">
              <select id="trans-source-lang" style="flex: 1;">
                ${allLangs.map(l => `<option value="${l.id}" ${l.id === this.sourceLangId ? 'selected' : ''}>${l.name}</option>`).join('')}
              </select>
            </div>
            <div class="translator-pane-body">
              <textarea id="trans-input" placeholder="Enter text to translate...">${''}</textarea>
            </div>
          </div>

          <div class="translator-middle">
            <div>
              <button class="translator-arrow" id="trans-swap" title="Swap languages">&#8644;</button>
              <br>
              <button class="btn btn-primary btn-sm" id="trans-go" style="margin-top: 8px;">Translate</button>
            </div>
          </div>

          <div class="translator-pane">
            <div class="translator-pane-header">
              <select id="trans-target-lang" style="flex: 1;">
                ${allLangs.map(l => `<option value="${l.id}" ${l.id === this.targetLangId ? 'selected' : ''}>${l.name}</option>`).join('')}
              </select>
            </div>
            <div class="translator-pane-body" id="trans-output">
              ${this.results.length > 0 ? this.renderResults() : '<p class="text-muted">Translation will appear here.</p>'}
            </div>
          </div>
        </div>
      </div>

      <div id="trans-tab-rules" class="${this.activeTab !== 'rules' ? 'hidden' : ''}">
        ${await this.renderRulesTab(allLangs)}
      </div>

      <div id="trans-tab-phrases" class="${this.activeTab !== 'phrases' ? 'hidden' : ''}">
        ${await this.renderPhrasesTab(allLangs)}
      </div>
    `;

    this.bindEvents(container, allLangs);
  },

  renderResults() {
    if (this.results.length === 0) return '<p class="text-muted">No results.</p>';

    let html = '<div style="line-height: 2.5;">';
    for (const r of this.results) {
      html += `<span class="translation-token ${r.type}" title="${r.rule || r.type} (${(r.confidence * 100).toFixed(0)}%)">
        ${r.target}
        ${r.romanization ? `<span class="token-romanization">${r.romanization}</span>` : ''}
      </span> `;
    }
    html += '</div>';

    // Romanization line
    const romanized = this.results.map(r => r.romanization || r.target).join(' ');
    html += `<div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border);">
      <p class="text-sm text-muted">Romanization:</p>
      <p class="text-mono">${romanized}</p>
    </div>`;

    // Confidence
    const avgConf = this.results.reduce((a, b) => a + b.confidence, 0) / this.results.length;
    const unknownCount = this.results.filter(r => r.type === 'unknown').length;
    html += `<div class="flex-row mt-8 text-sm text-muted">
      <span>Avg confidence: ${(avgConf * 100).toFixed(0)}%</span>
      ${unknownCount > 0 ? `<span class="text-accent">${unknownCount} unknown word(s)</span>` : ''}
    </div>`;

    return html;
  },

  async renderRulesTab(allLangs) {
    if (!this.sourceLangId || !this.targetLangId) return '<p class="text-muted">Select source and target languages.</p>';

    const rules = await window.api.translator.listRules(this.sourceLangId, this.targetLangId);

    return `
      <div class="flex-between mb-8">
        <h3>Translation Rules
          <span class="text-sm text-muted">
            (${allLangs.find(l => l.id === this.sourceLangId)?.name} &rarr;
            ${allLangs.find(l => l.id === this.targetLangId)?.name})
          </span>
        </h3>
        <button class="btn btn-primary" id="rule-add-trans">+ Add Rule</button>
      </div>
      ${rules.length > 0 ? `
        <table class="data-table">
          <thead><tr>
            <th>Type</th><th>Source Pattern</th><th>Target Pattern</th><th>Priority</th><th>Bidirectional</th><th>Actions</th>
          </tr></thead>
          <tbody>
            ${rules.map(r => `
              <tr>
                <td><span class="badge">${r.rule_type}</span></td>
                <td class="text-mono">${r.source_pattern}</td>
                <td class="text-mono">${r.target_pattern}</td>
                <td>${r.priority}</td>
                <td>${r.bidirectional ? 'Yes' : 'No'}</td>
                <td class="flex-row">
                  <button class="btn btn-sm trans-rule-edit" data-id="${r.id}">Edit</button>
                  <button class="btn btn-sm btn-danger trans-rule-delete" data-id="${r.id}">Del</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<p class="text-muted">No translation rules defined for this language pair.</p>'}
    `;
  },

  async renderPhrasesTab(allLangs) {
    if (!this.sourceLangId || !this.targetLangId) return '';

    const phrases = await window.api.translator.listPhrases(this.sourceLangId, this.targetLangId);

    return `
      <div class="flex-between mb-8">
        <h3>Phrase Book
          <span class="text-sm text-muted">
            (${allLangs.find(l => l.id === this.sourceLangId)?.name} &rarr;
            ${allLangs.find(l => l.id === this.targetLangId)?.name})
          </span>
        </h3>
        <button class="btn btn-primary" id="phrase-add">+ Add Phrase</button>
      </div>
      ${phrases.length > 0 ? `
        <table class="data-table">
          <thead><tr><th>Source</th><th>Translation</th><th>Romanization</th><th>Actions</th></tr></thead>
          <tbody>
            ${phrases.map(p => `
              <tr>
                <td>${p.source_text}</td>
                <td>${p.target_text}</td>
                <td class="text-mono">${p.romanization || '—'}</td>
                <td class="flex-row">
                  <button class="btn btn-sm phrase-edit" data-id="${p.id}">Edit</button>
                  <button class="btn btn-sm btn-danger phrase-delete" data-id="${p.id}">Del</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<p class="text-muted">No phrases defined for this language pair.</p>'}
    `;
  },

  bindEvents(container, allLangs) {
    // Help
    document.getElementById('trans-help').onclick = () => HelpSystem.show('translator');

    // Tab switching
    document.querySelectorAll('.tab[data-tab]').forEach(tab => {
      tab.onclick = () => {
        this.activeTab = tab.dataset.tab;
        document.querySelectorAll('.tab[data-tab]').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        ['translate', 'rules', 'phrases'].forEach(t => {
          document.getElementById(`trans-tab-${t}`).classList.toggle('hidden', t !== this.activeTab);
        });
      };
    });

    // Language selectors
    document.getElementById('trans-source-lang').onchange = (e) => {
      this.sourceLangId = parseInt(e.target.value);
      this.render(container);
    };
    document.getElementById('trans-target-lang').onchange = (e) => {
      this.targetLangId = parseInt(e.target.value);
      this.render(container);
    };

    // Swap
    document.getElementById('trans-swap')?.addEventListener('click', () => {
      const tmp = this.sourceLangId;
      this.sourceLangId = this.targetLangId;
      this.targetLangId = tmp;
      this.render(container);
    });

    // Translate
    document.getElementById('trans-go')?.addEventListener('click', async () => {
      const text = document.getElementById('trans-input').value;
      if (!text.trim()) return;
      this.results = await window.api.translator.translate({
        sourceLangId: this.sourceLangId,
        targetLangId: this.targetLangId,
        text: text
      });
      document.getElementById('trans-output').innerHTML = this.renderResults();
    });

    // Translation rules CRUD
    document.getElementById('rule-add-trans')?.addEventListener('click', () => {
      this.showTransRuleModal(null, container, allLangs);
    });
    document.querySelectorAll('.trans-rule-edit').forEach(btn => {
      btn.onclick = async () => {
        const rules = await window.api.translator.listRules(this.sourceLangId, this.targetLangId);
        const rule = rules.find(r => r.id === parseInt(btn.dataset.id));
        this.showTransRuleModal(rule, container, allLangs);
      };
    });
    document.querySelectorAll('.trans-rule-delete').forEach(btn => {
      btn.onclick = async () => {
        await window.api.translator.deleteRule(parseInt(btn.dataset.id));
        this.render(container);
      };
    });

    // Phrases CRUD
    document.getElementById('phrase-add')?.addEventListener('click', () => {
      this.showPhraseModal(null, container);
    });
    document.querySelectorAll('.phrase-edit').forEach(btn => {
      btn.onclick = async () => {
        const phrases = await window.api.translator.listPhrases(this.sourceLangId, this.targetLangId);
        const phrase = phrases.find(p => p.id === parseInt(btn.dataset.id));
        this.showPhraseModal(phrase, container);
      };
    });
    document.querySelectorAll('.phrase-delete').forEach(btn => {
      btn.onclick = async () => {
        await window.api.translator.deletePhrase(parseInt(btn.dataset.id));
        this.render(container);
      };
    });
  },

  showTransRuleModal(existing, container, allLangs) {
    const isEdit = !!existing;
    Modal.show(isEdit ? 'Edit Translation Rule' : 'New Translation Rule', `
      <div class="grid-2">
        <div class="form-group"><label>Rule Type</label>
          <select id="tr-type">
            ${['word', 'phrase', 'morphological', 'syntactic', 'regex'].map(t =>
              `<option value="${t}" ${existing?.rule_type === t ? 'selected' : ''}>${t}</option>`
            ).join('')}
          </select>
        </div>
        <div class="form-group"><label>Priority (higher = checked first)</label>
          <input type="number" id="tr-priority" value="${existing?.priority || 0}">
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group"><label>Source Pattern</label>
          <input type="text" id="tr-source" value="${existing?.source_pattern || ''}">
        </div>
        <div class="form-group"><label>Target Pattern</label>
          <input type="text" id="tr-target" value="${existing?.target_pattern || ''}">
        </div>
      </div>
      <div class="form-group"><label>Context (optional)</label>
        <input type="text" id="tr-context" value="${existing?.context || ''}">
      </div>
      <div class="form-group"><label>Notes</label>
        <textarea id="tr-notes">${existing?.notes || ''}</textarea>
      </div>
      <div class="form-group">
        <label><input type="checkbox" id="tr-bidir" ${existing?.bidirectional ? 'checked' : ''}> Bidirectional (works both ways)</label>
      </div>
    `, {
      buttons: [
        { label: 'Cancel', action: 'cancel', onClick: () => Modal.hide() },
        { label: isEdit ? 'Save' : 'Create', action: 'save', class: 'btn-primary', onClick: async () => {
          const data = {
            source_language_id: this.sourceLangId,
            target_language_id: this.targetLangId,
            rule_type: document.getElementById('tr-type').value,
            source_pattern: document.getElementById('tr-source').value,
            target_pattern: document.getElementById('tr-target').value,
            priority: parseInt(document.getElementById('tr-priority').value) || 0,
            context: document.getElementById('tr-context').value,
            notes: document.getElementById('tr-notes').value,
            bidirectional: document.getElementById('tr-bidir').checked ? 1 : 0
          };
          if (!data.source_pattern) { Toast.error('Source pattern required'); return; }
          if (isEdit) await window.api.translator.updateRule(existing.id, data);
          else await window.api.translator.createRule(data);
          Modal.hide();
          this.render(container);
        }}
      ]
    });
  },

  showPhraseModal(existing, container) {
    const isEdit = !!existing;
    Modal.show(isEdit ? 'Edit Phrase' : 'New Phrase', `
      <div class="form-group"><label>Source Text</label>
        <input type="text" id="ph-source" value="${existing?.source_text || ''}">
      </div>
      <div class="form-group"><label>Translation</label>
        <input type="text" id="ph-target" value="${existing?.target_text || ''}">
      </div>
      <div class="form-group"><label>Romanization</label>
        <input type="text" id="ph-roman" value="${existing?.romanization || ''}">
      </div>
      <div class="form-group"><label>Notes</label>
        <textarea id="ph-notes">${existing?.notes || ''}</textarea>
      </div>
    `, {
      buttons: [
        { label: 'Cancel', action: 'cancel', onClick: () => Modal.hide() },
        { label: isEdit ? 'Save' : 'Create', action: 'save', class: 'btn-primary', onClick: async () => {
          const data = {
            source_language_id: this.sourceLangId,
            target_language_id: this.targetLangId,
            source_text: document.getElementById('ph-source').value,
            target_text: document.getElementById('ph-target').value,
            romanization: document.getElementById('ph-roman').value,
            notes: document.getElementById('ph-notes').value
          };
          if (!data.source_text || !data.target_text) { Toast.error('Both texts required'); return; }
          if (isEdit) await window.api.translator.updatePhrase(existing.id, data);
          else await window.api.translator.createPhrase(data);
          Modal.hide();
          this.render(container);
        }}
      ]
    });
  }
};
