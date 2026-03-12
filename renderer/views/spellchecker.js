// Spell checker view
const SpellcheckerView = {
  async render(container) {
    const langId = Sidebar.getCurrentLangId();
    if (!langId) { container.innerHTML = '<p class="text-muted">Select a language first.</p>'; return; }

    const lang = await window.api.languages.get(langId);

    container.innerHTML = `
      <div class="flex-between">
        <h1>Spell Checker</h1>
        <button class="btn btn-sm" id="spell-help" title="Help">?</button>
      </div>
      <p class="text-muted mb-16">${lang.name} — Check text against your dictionary</p>

      <div class="card">
        <div class="form-group">
          <label>Enter text (romanized) to check:</label>
          <textarea id="spell-input" style="min-height: 120px;" placeholder="Type or paste romanized text here..."></textarea>
        </div>
        <button class="btn btn-primary" id="spell-check">Check Spelling</button>
      </div>

      <div id="spell-results" class="mt-16"></div>
    `;

    document.getElementById('spell-help').onclick = () => HelpSystem.show('spellchecker');

    document.getElementById('spell-check').onclick = async () => {
      const text = document.getElementById('spell-input').value;
      if (!text.trim()) return;

      const errors = await window.api.spellcheck.check(langId, text);
      const resultsEl = document.getElementById('spell-results');

      if (errors.length === 0) {
        resultsEl.innerHTML = '<div class="card"><p style="color: var(--success);">No spelling errors found!</p></div>';
        return;
      }

      // Get suggestions for each error
      let html = `<div class="card"><h3>${errors.length} potential error(s) found</h3>`;

      for (const err of errors) {
        const suggestions = await window.api.spellcheck.suggest(langId, err.word);
        html += `
          <div style="padding: 12px; margin-top: 8px; border: 1px solid var(--border); border-radius: var(--radius);">
            <div class="flex-between">
              <span class="misspelled" style="font-size: 16px; font-weight: bold;">${err.word}</span>
              <span class="text-sm text-muted">at position ${err.offset}</span>
            </div>
            ${suggestions.length > 0 ? `
              <div class="mt-8">
                <span class="text-sm text-muted">Suggestions: </span>
                ${suggestions.map(s => `<span class="badge" style="margin: 2px; cursor: pointer;" title="Distance: ${s.distance}">${s.word}</span>`).join('')}
              </div>
            ` : '<p class="text-sm text-muted mt-8">No suggestions found.</p>'}
          </div>
        `;
      }

      html += '</div>';

      // Show highlighted text
      html += '<div class="card mt-16"><h4>Highlighted Text</h4><p class="mt-8" style="line-height: 2;">';
      let lastIdx = 0;
      const sortedErrors = [...errors].sort((a, b) => a.offset - b.offset);
      for (const err of sortedErrors) {
        if (err.offset > lastIdx) {
          html += text.slice(lastIdx, err.offset);
        }
        html += `<span class="misspelled" style="background: rgba(239, 68, 68, 0.2); padding: 2px 4px; border-radius: 2px;">${err.word}</span>`;
        lastIdx = err.offset + err.length;
      }
      if (lastIdx < text.length) {
        html += text.slice(lastIdx);
      }
      html += '</p></div>';

      resultsEl.innerHTML = html;
    };
  }
};
