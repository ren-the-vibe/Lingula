const { ipcMain, dialog } = require('electron');
const { getDb, recordUndo } = require('../db/database');
const path = require('path');
const fs = require('fs');

function registerFontHandlers() {
  ipcMain.handle('fonts:list', (e, langId) => {
    const db = getDb();
    return db.prepare('SELECT * FROM fonts WHERE language_id = ? ORDER BY name').all(langId);
  });

  ipcMain.handle('fonts:get', (e, id) => {
    const db = getDb();
    return db.prepare('SELECT * FROM fonts WHERE id = ?').get(id);
  });

  ipcMain.handle('fonts:create', (e, data) => {
    const db = getDb();
    const result = db.prepare(`
      INSERT INTO fonts (language_id, name, description, editor_mode, units_per_em, ascender, descender)
      VALUES (@language_id, @name, @description, @editor_mode, @units_per_em, @ascender, @descender)
    `).run({
      language_id: data.language_id,
      name: data.name || 'New Font',
      description: data.description || '',
      editor_mode: data.editor_mode || 'canvas',
      units_per_em: data.units_per_em || 1000,
      ascender: data.ascender || 800,
      descender: data.descender || -200
    });
    const row = db.prepare('SELECT * FROM fonts WHERE id = ?').get(result.lastInsertRowid);
    recordUndo('INSERT', 'fonts', row.id, null, row);
    return row;
  });

  ipcMain.handle('fonts:update', (e, id, data) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM fonts WHERE id = ?').get(id);
    const fields = [];
    const values = { id };
    for (const [key, val] of Object.entries(data)) {
      if (key !== 'id' && key !== 'created_at') {
        fields.push(`${key} = @${key}`);
        values[key] = val;
      }
    }
    if (fields.length === 0) return old;
    db.prepare(`UPDATE fonts SET ${fields.join(', ')} WHERE id = @id`).run(values);
    const updated = db.prepare('SELECT * FROM fonts WHERE id = ?').get(id);
    recordUndo('UPDATE', 'fonts', id, old, updated);
    return updated;
  });

  ipcMain.handle('fonts:delete', (e, id) => {
    const db = getDb();
    const old = db.prepare('SELECT * FROM fonts WHERE id = ?').get(id);
    db.prepare('DELETE FROM fonts WHERE id = ?').run(id);
    if (old) recordUndo('DELETE', 'fonts', id, old, null);
    return { success: true };
  });

  // Glyph operations
  ipcMain.handle('glyphs:get', (e, fontId, charId) => {
    const db = getDb();
    return db.prepare('SELECT * FROM glyphs WHERE font_id = ? AND character_id = ?').get(fontId, charId);
  });

  ipcMain.handle('glyphs:upsert', (e, data) => {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM glyphs WHERE font_id = ? AND character_id = ?')
      .get(data.font_id, data.character_id);

    if (existing) {
      const old = { ...existing };
      db.prepare(`
        UPDATE glyphs SET svg_data = @svg_data, canvas_data = @canvas_data, path_data = @path_data,
          width = @width, height = @height, baseline = @baseline, advance_width = @advance_width, lsb = @lsb
        WHERE font_id = @font_id AND character_id = @character_id
      `).run({
        font_id: data.font_id,
        character_id: data.character_id,
        svg_data: data.svg_data || '',
        canvas_data: data.canvas_data || '',
        path_data: data.path_data || '',
        width: data.width || 64,
        height: data.height || 64,
        baseline: data.baseline || 48,
        advance_width: data.advance_width || 500,
        lsb: data.lsb || 0
      });
      const updated = db.prepare('SELECT * FROM glyphs WHERE font_id = ? AND character_id = ?')
        .get(data.font_id, data.character_id);
      recordUndo('UPDATE', 'glyphs', existing.id, old, updated);
      return updated;
    } else {
      const result = db.prepare(`
        INSERT INTO glyphs (font_id, character_id, svg_data, canvas_data, path_data,
          width, height, baseline, advance_width, lsb)
        VALUES (@font_id, @character_id, @svg_data, @canvas_data, @path_data,
          @width, @height, @baseline, @advance_width, @lsb)
      `).run({
        font_id: data.font_id,
        character_id: data.character_id,
        svg_data: data.svg_data || '',
        canvas_data: data.canvas_data || '',
        path_data: data.path_data || '',
        width: data.width || 64,
        height: data.height || 64,
        baseline: data.baseline || 48,
        advance_width: data.advance_width || 500,
        lsb: data.lsb || 0
      });
      const row = db.prepare('SELECT * FROM glyphs WHERE id = ?').get(result.lastInsertRowid);
      recordUndo('INSERT', 'glyphs', row.id, null, row);
      return row;
    }
  });

  ipcMain.handle('glyphs:listForFont', (e, fontId) => {
    const db = getDb();
    return db.prepare(`
      SELECT g.*, c.name as char_name, c.romanization, c.ipa
      FROM glyphs g
      JOIN characters c ON g.character_id = c.id
      WHERE g.font_id = ?
      ORDER BY c.sort_order
    `).all(fontId);
  });

  // Export font as TTF/OTF
  ipcMain.handle('fonts:exportTTF', async (e, fontId) => {
    const db = getDb();
    const font = db.prepare('SELECT * FROM fonts WHERE id = ?').get(fontId);
    if (!font) return { error: 'Font not found' };

    const lang = db.prepare('SELECT * FROM languages WHERE id = ?').get(font.language_id);
    const glyphs = db.prepare(`
      SELECT g.*, c.romanization, c.name as char_name
      FROM glyphs g
      JOIN characters c ON g.character_id = c.id
      WHERE g.font_id = ?
    `).all(fontId);

    try {
      const opentype = require('opentype.js');

      // Create notdef glyph
      const notdefPath = new opentype.Path();
      notdefPath.moveTo(100, 0);
      notdefPath.lineTo(100, 700);
      notdefPath.lineTo(500, 700);
      notdefPath.lineTo(500, 0);
      notdefPath.closePath();

      const otGlyphs = [
        new opentype.Glyph({
          name: '.notdef',
          unicode: 0,
          advanceWidth: 650,
          path: notdefPath
        })
      ];

      // Map glyphs to Unicode Private Use Area starting at U+E000
      let unicodeStart = 0xE000;
      const charMap = {};

      for (const g of glyphs) {
        if (!g.path_data && !g.svg_data) continue;

        const glyphPath = new opentype.Path();

        if (g.path_data) {
          // Parse stored path commands
          try {
            const cmds = JSON.parse(g.path_data);
            for (const cmd of cmds) {
              switch (cmd.type) {
                case 'M': glyphPath.moveTo(cmd.x, cmd.y); break;
                case 'L': glyphPath.lineTo(cmd.x, cmd.y); break;
                case 'C': glyphPath.curveTo(cmd.x1, cmd.y1, cmd.x2, cmd.y2, cmd.x, cmd.y); break;
                case 'Q': glyphPath.quadTo(cmd.x1, cmd.y1, cmd.x, cmd.y); break;
                case 'Z': glyphPath.closePath(); break;
              }
            }
          } catch (err) {
            continue;
          }
        } else if (g.svg_data) {
          // Basic SVG path data parsing
          // This handles M, L, C, Q, Z commands
          const d = g.svg_data;
          const commands = d.match(/[MLCQZmlcqz][^MLCQZmlcqz]*/g) || [];
          for (const cmd of commands) {
            const type = cmd[0];
            const nums = cmd.slice(1).trim().split(/[\s,]+/).map(Number);
            switch (type.toUpperCase()) {
              case 'M': glyphPath.moveTo(nums[0], nums[1]); break;
              case 'L': glyphPath.lineTo(nums[0], nums[1]); break;
              case 'C': glyphPath.curveTo(nums[0], nums[1], nums[2], nums[3], nums[4], nums[5]); break;
              case 'Q': glyphPath.quadTo(nums[0], nums[1], nums[2], nums[3]); break;
              case 'Z': glyphPath.closePath(); break;
            }
          }
        }

        const unicode = unicodeStart++;
        charMap[g.character_id] = unicode;

        otGlyphs.push(new opentype.Glyph({
          name: g.char_name || `char_${g.character_id}`,
          unicode: unicode,
          advanceWidth: g.advance_width || 500,
          path: glyphPath
        }));
      }

      const otFont = new opentype.Font({
        familyName: `${lang.name} - ${font.name}`,
        styleName: 'Regular',
        unitsPerEm: font.units_per_em || 1000,
        ascender: font.ascender || 800,
        descender: font.descender || -200,
        glyphs: otGlyphs
      });

      // Ask user where to save
      const result = await dialog.showSaveDialog({
        title: 'Export Font',
        defaultPath: `${lang.name}_${font.name}.otf`,
        filters: [
          { name: 'OpenType Font', extensions: ['otf'] },
          { name: 'TrueType Font', extensions: ['ttf'] }
        ]
      });

      if (result.canceled) return { canceled: true };

      const buffer = otFont.download ? null : Buffer.from(otFont.toArrayBuffer());
      fs.writeFileSync(result.filePath, buffer);

      return { success: true, path: result.filePath, charMap };
    } catch (err) {
      return { error: err.message };
    }
  });
}

module.exports = { registerFontHandlers };
