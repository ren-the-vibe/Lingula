const { ipcMain } = require('electron');
const { getDb } = require('../db/database');
const { levenshtein } = require('../utils/levenshtein');

function registerSpellcheckHandlers() {
  ipcMain.handle('spellcheck:check', (e, langId, text) => {
    const db = getDb();

    // Build dictionary set from vocabulary
    const words = db.prepare('SELECT romanization, word FROM words WHERE language_id = ?').all(langId);
    const dictSet = new Set();
    for (const w of words) {
      if (w.romanization) dictSet.add(w.romanization.toLowerCase());
      if (w.word) dictSet.add(w.word.toLowerCase());
    }

    // Tokenize input
    const tokens = text.split(/(\s+|[.,;:!?'"()\[\]{}])/);
    const results = [];
    let offset = 0;

    for (const token of tokens) {
      if (token.trim() && /\w/.test(token)) {
        const clean = token.replace(/[.,;:!?'"()\[\]{}]/g, '').toLowerCase();
        if (clean && !dictSet.has(clean)) {
          results.push({
            word: token,
            offset: offset,
            length: token.length,
            misspelled: true
          });
        }
      }
      offset += token.length;
    }

    return results;
  });

  ipcMain.handle('spellcheck:suggest', (e, langId, word) => {
    const db = getDb();
    const words = db.prepare('SELECT DISTINCT romanization FROM words WHERE language_id = ?').all(langId);
    const target = word.toLowerCase();

    const suggestions = [];
    for (const w of words) {
      if (!w.romanization) continue;
      const dist = levenshtein(target, w.romanization.toLowerCase());
      if (dist <= 3 && dist > 0) {
        suggestions.push({ word: w.romanization, distance: dist });
      }
    }

    suggestions.sort((a, b) => a.distance - b.distance);
    return suggestions.slice(0, 8);
  });
}

module.exports = { registerSpellcheckHandlers };
