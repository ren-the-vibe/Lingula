const { ipcMain } = require('electron');
const { getDb, recordUndo } = require('../db/database');

function registerKeyboardHandlers() {
  ipcMain.handle('keyboard:getLayout', (e, langId) => {
    const db = getDb();
    let layout = db.prepare('SELECT * FROM keyboard_layouts WHERE language_id = ? LIMIT 1').get(langId);
    if (!layout) {
      const result = db.prepare(
        'INSERT INTO keyboard_layouts (language_id, name) VALUES (?, ?)'
      ).run(langId, 'Default');
      layout = db.prepare('SELECT * FROM keyboard_layouts WHERE id = ?').get(result.lastInsertRowid);
    }
    return layout;
  });

  ipcMain.handle('keyboard:createLayout', (e, data) => {
    const db = getDb();
    const result = db.prepare(
      'INSERT INTO keyboard_layouts (language_id, name) VALUES (@language_id, @name)'
    ).run({ language_id: data.language_id, name: data.name || 'Layout' });
    return db.prepare('SELECT * FROM keyboard_layouts WHERE id = ?').get(result.lastInsertRowid);
  });

  ipcMain.handle('keyboard:setMapping', (e, data) => {
    const db = getDb();
    // Remove existing mapping for this key combo
    db.prepare(`
      DELETE FROM key_mappings
      WHERE layout_id = @layout_id AND key_code = @key_code
        AND shift = @shift AND ctrl = @ctrl AND alt = @alt
    `).run({
      layout_id: data.layout_id,
      key_code: data.key_code,
      shift: data.shift || 0,
      ctrl: data.ctrl || 0,
      alt: data.alt || 0
    });

    const result = db.prepare(`
      INSERT INTO key_mappings (layout_id, character_id, key_code, shift, ctrl, alt)
      VALUES (@layout_id, @character_id, @key_code, @shift, @ctrl, @alt)
    `).run({
      layout_id: data.layout_id,
      character_id: data.character_id,
      key_code: data.key_code,
      shift: data.shift || 0,
      ctrl: data.ctrl || 0,
      alt: data.alt || 0
    });

    return db.prepare('SELECT * FROM key_mappings WHERE id = ?').get(result.lastInsertRowid);
  });

  ipcMain.handle('keyboard:removeMapping', (e, layoutId, keyCode, mods) => {
    const db = getDb();
    db.prepare(`
      DELETE FROM key_mappings
      WHERE layout_id = ? AND key_code = ? AND shift = ? AND ctrl = ? AND alt = ?
    `).run(layoutId, keyCode, mods.shift || 0, mods.ctrl || 0, mods.alt || 0);
    return { success: true };
  });

  ipcMain.handle('keyboard:getMappings', (e, layoutId) => {
    const db = getDb();
    return db.prepare(`
      SELECT km.*, c.name as char_name, c.romanization, c.ipa
      FROM key_mappings km
      JOIN characters c ON km.character_id = c.id
      WHERE km.layout_id = ?
      ORDER BY km.key_code
    `).all(layoutId);
  });
}

module.exports = { registerKeyboardHandlers };
