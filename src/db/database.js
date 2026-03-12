const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

let db = null;

function initDatabase(dbPath) {
  const isMemory = dbPath === ':memory:';
  db = new Database(dbPath);
  db.memory = isMemory;

  // Run schema
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
  db.exec(schema);

  // If new project (no languages), seed with English as default base language
  const count = db.prepare('SELECT COUNT(*) as c FROM languages').get().c;
  if (count === 0) {
    db.prepare(`
      INSERT INTO languages (name, description, is_conlang, writing_system_type)
      VALUES ('English', 'Base reference language', 0, 'alphabet')
    `).run();
  }

  return db;
}

function getDb() {
  return db;
}

function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}

// Undo/redo support helpers
let currentBatchId = null;

function beginUndoBatch() {
  currentBatchId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  return currentBatchId;
}

function endUndoBatch() {
  currentBatchId = null;
}

function recordUndo(actionType, tableName, rowId, oldData, newData) {
  if (!db) return;
  db.prepare(`
    INSERT INTO undo_history (action_type, table_name, row_id, old_data, new_data, batch_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    actionType,
    tableName,
    rowId,
    oldData ? JSON.stringify(oldData) : null,
    newData ? JSON.stringify(newData) : null,
    currentBatchId
  );
}

function getUndoStack(limit = 50) {
  if (!db) return [];
  return db.prepare(`
    SELECT * FROM undo_history ORDER BY id DESC LIMIT ?
  `).all(limit);
}

function clearUndoHistory() {
  if (!db) return;
  db.prepare('DELETE FROM undo_history').run();
}

module.exports = {
  initDatabase,
  getDb,
  closeDatabase,
  beginUndoBatch,
  endUndoBatch,
  recordUndo,
  getUndoStack,
  clearUndoHistory
};
