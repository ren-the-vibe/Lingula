const { ipcMain } = require('electron');
const { getDb, recordUndo } = require('../db/database');

function registerVocabularyHandlers() {
  ipcMain.handle('vocabulary:list', (e, langId, opts = {}) => {
    const db = getDb();
    let sql = `
      SELECT w.*, pos.name as pos_name, pos.abbreviation as pos_abbr
      FROM words w
      LEFT JOIN parts_of_speech pos ON w.part_of_speech_id = pos.id
      WHERE w.language_id = ?
    `;
    const params = [langId];

    if (opts.partOfSpeechId) {
      sql += ' AND w.part_of_speech_id = ?';
      params.push(opts.partOfSpeechId);
    }

    const sortCol = opts.sortBy || 'romanization';
    const sortDir = opts.sortDir === 'desc' ? 'DESC' : 'ASC';
    const allowedCols = ['word', 'romanization', 'definition', 'created_at', 'ipa'];
    if (allowedCols.includes(sortCol)) {
      sql += ` ORDER BY w.${sortCol} ${sortDir}`;
    } else {
      sql += ' ORDER BY w.romanization ASC';
    }

    if (opts.limit) {
      sql += ' LIMIT ?';
      params.push(opts.limit);
      if (opts.offset) {
        sql += ' OFFSET ?';
        params.push(opts.offset);
      }
    }

    return db.prepare(sql).all(...params);
  });

  ipcMain.handle('vocabulary:get', (e, id) => {
    const db = getDb();
    return db.prepare(`
      SELECT w.*, pos.name as pos_name
      FROM words w
      LEFT JOIN parts_of_speech pos ON w.part_of_speech_id = pos.id
      WHERE w.id = ?
    `).get(id);
  });

  ipcMain.handle('vocabulary:create', (e, data) => {
    const db = getDb();
    const result = db.prepare(`
      INSERT INTO words (language_id, word, romanization, ipa, part_of_speech_id,
        definition, notes, example_sentence, example_translation, tags)
      VALUES (@language_id, @word, @romanization, @ipa, @part_of_speech_id,
        @definition, @notes, @example_sentence, @example_translation, @tags)
    `).run({
      language_id: data.language_id,
      word: data.word || '',
      romanization: data.romanization || '',
      ipa: data.ipa || '',
      part_of_speech_id: data.part_of_speech_id || null,
      definition: data.definition || '',
      notes: data.notes || '',
      example_sentence: data.example_sentence || '',
      example_translation: data.example_translation || '',
      tags: data.tags || ''
    });
    const row = db.prepare('SELECT * FROM words WHERE id = ?').get(result.lastInsertRowid);
    recordUndo('INSERT', 'words', row.id, null, row);
    return row;
  });

  ipcMain.handle('vocabulary:update', (e, id, data) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM words WHERE id = ?').get(id);
    const fields = [];
    const values = { id };
    for (const [key, val] of Object.entries(data)) {
      if (key !== 'id' && key !== 'created_at') {
        fields.push(`${key} = @${key}`);
        values[key] = val;
      }
    }
    if (fields.length === 0) return old;
    db.prepare(`UPDATE words SET ${fields.join(', ')} WHERE id = @id`).run(values);
    const updated = db.prepare('SELECT * FROM words WHERE id = ?').get(id);
    recordUndo('UPDATE', 'words', id, old, updated);
    return updated;
  });

  ipcMain.handle('vocabulary:delete', (e, id) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM words WHERE id = ?').get(id);
    db.prepare('DELETE FROM words WHERE id = ?').run(id);
    if (old) recordUndo('DELETE', 'words', id, old, null);
    return { success: true };
  });

  ipcMain.handle('vocabulary:search', (e, langId, query) => {
    const db = getDb();
    const like = `%${query}%`;
    return db.prepare(`
      SELECT w.*, pos.name as pos_name, pos.abbreviation as pos_abbr
      FROM words w
      LEFT JOIN parts_of_speech pos ON w.part_of_speech_id = pos.id
      WHERE w.language_id = ?
        AND (w.word LIKE ? OR w.romanization LIKE ? OR w.definition LIKE ? OR w.ipa LIKE ?)
      ORDER BY w.romanization
      LIMIT 100
    `).all(langId, like, like, like, like);
  });

  ipcMain.handle('vocabulary:importJSON', (e, langId, words) => {
    const db = getDb();
    const insert = db.prepare(`
      INSERT INTO words (language_id, word, romanization, ipa, definition, notes, tags)
      VALUES (@language_id, @word, @romanization, @ipa, @definition, @notes, @tags)
    `);
    const tx = db.transaction((items) => {
      for (const w of items) {
        insert.run({
          language_id: langId,
          word: w.word || '',
          romanization: w.romanization || '',
          ipa: w.ipa || '',
          definition: w.definition || '',
          notes: w.notes || '',
          tags: w.tags || ''
        });
      }
    });
    tx(words);
    return { success: true, count: words.length };
  });

  ipcMain.handle('vocabulary:exportJSON', (e, langId) => {
    const db = getDb();
    return db.prepare(`
      SELECT word, romanization, ipa, definition, notes, tags,
        example_sentence, example_translation
      FROM words WHERE language_id = ? ORDER BY romanization
    `).all(langId);
  });
}

module.exports = { registerVocabularyHandlers };
