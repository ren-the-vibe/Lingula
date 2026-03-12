# Lingula

A Complete Conlang Creation Tool — an Electron desktop application for creating, managing, and using constructed languages.

## Features

### Script & Writing Systems
- **Multiple writing system types**: Alphabet, Abjad (vowels as diacritics), Abugida, Syllabary, Logographic (kanji-like with radicals), and Mixed
- **Custom alphabet editor**: Define characters with name, romanization, IPA transcription, and type (letter, diacritic, vowel mark, tone mark, radical, logograph)
- **Diacritics support**: Characters can be positioned above, below, before, after, or overlaid on base characters
- **Character groups**: Organize characters into consonants, vowels, diacritics, tones, radicals, etc.

### Font System
- **Multiple fonts per language**: Create fonts for different styles (Printed, Handwriting, Noble Script, etc.)
- **Dual editor modes** (selectable per font):
  - **Canvas mode**: Freehand drawing with brush/eraser, variable size, pressure sensitivity, undo/redo
  - **Vector mode**: SVG path editor with bezier curves, control points, drag-to-edit
- **Guidelines**: Baseline, ascender, descender, x-height reference lines
- **TTF/OTF font export**: Export your custom glyphs as actual font files via opentype.js

### Keyboard Mapper
- Map physical keyboard keys (with Shift/Ctrl/Alt modifiers) to custom characters
- Visual QWERTY keyboard display showing current mappings
- Multiple modifier layers

### In-App Text Editor
- Type using custom keyboard mappings with live glyph rendering
- Switch between fonts and languages
- Romanization display below custom script
- Copy as romanized text or plain text
- Integrated spell checking
- Full undo/redo support

### Grammar System
- Parts of speech management
- Grammar rules by category (morphology, syntax, phonology, semantics)
- Inflection/conjugation table editor (spreadsheet-style with customizable rows/columns)

### Dictionary
- Full vocabulary management with word, romanization, IPA, part of speech, definition, notes, examples
- Search across all fields
- Filter by part of speech, sort by any column
- JSON import/export

### Pronunciation
- Phoneme inventory display grouped by character groups
- Full IPA consonant and vowel charts
- Interactive IPA symbol picker with copy-to-clipboard

### Translator
- Cross-language translation between any languages in the project (including English)
- **Multi-level translation engine**:
  1. Phrase-level matching (longest match first)
  2. User-defined translation rules (word, phrase, morphological, syntactic, regex types)
  3. Dictionary lookup
  4. Lightweight n-gram statistical ML fallback
- Romanization display for all translated output
- Confidence scoring per token
- Bidirectional rule support
- Phrase book for idioms and fixed expressions

### Spell Checker
- Dictionary-based checking against your vocabulary
- Levenshtein distance suggestions
- Highlighted error display with suggested corrections

### Project Management
- **Save/Load/Save As** with `.lingula` project files (SQLite-based)
- **Recent files** in File menu
- **Multiple languages per project** (constructed + natural reference languages)
- Full **undo/redo** system (tracked at database level)
- **Dark/light theme** toggle
- Full application menus (File, Edit, View, Help)
- Right-click context menus throughout

## Tech Stack

- **Electron** (desktop application)
- **Vanilla HTML/CSS/JS** (no UI frameworks)
- **SQLite** via better-sqlite3 (local storage)
- **opentype.js** (font generation/export)

## Getting Started

```bash
npm install
npm start
```

## Project Structure

```
main.js              # Electron main process
preload.js           # IPC context bridge
src/
  db/                # Database schema and initialization
  ipc/               # IPC handlers for all features
  utils/             # Utilities (Levenshtein, IPA data)
  menu.js            # Application menu builder
renderer/
  index.html         # App shell
  app.js             # Router and initialization
  components/        # Reusable UI components (sidebar, modal, toast, context menu)
  views/             # Feature views (13 views)
  styles/            # CSS (theming, layout, glyph editor, text editor)
```
