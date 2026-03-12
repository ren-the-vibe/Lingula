// Pronunciation / IPA view
const PronunciationView = {
  async render(container) {
    const langId = Sidebar.getCurrentLangId();
    if (!langId) { container.innerHTML = '<p class="text-muted">Select a language first.</p>'; return; }

    const lang = await window.api.languages.get(langId);
    const groups = await window.api.charGroups.list(langId);
    const chars = await window.api.characters.list(langId);

    // Group characters by group
    const grouped = {};
    for (const c of chars) {
      const gid = c.group_id || 0;
      if (!grouped[gid]) grouped[gid] = [];
      grouped[gid].push(c);
    }

    container.innerHTML = `
      <div class="flex-between">
        <h1>Pronunciation</h1>
        <button class="btn btn-sm" id="pron-help" title="Help">?</button>
      </div>
      <p class="text-muted mb-16">${lang.name} — Phoneme inventory and IPA chart</p>

      <div class="tabs">
        <button class="tab active" data-tab="inventory">Phoneme Inventory</button>
        <button class="tab" data-tab="ipa-chart">IPA Chart</button>
        <button class="tab" data-tab="ipa-picker">IPA Picker</button>
      </div>

      <div id="pron-tab-inventory">
        ${groups.map(g => {
          const groupChars = grouped[g.id] || [];
          if (groupChars.length === 0) return '';
          return `
            <div class="card">
              <h3>${g.name} <span class="badge">${g.group_type}</span></h3>
              <table class="data-table mt-8">
                <thead><tr><th>Character</th><th>Romanization</th><th>IPA</th><th>Type</th></tr></thead>
                <tbody>
                  ${groupChars.map(c => `
                    <tr>
                      <td><strong>${c.name}</strong></td>
                      <td class="text-mono">${c.romanization}</td>
                      <td class="ipa-display" style="font-size: 18px;">${c.ipa || '—'}</td>
                      <td><span class="badge">${c.char_type}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `;
        }).join('')}

        ${(grouped[0] || []).length > 0 ? `
          <div class="card">
            <h3>Ungrouped Characters</h3>
            <table class="data-table mt-8">
              <thead><tr><th>Character</th><th>Romanization</th><th>IPA</th></tr></thead>
              <tbody>
                ${grouped[0].map(c => `
                  <tr>
                    <td><strong>${c.name}</strong></td>
                    <td class="text-mono">${c.romanization}</td>
                    <td class="ipa-display" style="font-size: 18px;">${c.ipa || '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}
      </div>

      <div id="pron-tab-ipa-chart" class="hidden">
        <div class="card">
          <h3>IPA Consonant Chart</h3>
          <div style="overflow-x: auto;" class="mt-8">
            ${this.renderConsonantChart()}
          </div>
        </div>
        <div class="card">
          <h3>IPA Vowel Chart</h3>
          <div class="mt-8">
            ${this.renderVowelChart()}
          </div>
        </div>
      </div>

      <div id="pron-tab-ipa-picker" class="hidden">
        <div class="card">
          <h3>IPA Symbol Picker</h3>
          <p class="text-sm text-muted mb-8">Click a symbol to copy it. Use this when editing character IPA values.</p>
          <div id="ipa-picker-output" class="form-group">
            <label>Selected symbols</label>
            <input type="text" id="ipa-picker-input" readonly placeholder="Click symbols below...">
          </div>
          <div class="flex-row mb-8">
            <button class="btn btn-sm" id="ipa-copy">Copy</button>
            <button class="btn btn-sm" id="ipa-clear">Clear</button>
          </div>
          ${this.renderIPAPicker()}
        </div>
      </div>
    `;

    this.bindEvents(container);
  },

  renderConsonantChart() {
    const places = ['bilabial', 'labiodental', 'dental', 'alveolar', 'postalveolar', 'retroflex', 'palatal', 'velar', 'uvular', 'pharyngeal', 'glottal'];
    const manners = ['plosives', 'nasals', 'trills', 'fricatives', 'approximants', 'laterals', 'affricates'];

    // Simplified IPA consonant data
    const data = {
      plosives: { bilabial: ['p','b'], alveolar: ['t','d'], retroflex: ['\u0288','\u0256'], palatal: ['c','\u025F'], velar: ['k','\u0261'], uvular: ['q','\u0262'], glottal: ['\u0294'] },
      nasals: { bilabial: ['m'], labiodental: ['\u0271'], alveolar: ['n'], retroflex: ['\u0273'], palatal: ['\u0272'], velar: ['\u014B'], uvular: ['\u0274'] },
      trills: { bilabial: ['\u0299'], alveolar: ['r'], uvular: ['\u0280'] },
      fricatives: { bilabial: ['\u0278','\u03B2'], labiodental: ['f','v'], dental: ['\u03B8','\u00F0'], alveolar: ['s','z'], postalveolar: ['\u0283','\u0292'], retroflex: ['\u0282','\u0290'], palatal: ['\u00E7','\u029D'], velar: ['x','\u0263'], uvular: ['\u03C7','\u0281'], pharyngeal: ['\u0127','\u0295'], glottal: ['h','\u0266'] },
      approximants: { labiodental: ['\u028B'], alveolar: ['\u0279'], retroflex: ['\u027B'], palatal: ['j'], velar: ['\u0270'] },
      laterals: { alveolar: ['l'], retroflex: ['\u026D'], palatal: ['\u028E'], velar: ['\u029F'] },
      affricates: { alveolar: ['t\u0361s','d\u0361z'], postalveolar: ['t\u0361\u0283','d\u0361\u0292'] }
    };

    let html = '<table class="data-table"><thead><tr><th></th>';
    for (const place of places) html += `<th style="font-size: 10px;">${place}</th>`;
    html += '</tr></thead><tbody>';
    for (const manner of manners) {
      html += `<tr><td style="font-weight: 600; font-size: 11px;">${manner}</td>`;
      for (const place of places) {
        const symbols = data[manner]?.[place] || [];
        html += `<td class="ipa-display" style="text-align: center;">${symbols.join(' ') || ''}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table>';
    return html;
  },

  renderVowelChart() {
    const vowels = [
      { label: 'Close', symbols: ['i', 'y', '\u0268', '\u0289', '\u026F', 'u'] },
      { label: 'Near-close', symbols: ['\u026A', '\u028F', '', '', '', '\u028A'] },
      { label: 'Close-mid', symbols: ['e', '\u00F8', '\u0258', '\u0275', '\u0264', 'o'] },
      { label: 'Mid', symbols: ['', '', '\u0259', '', '', ''] },
      { label: 'Open-mid', symbols: ['\u025B', '\u0153', '\u025C', '\u025E', '\u028C', '\u0254'] },
      { label: 'Near-open', symbols: ['\u00E6', '', '\u0250', '', '', ''] },
      { label: 'Open', symbols: ['a', '\u0276', '', '', '\u0251', '\u0252'] }
    ];
    const headers = ['Front unr.', 'Front rnd.', 'Central unr.', 'Central rnd.', 'Back unr.', 'Back rnd.'];

    let html = '<table class="data-table"><thead><tr><th></th>';
    for (const h of headers) html += `<th style="font-size: 10px;">${h}</th>`;
    html += '</tr></thead><tbody>';
    for (const row of vowels) {
      html += `<tr><td style="font-weight: 600; font-size: 11px;">${row.label}</td>`;
      for (const s of row.symbols) {
        html += `<td class="ipa-display" style="text-align: center; font-size: 18px;">${s || ''}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table>';
    return html;
  },

  renderIPAPicker() {
    const sections = {
      'Consonants': 'p b t d \u0288 \u0256 c \u025F k \u0261 q \u0262 \u0294 m \u0271 n \u0273 \u0272 \u014B \u0274 \u0299 r \u0280 \u0278 \u03B2 f v \u03B8 \u00F0 s z \u0283 \u0292 \u0282 \u0290 \u00E7 \u029D x \u0263 \u03C7 \u0281 \u0127 \u0295 h \u0266 \u028B \u0279 \u027B j \u0270 w l \u026D \u028E \u029F',
      'Vowels': 'i y \u0268 \u0289 \u026F u \u026A \u028F \u028A e \u00F8 \u0258 \u0275 \u0264 o \u0259 \u025B \u0153 \u025C \u025E \u028C \u0254 \u00E6 \u0250 a \u0276 \u0251 \u0252',
      'Diacritics': '\u0325 \u032C \u02B0 \u02B7 \u02B2 \u02E0 \u02E4 \u0303 \u02D0 \u02D1 \u0306 \u0329 \u032F \u02DE \u032A \u0330 \u0324',
      'Tones': '\u030B \u0301 \u0304 \u0300 \u030F \u030C \u0302',
      'Suprasegmentals': '\u02C8 \u02CC . \u203F'
    };

    let html = '';
    for (const [name, symbols] of Object.entries(sections)) {
      html += `<h4 class="mt-8 mb-8">${name}</h4><div class="flex-row flex-wrap gap-8">`;
      for (const s of symbols.split(' ').filter(Boolean)) {
        html += `<button class="btn btn-sm ipa-symbol-btn" data-symbol="${s}" style="min-width: 36px; font-size: 16px;">${s}</button>`;
      }
      html += '</div>';
    }
    return html;
  },

  bindEvents(container) {
    // Help
    document.getElementById('pron-help').onclick = () => HelpSystem.show('pronunciation');

    // Tab switching
    document.querySelectorAll('.tab[data-tab]').forEach(tab => {
      tab.onclick = () => {
        document.querySelectorAll('.tab[data-tab]').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('pron-tab-inventory').classList.add('hidden');
        document.getElementById('pron-tab-ipa-chart').classList.add('hidden');
        document.getElementById('pron-tab-ipa-picker').classList.add('hidden');
        document.getElementById(`pron-tab-${tab.dataset.tab}`).classList.remove('hidden');
      };
    });

    // IPA picker
    document.querySelectorAll('.ipa-symbol-btn').forEach(btn => {
      btn.onclick = () => {
        const input = document.getElementById('ipa-picker-input');
        if (input) input.value += btn.dataset.symbol;
      };
    });

    document.getElementById('ipa-copy')?.addEventListener('click', () => {
      const input = document.getElementById('ipa-picker-input');
      if (input && input.value) {
        navigator.clipboard.writeText(input.value);
        Toast.success('Copied to clipboard');
      }
    });

    document.getElementById('ipa-clear')?.addEventListener('click', () => {
      const input = document.getElementById('ipa-picker-input');
      if (input) input.value = '';
    });
  }
};
