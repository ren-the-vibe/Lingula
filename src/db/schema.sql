-- Lingula Database Schema

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- Languages in this project
CREATE TABLE IF NOT EXISTS languages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  author TEXT DEFAULT '',
  is_conlang INTEGER DEFAULT 1,           -- 0 for natural languages like English
  writing_system_type TEXT DEFAULT 'alphabet',
  -- Types: 'alphabet', 'abjad', 'abugida', 'syllabary', 'logographic', 'mixed'
  word_order TEXT DEFAULT 'SVO',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Character groups (vowels, consonants, tones, diacritics, radicals, etc.)
CREATE TABLE IF NOT EXISTS character_groups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  group_type TEXT DEFAULT 'normal',
  -- Types: 'consonant', 'vowel', 'diacritic', 'tone', 'radical', 'syllable', 'logograph', 'punctuation', 'normal'
  sort_order INTEGER DEFAULT 0
);

-- Individual characters/letters
CREATE TABLE IF NOT EXISTS characters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  group_id INTEGER REFERENCES character_groups(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  romanization TEXT NOT NULL DEFAULT '',
  ipa TEXT DEFAULT '',
  char_type TEXT DEFAULT 'letter',
  -- Types: 'letter', 'diacritic', 'vowel_mark', 'tone_mark', 'radical', 'logograph', 'punctuation'
  -- For diacritics: position relative to base character
  diacritic_position TEXT DEFAULT NULL,
  -- 'above', 'below', 'before', 'after', 'overlay'
  is_uppercase INTEGER DEFAULT 0,
  lowercase_pair_id INTEGER REFERENCES characters(id) ON DELETE SET NULL,
  sort_order INTEGER DEFAULT 0
);

-- Compound characters (for logographic/kanji-like systems: composed of radicals)
CREATE TABLE IF NOT EXISTS compound_characters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  component_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  position_x REAL DEFAULT 0,
  position_y REAL DEFAULT 0,
  scale REAL DEFAULT 1.0,
  sort_order INTEGER DEFAULT 0
);

-- Fonts (multiple per language)
CREATE TABLE IF NOT EXISTS fonts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  editor_mode TEXT NOT NULL DEFAULT 'canvas',  -- 'canvas' or 'vector'
  units_per_em INTEGER DEFAULT 1000,
  ascender INTEGER DEFAULT 800,
  descender INTEGER DEFAULT -200,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Glyphs (one per character per font)
CREATE TABLE IF NOT EXISTS glyphs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  font_id INTEGER NOT NULL REFERENCES fonts(id) ON DELETE CASCADE,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  svg_data TEXT DEFAULT '',
  canvas_data TEXT DEFAULT '',
  path_data TEXT DEFAULT '',       -- opentype.js compatible path commands JSON
  width REAL DEFAULT 64,
  height REAL DEFAULT 64,
  baseline REAL DEFAULT 48,
  advance_width REAL DEFAULT 500,
  lsb REAL DEFAULT 0,              -- left side bearing
  UNIQUE(font_id, character_id)
);

-- Keyboard layouts
CREATE TABLE IF NOT EXISTS keyboard_layouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Default'
);

-- Key mappings
CREATE TABLE IF NOT EXISTS key_mappings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  layout_id INTEGER NOT NULL REFERENCES keyboard_layouts(id) ON DELETE CASCADE,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  key_code TEXT NOT NULL,
  shift INTEGER DEFAULT 0,
  ctrl INTEGER DEFAULT 0,
  alt INTEGER DEFAULT 0,
  UNIQUE(layout_id, key_code, shift, ctrl, alt)
);

-- Parts of speech
CREATE TABLE IF NOT EXISTS parts_of_speech (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  abbreviation TEXT DEFAULT ''
);

-- Grammar rules
CREATE TABLE IF NOT EXISTS grammar_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  rule_data TEXT DEFAULT '{}'
);

