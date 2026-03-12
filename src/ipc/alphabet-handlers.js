const { ipcMain } = require('electron');
const { getDb, recordUndo } = require('../db/database');

function registerAlphabetHandlers() {
  // Character groups
  ipcMain.handle('charGroups:list', (e, langId) => {
    const db = getDb();
    return db.prepare('SELECT * FROM character_groups WHERE language_id = ? ORDER BY sort_order, name').all(langId);
  });

  ipcMain.handle('charGroups:create', (e, data) => {
    const db = getDb();
    const result = db.prepare(`
      INSERT INTO character_groups (language_id, name, group_type, sort_order)
      VALUES (@language_id, @name, @group_type, @sort_order)
    `).run({
      language_id: data.language_id,
      name: data.name || 'New Group',
      group_type: data.group_type || 'normal',
      sort_order: data.sort_order || 0
    });
    const row = db.prepare('SELECT * FROM character_groups WHERE id = ?').get(result.lastInsertRowid);
    recordUndo('INSERT', 'character_groups', row.id, null, row);
    return row;
  });

  ipcMain.handle('charGroups:update', (e, id, data) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM character_groups WHERE id = ?').get(id);
    const fields = [];
    const values = { id };
    for (const [key, val] of Object.entries(data)) {
      if (key !== 'id') {
        fields.push(`${key} = @${key}`);
        values[key] = val;
      }
    }
    if (fields.length === 0) return old;
    db.prepare(`UPDATE character_groups SET ${fields.join(', ')} WHERE id = @id`).run(values);
    const updated = db.prepare('SELECT * FROM character_groups WHERE id = ?').get(id);
    recordUndo('UPDATE', 'character_groups', id, old, updated);
    return updated;
  });

  ipcMain.handle('charGroups:delete', (e, id) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM character_groups WHERE id = ?').get(id);
    db.prepare('DELETE FROM character_groups WHERE id = ?').run(id);
    if (old) recordUndo('DELETE', 'character_groups', id, old, null);
    return { success: true };
  });

  // Characters
  ipcMain.handle('characters:list', (e, langId) => {
    const db = getDb();
    return db.prepare(`
      SELECT c.*, g.name as group_name, g.group_type as group_type_name
      FROM characters c
      LEFT JOIN character_groups g ON c.group_id = g.id
      WHERE c.language_id = ?
      ORDER BY c.sort_order, c.name
    `).all(langId);
  });

  ipcMain.handle('characters:get', (e, id) => {
    const db = getDb();
    return db.prepare(`
      SELECT c.*, g.name as group_name
      FROM characters c
      LEFT JOIN character_groups g ON c.group_id = g.id
      WHERE c.id = ?
    `).get(id);
  });

  ipcMain.handle('characters:create', (e, data) => {
    const db = getDb();
    const result = db.prepare(`
      INSERT INTO characters (language_id, group_id, name, romanization, ipa, char_type,
        diacritic_position, is_uppercase, lowercase_pair_id, sort_order)
      VALUES (@language_id, @group_id, @name, @romanization, @ipa, @char_type,
        @diacritic_position, @is_uppercase, @lowercase_pair_id, @sort_order)
    `).run({
      language_id: data.language_id,
      group_id: data.group_id || null,
      name: data.name || '',
      romanization: data.romanization || '',
      ipa: data.ipa || '',
      char_type: data.char_type || 'letter',
      diacritic_position: data.diacritic_position || null,
      is_uppercase: data.is_uppercase || 0,
      lowercase_pair_id: data.lowercase_pair_id || null,
      sort_order: data.sort_order || 0
    });
    const row = db.prepare('SELECT * FROM characters WHERE id = ?').get(result.lastInsertRowid);
    recordUndo('INSERT', 'characters', row.id, null, row);
    return row;
  });

  ipcMain.handle('characters:update', (e, id, data) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM characters WHERE id = ?').get(id);
    const fields = [];
    const values = { id };
    for (const [key, val] of Object.entries(data)) {
      if (key !== 'id') {
        fields.push(`${key} = @${key}`);
        values[key] = val;
      }
    }
    if (fields.length === 0) return old;
    db.prepare(`UPDATE characters SET ${fields.join(', ')} WHERE id = @id`).run(values);
    const updated = db.prepare('SELECT * FROM characters WHERE id = ?').get(id);
    recordUndo('UPDATE', 'characters', id, old, updated);
    return updated;
  });

  ipcMain.handle('characters:delete', (e, id) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM characters WHERE id = ?').get(id);
    db.prepare('DELETE FROM characters WHERE id = ?').run(id);
    if (old) recordUndo('DELETE', 'characters', id, old, null);
    return { success: true };
  });
}

module.exports = { registerAlphabetHandlers };
