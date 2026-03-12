const { ipcMain } = require('electron');
const { getDb, recordUndo } = require('../db/database');

function registerLanguageHandlers() {
  ipcMain.handle('languages:list', () => {
    const db = getDb();
    return db.prepare('SELECT * FROM languages ORDER BY name').all();
  });

  ipcMain.handle('languages:get', (e, id) => {
    const db = getDb();
    return db.prepare('SELECT * FROM languages WHERE id = ?').get(id);
  });

  ipcMain.handle('languages:create', (e, data) => {
    const db = getDb();
    const result = db.prepare(`
      INSERT INTO languages (name, description, author, is_conlang, writing_system_type, word_order)
      VALUES (@name, @description, @author, @is_conlang, @writing_system_type, @word_order)
    `).run({
      name: data.name || 'New Language',
      description: data.description || '',
      author: data.author || '',
      is_conlang: data.is_conlang !== undefined ? data.is_conlang : 1,
      writing_system_type: data.writing_system_type || 'alphabet',
      word_order: data.word_order || 'SVO'
    });
    const id = result.lastInsertRowid;
    const row = db.prepare('SELECT * FROM languages WHERE id = ?').get(id);
    recordUndo('INSERT', 'languages', id, null, row);
    return row;
  });

  ipcMain.handle('languages:update', (e, id, data) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM languages WHERE id = ?').get(id);
    const fields = [];
    const values = {};
    for (const [key, val] of Object.entries(data)) {
      if (key !== 'id' && key !== 'created_at') {
        fields.push(`${key} = @${key}`);
        values[key] = val;
      }
    }
    if (fields.length === 0) return old;
    fields.push("updated_at = datetime('now')");
    values.id = id;
    db.prepare(`UPDATE languages SET ${fields.join(', ')} WHERE id = @id`).run(values);
    const updated = db.prepare('SELECT * FROM languages WHERE id = ?').get(id);
    recordUndo('UPDATE', 'languages', id, old, updated);
    return updated;
  });

  ipcMain.handle('languages:delete', (e, id) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM languages WHERE id = ?').get(id);
    db.prepare('DELETE FROM languages WHERE id = ?').run(id);
    if (old) recordUndo('DELETE', 'languages', id, old, null);
    return { success: true };
  });
}

module.exports = { registerLanguageHandlers };