-- Inflection tables
CREATE TABLE IF NOT EXISTS inflection_tables (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  part_of_speech_id INTEGER REFERENCES parts_of_speech(id) ON DELETE SET NULL,
  rows_json TEXT DEFAULT '[]',
  cols_json TEXT DEFAULT '[]',
  cells_json TEXT DEFAULT '{}',
  pattern TEXT DEFAULT ''
);

-- Vocabulary / Dictionary
CREATE TABLE IF NOT EXISTS words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  romanization TEXT NOT NULL DEFAULT '',
  ipa TEXT DEFAULT '',
  part_of_speech_id INTEGER REFERENCES parts_of_speech(id) ON DELETE SET NULL,
  definition TEXT NOT NULL DEFAULT '',
  notes TEXT DEFAULT '',
  example_sentence TEXT DEFAULT '',
  example_translation TEXT DEFAULT '',
  tags TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

-- Translation rules (between any two languages in the project)
CREATE TABLE IF NOT EXISTS translation_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  target_language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  rule_type TEXT DEFAULT 'word',
  -- Types: 'word', 'phrase', 'morphological', 'syntactic', 'regex'
  source_pattern TEXT NOT NULL,
  target_pattern TEXT NOT NULL,
  priority INTEGER DEFAULT 0,          -- Higher = checked first
  context TEXT DEFAULT '',             -- Optional context restriction
  notes TEXT DEFAULT '',
  bidirectional INTEGER DEFAULT 0      -- If 1, works in both directions
);

-- Phrase translations (direct mappings)
CREATE TABLE IF NOT EXISTS phrase_translations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  target_language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  source_text TEXT NOT NULL,
  target_text TEXT NOT NULL,
  romanization TEXT DEFAULT '',
  notes TEXT DEFAULT ''
);

-- Translation training data (for ML fallback)
CREATE TABLE IF NOT EXISTS translation_pairs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  target_language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  source_text TEXT NOT NULL,
  target_text TEXT NOT NULL,
  confidence REAL DEFAULT 1.0
);

-- N-gram statistics for ML translation
CREATE TABLE IF NOT EXISTS ngram_stats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  target_language_id INTEGER NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  source_ngram TEXT NOT NULL,
  target_ngram TEXT NOT NULL,
  count INTEGER DEFAULT 1,
  UNIQUE(source_language_id, target_language_id, source_ngram, target_ngram)
);

-- Undo/Redo history
CREATE TABLE IF NOT EXISTS undo_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action_type TEXT NOT NULL,       -- 'INSERT', 'UPDATE', 'DELETE'
  table_name TEXT NOT NULL,
  row_id INTEGER NOT NULL,
  old_data TEXT DEFAULT NULL,      -- JSON of old row data
  new_data TEXT DEFAULT NULL,      -- JSON of new row data
  timestamp TEXT DEFAULT (datetime('now')),
  batch_id TEXT DEFAULT NULL       -- Groups related changes together
);

CREATE INDEX IF NOT EXISTS idx_characters_language ON characters(language_id);
CREATE INDEX IF NOT EXISTS idx_characters_group ON characters(group_id);
CREATE INDEX IF NOT EXISTS idx_glyphs_font ON glyphs(font_id);
CREATE INDEX IF NOT EXISTS idx_glyphs_char ON glyphs(character_id);
CREATE INDEX IF NOT EXISTS idx_words_language ON words(language_id);
CREATE INDEX IF NOT EXISTS idx_words_romanization ON words(romanization);
CREATE INDEX IF NOT EXISTS idx_words_word ON words(word);
CREATE INDEX IF NOT EXISTS idx_translation_rules_pair ON translation_rules(source_language_id, target_language_id);
CREATE INDEX IF NOT EXISTS idx_phrase_translations_pair ON phrase_translations(source_language_id, target_language_id);
CREATE INDEX IF NOT EXISTS idx_ngram_stats_pair ON ngram_stats(source_language_id, target_language_id);
CREATE INDEX IF NOT EXISTS idx_undo_history_batch ON undo_history(batch_id);
