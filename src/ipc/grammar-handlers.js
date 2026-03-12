const { ipcMain } = require('electron');
const { getDb, recordUndo } = require('../db/database');

function registerGrammarHandlers() {
  // Parts of speech
  ipcMain.handle('partsOfSpeech:list', (e, langId) => {
    const db = getDb();
    return db.prepare('SELECT * FROM parts_of_speech WHERE language_id = ? ORDER BY name').all(langId);
  });

  ipcMain.handle('partsOfSpeech:create', (e, data) => {
    const db = getDb();
    const result = db.prepare(
      'INSERT INTO parts_of_speech (language_id, name, abbreviation) VALUES (@language_id, @name, @abbreviation)'
    ).run({
      language_id: data.language_id,
      name: data.name || '',
      abbreviation: data.abbreviation || ''
    });
    return db.prepare('SELECT * FROM parts_of_speech WHERE id = ?').get(result.lastInsertRowid);
  });

  ipcMain.handle('partsOfSpeech:update', (e, id, data) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM parts_of_speech WHERE id = ?').get(id);
    const fields = [];
    const values = { id };
    for (const [key, val] of Object.entries(data)) {
      if (key !== 'id') { fields.push(`${key} = @${key}`); values[key] = val; }
    }
    if (fields.length === 0) return old;
    db.prepare(`UPDATE parts_of_speech SET ${fields.join(', ')} WHERE id = @id`).run(values);
    const updated = db.prepare('SELECT * FROM parts_of_speech WHERE id = ?').get(id);
    recordUndo('UPDATE', 'parts_of_speech', id, old, updated);
    return updated;
  });

  ipcMain.handle('partsOfSpeech:delete', (e, id) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM parts_of_speech WHERE id = ?').get(id);
    db.prepare('DELETE FROM parts_of_speech WHERE id = ?').run(id);
    if (old) recordUndo('DELETE', 'parts_of_speech', id, old, null);
    return { success: true };
  });

  // Grammar rules
  ipcMain.handle('grammar:listRules', (e, langId) => {
    const db = getDb();
    return db.prepare('SELECT * FROM grammar_rules WHERE language_id = ? ORDER BY category, name').all(langId);
  });

  ipcMain.handle('grammar:createRule', (e, data) => {
    const db = getDb();
    const result = db.prepare(`
      INSERT INTO grammar_rules (language_id, category, name, description, rule_data)
      VALUES (@language_id, @category, @name, @description, @rule_data)
    `).run({
      language_id: data.language_id,
      category: data.category || 'morphology',
      name: data.name || '',
      description: data.description || '',
      rule_data: data.rule_data || '{}'
    });
    const row = db.prepare('SELECT * FROM grammar_rules WHERE id = ?').get(result.lastInsertRowid);
    recordUndo('INSERT', 'grammar_rules', row.id, null, row);
    return row;
  });

  ipcMain.handle('grammar:updateRule', (e, id, data) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM grammar_rules WHERE id = ?').get(id);
    const fields = [];
    const values = { id };
    for (const [key, val] of Object.entries(data)) {
      if (key !== 'id') { fields.push(`${key} = @${key}`); values[key] = val; }
    }
    if (fields.length === 0) return old;
    db.prepare(`UPDATE grammar_rules SET ${fields.join(', ')} WHERE id = @id`).run(values);
    const updated = db.prepare('SELECT * FROM grammar_rules WHERE id = ?').get(id);
    recordUndo('UPDATE', 'grammar_rules', id, old, updated);
    return updated;
  });

  ipcMain.handle('grammar:deleteRule', (e, id) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM grammar_rules WHERE id = ?').get(id);
    db.prepare('DELETE FROM grammar_rules WHERE id = ?').run(id);
    if (old) recordUndo('DELETE', 'grammar_rules', id, old, null);
    return { success: true };
  });

  // Inflection tables
  ipcMain.handle('grammar:listTables', (e, langId) => {
    const db = getDb();
    return db.prepare('SELECT * FROM inflection_tables WHERE language_id = ? ORDER BY name').all(langId);
  });

  ipcMain.handle('grammar:createTable', (e, data) => {
    const db = getDb();
    const result = db.prepare(`
      INSERT INTO inflection_tables (language_id, name, part_of_speech_id, rows_json, cols_json, cells_json, pattern)
      VALUES (@language_id, @name, @part_of_speech_id, @rows_json, @cols_json, @cells_json, @pattern)
    `).run({
      language_id: data.language_id,
      name: data.name || 'New Table',
      part_of_speech_id: data.part_of_speech_id || null,
      rows_json: data.rows_json || '[]',
      cols_json: data.cols_json || '[]',
      cells_json: data.cells_json || '{}',
      pattern: data.pattern || ''
    });
    return db.prepare('SELECT * FROM inflection_tables WHERE id = ?').get(result.lastInsertRowid);
  });

  ipcMain.handle('grammar:updateTable', (e, id, data) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM inflection_tables WHERE id = ?').get(id);
    const fields = [];
    const values = { id };
    for (const [key, val] of Object.entries(data)) {
      if (key !== 'id') { fields.push(`${key} = @${key}`); values[key] = val; }
    }
    if (fields.length === 0) return old;
    db.prepare(`UPDATE inflection_tables SET ${fields.join(', ')} WHERE id = @id`).run(values);
    const updated = db.prepare('SELECT * FROM inflection_tables WHERE id = ?').get(id);
    recordUndo('UPDATE', 'inflection_tables', id, old, updated);
    return updated;
  });

  ipcMain.handle('grammar:deleteTable', (e, id) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM inflection_tables WHERE id = ?').get(id);
    db.prepare('DELETE FROM inflection_tables WHERE id = ?').run(id);
    if (old) recordUndo('DELETE', 'inflection_tables', id, old, null);
    return { success: true };
  });
}

module.exports = { registerGrammarHandlers };
