const { ipcMain } = require('electron');
const { getDb, recordUndo } = require('../db/database');

function registerTranslatorHandlers() {
  // Main translation function
  ipcMain.handle('translator:translate', (e, data) => {
    const { sourceLangId, targetLangId, text } = data;
    const db = getDb();

    // 1. Check exact phrase translations first (longest match)
    const phrases = db.prepare(`
      SELECT * FROM phrase_translations
      WHERE source_language_id = ? AND target_language_id = ?
      ORDER BY length(source_text) DESC
    `).all(sourceLangId, targetLangId);

    let remaining = text;
    const result = [];

    // Try phrase matches
    while (remaining.length > 0) {
      let matched = false;

      // Check phrases (longest first)
      for (const phrase of phrases) {
        const idx = remaining.toLowerCase().indexOf(phrase.source_text.toLowerCase());
        if (idx === 0) {
          // If there's text before the phrase, handle it
          result.push({
            source: phrase.source_text,
            target: phrase.target_text,
            romanization: phrase.romanization || '',
            type: 'phrase',
            confidence: 1.0
          });
          remaining = remaining.slice(phrase.source_text.length).trimStart();
          matched = true;
          break;
        }
      }

      if (!matched) {
        // 2. Try translation rules (highest priority first)
        const rules = db.prepare(`
          SELECT * FROM translation_rules
          WHERE source_language_id = ? AND target_language_id = ?
          ORDER BY priority DESC
        `).all(sourceLangId, targetLangId);

        // Extract next word
        const wordMatch = remaining.match(/^(\S+)/);
        if (!wordMatch) break;
        const word = wordMatch[1];
        const cleanWord = word.replace(/[.,;:!?'"()[\]{}]/g, '');
        const punctuation = word.slice(cleanWord.length);
        let translated = false;

        // Check rules
        for (const rule of rules) {
          if (rule.rule_type === 'regex') {
            try {
              const re = new RegExp(rule.source_pattern, 'i');
              const match = cleanWord.match(re);
              if (match) {
                let target = rule.target_pattern;
                // Replace $1, $2, etc. with capture groups
                for (let i = 1; i < match.length; i++) {
                  target = target.replace(`$${i}`, match[i] || '');
                }
                result.push({
                  source: cleanWord,
                  target: target + punctuation,
                  romanization: '',
                  type: 'rule',
                  confidence: 0.8,
                  rule: rule.name
                });
                translated = true;
                break;
              }
            } catch (err) { /* skip bad regex */ }
          } else if (rule.rule_type === 'morphological') {
            // Check if source pattern matches as prefix/suffix
            const ruleData = rule.source_pattern;
            if (cleanWord.toLowerCase().endsWith(ruleData.toLowerCase()) ||
                cleanWord.toLowerCase().startsWith(ruleData.toLowerCase())) {
              const target = cleanWord.replace(new RegExp(ruleData, 'i'), rule.target_pattern);
              result.push({
                source: cleanWord,
                target: target + punctuation,
                romanization: '',
                type: 'morphological',
                confidence: 0.7,
                rule: rule.name
              });
              translated = true;
              break;
            }
          } else if (rule.rule_type === 'word') {
            if (cleanWord.toLowerCase() === rule.source_pattern.toLowerCase()) {
              result.push({
                source: cleanWord,
                target: rule.target_pattern + punctuation,
                romanization: '',
                type: 'rule',
                confidence: 0.9,
                rule: rule.name
              });
              translated = true;
              break;
            }
          }
        }

        // 3. Dictionary lookup
        if (!translated) {
          const dictEntry = db.prepare(`
            SELECT * FROM words
            WHERE language_id = ? AND (LOWER(word) = LOWER(?) OR LOWER(romanization) = LOWER(?) OR LOWER(definition) = LOWER(?))
            LIMIT 1
          `).get(targetLangId, cleanWord, cleanWord, cleanWord);

          if (dictEntry) {
            result.push({
              source: cleanWord,
              target: dictEntry.word + punctuation,
              romanization: dictEntry.romanization,
              ipa: dictEntry.ipa,
              type: 'dictionary',
              confidence: 1.0
            });
            translated = true;
          }
        }

        // 4. Also check reverse: source lang dictionary for the word, then find target equivalent
        if (!translated) {
          const srcEntry = db.prepare(`
            SELECT * FROM words
            WHERE language_id = ? AND (LOWER(definition) = LOWER(?))
            LIMIT 1
          `).get(targetLangId, cleanWord);

          if (srcEntry) {
            result.push({
              source: cleanWord,
              target: srcEntry.word + punctuation,
              romanization: srcEntry.romanization,
              type: 'dictionary',
              confidence: 0.9
            });
            translated = true;
          }
        }

        // 5. ML fallback: n-gram based
        if (!translated) {
          const ngramResult = ngramTranslate(db, sourceLangId, targetLangId, cleanWord);
          if (ngramResult) {
            result.push({
              source: cleanWord,
              target: ngramResult.target + punctuation,
              romanization: '',
              type: 'ml_ngram',
              confidence: ngramResult.confidence
            });
            translated = true;
          }
        }

        // 6. Unknown word
        if (!translated) {
          result.push({
            source: cleanWord,
            target: `[${cleanWord}]`,
            romanization: '',
            type: 'unknown',
            confidence: 0
          });
        }

        remaining = remaining.slice(word.length).trimStart();
      }
    }

    return result;
  });

  // N-gram based translation (lightweight ML)
  function ngramTranslate(db, srcLangId, tgtLangId, word) {
    // Look up character/word n-grams that have been observed in translations
    const stats = db.prepare(`
      SELECT target_ngram, SUM(count) as total
      FROM ngram_stats
      WHERE source_language_id = ? AND target_language_id = ? AND source_ngram = ?
      GROUP BY target_ngram
      ORDER BY total DESC
      LIMIT 1
    `).get(srcLangId, tgtLangId, word.toLowerCase());

    if (stats) {
      return { target: stats.target_ngram, confidence: Math.min(0.6, stats.total * 0.1) };
    }

    // Try partial n-gram matching (bigrams/trigrams of the word)
    const ngrams = [];
    for (let n = 2; n <= 3 && n <= word.length; n++) {
      for (let i = 0; i <= word.length - n; i++) {
        ngrams.push(word.toLowerCase().slice(i, i + n));
      }
    }

    if (ngrams.length === 0) return null;

    const placeholders = ngrams.map(() => '?').join(',');
    const matches = db.prepare(`
      SELECT target_ngram, SUM(count) as total
      FROM ngram_stats
      WHERE source_language_id = ? AND target_language_id = ?
        AND source_ngram IN (${placeholders})
      GROUP BY target_ngram
      ORDER BY total DESC
      LIMIT 5
    `).all(srcLangId, tgtLangId, ...ngrams);

    if (matches.length > 0) {
      // Build target from highest-scoring n-gram matches
      return { target: matches[0].target_ngram, confidence: 0.3 };
    }

    return null;
  }

  // Record translation pair for ML training
  function recordTranslationPair(db, srcLangId, tgtLangId, srcText, tgtText) {
    // Store the pair
    db.prepare(`
      INSERT INTO translation_pairs (source_language_id, target_language_id, source_text, target_text)
      VALUES (?, ?, ?, ?)
    `).run(srcLangId, tgtLangId, srcText, tgtText);

    // Update n-gram statistics
    const srcWords = srcText.toLowerCase().split(/\s+/);
    const tgtWords = tgtText.toLowerCase().split(/\s+/);

    // Word-level n-grams
    for (let i = 0; i < srcWords.length && i < tgtWords.length; i++) {
      db.prepare(`
        INSERT INTO ngram_stats (source_language_id, target_language_id, source_ngram, target_ngram, count)
        VALUES (?, ?, ?, ?, 1)
        ON CONFLICT(source_language_id, target_language_id, source_ngram, target_ngram)
        DO UPDATE SET count = count + 1
      `).run(srcLangId, tgtLangId, srcWords[i], tgtWords[i]);
    }

    // Character-level bigrams/trigrams
    for (let i = 0; i < srcWords.length && i < tgtWords.length; i++) {
      const sw = srcWords[i];
      const tw = tgtWords[i];
      for (let n = 2; n <= 3; n++) {
        for (let j = 0; j <= sw.length - n; j++) {
          const srcNg = sw.slice(j, j + n);
          for (let k = 0; k <= tw.length - n; k++) {
            const tgtNg = tw.slice(k, k + n);
            db.prepare(`
              INSERT INTO ngram_stats (source_language_id, target_language_id, source_ngram, target_ngram, count)
              VALUES (?, ?, ?, ?, 1)
              ON CONFLICT(source_language_id, target_language_id, source_ngram, target_ngram)
              DO UPDATE SET count = count + 1
            `).run(srcLangId, tgtLangId, srcNg, tgtNg);
          }
        }
      }
    }
  }

  // Translation rules CRUD
  ipcMain.handle('translator:listRules', (e, srcLangId, tgtLangId) => {
    const db = getDb();
    return db.prepare(`
      SELECT * FROM translation_rules
      WHERE source_language_id = ? AND target_language_id = ?
      ORDER BY priority DESC, name
    `).all(srcLangId, tgtLangId);
  });

  ipcMain.handle('translator:createRule', (e, data) => {
    const db = getDb();
    const result = db.prepare(`
      INSERT INTO translation_rules (source_language_id, target_language_id, rule_type,
        source_pattern, target_pattern, priority, context, notes, bidirectional)
      VALUES (@source_language_id, @target_language_id, @rule_type,
        @source_pattern, @target_pattern, @priority, @context, @notes, @bidirectional)
    `).run({
      source_language_id: data.source_language_id,
      target_language_id: data.target_language_id,
      rule_type: data.rule_type || 'word',
      source_pattern: data.source_pattern || '',
      target_pattern: data.target_pattern || '',
      priority: data.priority || 0,
      context: data.context || '',
      notes: data.notes || '',
      bidirectional: data.bidirectional || 0
    });
    const row = db.prepare('SELECT * FROM translation_rules WHERE id = ?').get(result.lastInsertRowid);
    recordUndo('INSERT', 'translation_rules', row.id, null, row);

    // If bidirectional, also record the reverse pair for n-gram training
    if (data.bidirectional && data.rule_type === 'word') {
      recordTranslationPair(db, data.source_language_id, data.target_language_id,
        data.source_pattern, data.target_pattern);
      recordTranslationPair(db, data.target_language_id, data.source_language_id,
        data.target_pattern, data.source_pattern);
    }

    return row;
  });

  ipcMain.handle('translator:updateRule', (e, id, data) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM translation_rules WHERE id = ?').get(id);
    const fields = [];
    const values = { id };
    for (const [key, val] of Object.entries(data)) {
      if (key !== 'id') { fields.push(`${key} = @${key}`); values[key] = val; }
    }
    if (fields.length === 0) return old;
    db.prepare(`UPDATE translation_rules SET ${fields.join(', ')} WHERE id = @id`).run(values);
    const updated = db.prepare('SELECT * FROM translation_rules WHERE id = ?').get(id);
    recordUndo('UPDATE', 'translation_rules', id, old, updated);
    return updated;
  });

  ipcMain.handle('translator:deleteRule', (e, id) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM translation_rules WHERE id = ?').get(id);
    db.prepare('DELETE FROM translation_rules WHERE id = ?').run(id);
    if (old) recordUndo('DELETE', 'translation_rules', id, old, null);
    return { success: true };
  });

  // Phrase translations
  ipcMain.handle('translator:listPhrases', (e, srcLangId, tgtLangId) => {
    const db = getDb();
    return db.prepare(`
      SELECT * FROM phrase_translations
      WHERE source_language_id = ? AND target_language_id = ?
      ORDER BY source_text
    `).all(srcLangId, tgtLangId);
  });

  ipcMain.handle('translator:createPhrase', (e, data) => {
    const db = getDb();
    const result = db.prepare(`
      INSERT INTO phrase_translations (source_language_id, target_language_id,
        source_text, target_text, romanization, notes)
      VALUES (@source_language_id, @target_language_id,
        @source_text, @target_text, @romanization, @notes)
    `).run({
      source_language_id: data.source_language_id,
      target_language_id: data.target_language_id,
      source_text: data.source_text || '',
      target_text: data.target_text || '',
      romanization: data.romanization || '',
      notes: data.notes || ''
    });
    const row = db.prepare('SELECT * FROM phrase_translations WHERE id = ?').get(result.lastInsertRowid);
    recordUndo('INSERT', 'phrase_translations', row.id, null, row);

    // Train n-gram model on phrase
    recordTranslationPair(db, data.source_language_id, data.target_language_id,
      data.source_text, data.target_text);

    return row;
  });

  ipcMain.handle('translator:updatePhrase', (e, id, data) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM phrase_translations WHERE id = ?').get(id);
    const fields = [];
    const values = { id };
    for (const [key, val] of Object.entries(data)) {
      if (key !== 'id') { fields.push(`${key} = @${key}`); values[key] = val; }
    }
    if (fields.length === 0) return old;
    db.prepare(`UPDATE phrase_translations SET ${fields.join(', ')} WHERE id = @id`).run(values);
    const updated = db.prepare('SELECT * FROM phrase_translations WHERE id = ?').get(id);
    recordUndo('UPDATE', 'phrase_translations', id, old, updated);
    return updated;
  });

  ipcMain.handle('translator:deletePhrase', (e, id) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM phrase_translations WHERE id = ?').get(id);
    db.prepare('DELETE FROM phrase_translations WHERE id = ?').run(id);
    if (old) recordUndo('DELETE', 'phrase_translations', id, old, null);
    return { success: true };
  });
}

module.exports = { registerTranslatorHandlers };
