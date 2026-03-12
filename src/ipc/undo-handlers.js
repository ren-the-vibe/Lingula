const { ipcMain } = require('electron');
const { getDb } = require('../db/database');

let undoPointer = -1; // Points to current position in undo history

function registerUndoHandlers() {
  ipcMain.handle('undo:perform', () => {
    const db = getDb();
    if (!db) return { success: false, error: 'No database' };

    // Get the most recent non-undone action
    const entries = db.prepare(`
      SELECT * FROM undo_history ORDER BY id DESC LIMIT 50
    `).all();

    if (entries.length === 0) return { success: false, error: 'Nothing to undo' };

    // Find the latest batch or single action to undo
    const latest = entries[0];
    let toUndo = [latest];

    if (latest.batch_id) {
      toUndo = entries.filter(e => e.batch_id === latest.batch_id);
    }

    const tx = db.transaction(() => {
      for (const entry of toUndo) {
        if (entry.action_type === 'INSERT' && entry.new_data) {
          // Undo insert = delete the row
          db.prepare(`DELETE FROM ${entry.table_name} WHERE id = ?`).run(entry.row_id);
        } else if (entry.action_type === 'UPDATE' && entry.old_data) {
          // Undo update = restore old data
          const oldRow = JSON.parse(entry.old_data);
          const fields = [];
          const values = { id: entry.row_id };
          for (const [key, val] of Object.entries(oldRow)) {
            if (key !== 'id') {
              fields.push(`${key} = @${key}`);
              values[key] = val;
            }
          }
          if (fields.length > 0) {
            db.prepare(`UPDATE ${entry.table_name} SET ${fields.join(', ')} WHERE id = @id`).run(values);
          }
        } else if (entry.action_type === 'DELETE' && entry.old_data) {
          // Undo delete = re-insert
          const oldRow = JSON.parse(entry.old_data);
          const cols = Object.keys(oldRow);
          const placeholders = cols.map(c => `@${c}`);
          db.prepare(
            `INSERT OR REPLACE INTO ${entry.table_name} (${cols.join(', ')}) VALUES (${placeholders.join(', ')})`
          ).run(oldRow);
        }

        // Remove the undo entry
        db.prepare('DELETE FROM undo_history WHERE id = ?').run(entry.id);
      }
    });

    tx();
    return { success: true, undone: toUndo.length };
  });

  ipcMain.handle('undo:canUndo', () => {
    const db = getDb();
    if (!db) return false;
    const count = db.prepare('SELECT COUNT(*) as c FROM undo_history').get().c;
    return count > 0;
  });

  ipcMain.handle('undo:clear', () => {
    const db = getDb();
    if (!db) return;
    db.prepare('DELETE FROM undo_history').run();
    return { success: true };
  });
}

module.exports = { registerUndoHandlers };
