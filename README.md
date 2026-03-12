# Lingula

A Complete Conlang Creation Tool — an Electron desktop application for creating, managing, and using constructed languages.

## Getting Started

```bash
npm install
npm start
```

If you encounter a `NODE_MODULE_VERSION` mismatch error, run:

```bash
npx electron-rebuild
npm start
```

## User Guide

### Dashboard

The Dashboard is your starting point. From here you can:

- **Create a new conlang** — Click "+ New Conlang", enter a name, and you'll be taken to Language Settings to configure it.
- **Add a natural language** — Click "+ Add Natural Language" to add reference languages (like English, French, etc.) for use with the Translator.
- **Manage languages** — Each language card shows its writing system type and word order. Click "Open" to select a language and start working on it.
- **Project actions** — Save, Save As, Open, or create a New Project. Projects are stored as `.lingula` files (SQLite databases).

**Keyboard shortcuts:**
- `Ctrl+S` — Save project
- `Ctrl+N` — New project
- `Ctrl+O` — Open project
- `Ctrl+Shift+D` — Toggle dark/light theme

---

### Language Settings

Configure the basic properties of your constructed language:

- **Name** — The display name of your language.
- **Author** — Optional creator attribution.
- **Description** — A brief description of the language.

**Writing System Type** — This determines which character types are available:

| Type | Description | Examples |
|------|-------------|----------|
| **Alphabet** | Each character represents one phoneme | Latin, Cyrillic, Greek |
| **Abjad** | Consonants are full letters; vowels are optional diacritics | Arabic, Hebrew |
| **Abugida** | Consonants carry inherent vowels, modified by diacritic marks | Devanagari, Thai, Tibetan |
| **Syllabary** | Each character represents one syllable | Japanese Hiragana/Katakana |
| **Logographic** | Characters represent words or morphemes, built from radicals | Chinese, Japanese Kanji |
| **Mixed** | Combination of multiple writing system types | Japanese (mixed) |

**Word Order** — Choose the default sentence structure: SVO (like English), SOV (like Japanese), VSO (like Arabic), VOS, OSV, OVS, or Free.

---

### Alphabet

Define all the characters in your writing system. This is the foundation — characters you create here are used throughout the app (fonts, keyboard, dictionary, etc.).

**Character Groups:**
Organize characters into groups like "Consonants", "Vowels", "Diacritics", etc. Click "+ Group" to create one and choose a group type.

**Characters:**
Each character has:
- **Name** — A descriptive name (e.g., "Alpha", "Ba", "Shin").
- **Romanization** — How it's written in Latin letters (e.g., "a", "ba", "sh"). This is used by the spell checker, translator, and text editor.
- **IPA** — International Phonetic Alphabet transcription. Use the Pronunciation page's IPA Picker to find the right symbol.
- **Type** — Varies by writing system:
  - *Alphabet*: letter, punctuation
  - *Abjad*: letter, vowel_mark, diacritic, punctuation
  - *Abugida*: letter, vowel_mark, diacritic, tone_mark, punctuation
  - *Syllabary*: letter, punctuation
  - *Logographic*: logograph, radical, punctuation
  - *Mixed*: all types available
- **Diacritic Position** — For abjad/abugida: above, below, before, after, or overlay.

**Tips:**
- Create groups first, then add characters to them.
- Right-click any character row for quick edit/delete actions.

---

### Fonts

Create multiple fonts per language, each with a different visual style.

**Creating a Font:**
1. Click "+ New Font".
2. Choose a name (e.g., "Printed", "Handwriting", "Noble Script").
3. Select an editor mode:
   - **Canvas** — Freehand drawing with brush/eraser. Best for organic, hand-drawn styles. Supports drawing tablets with pressure sensitivity.
   - **Vector** — SVG path editor with bezier curves. Best for precise, geometric designs.
4. Set font metrics (Units Per Em, Ascender, Descender) — these affect font export.

**Glyph Grid:**
Shows all characters with their drawn glyphs (or a placeholder). Click any cell to open the glyph editor for that character.

**Font Export:**
Click "Export TTF/OTF" to generate an actual font file. Characters are mapped to Unicode Private Use Area (U+E000+). Install the exported font on your system to use your script in any application.

---

### Canvas Glyph Editor

Freehand drawing editor for creating glyph shapes.

**Tools:**
- **Brush** — Draw strokes. Adjust size (1-30px) and color.
- **Eraser** — Remove parts of your drawing.

**Drawing Tablet Support:**
- **Pressure sensitivity** — Toggle with the "Pressure" checkbox. When enabled, pressing harder makes thicker strokes.
- Tablet pen and mouse are tracked independently — switching input devices won't cause phantom lines.
- The active input device is shown below the canvas.

**Guidelines:**
- Red line — Baseline (where letters sit)
- Blue lines — Ascender and descender limits
- Yellow line — x-height (top of lowercase letters)
- Toggle guidelines and grid in the sidebar.

**Metrics:**
- **Advance Width** — How much horizontal space the character takes (affects spacing in text).
- **Baseline** — Vertical position where the character sits.

**Shortcuts:** `Ctrl+Z` Undo, `Ctrl+Y` Redo.

---

### Vector Glyph Editor

SVG path editor for precise glyph design.

**Tools:**
- **Pen** — Click to add straight-line points. Hold `Shift` and click to add curve (bezier) points.
- **Select** — Click a point to select it, drag to move. When a curve point is selected, drag the control handles to adjust the curve shape.
- **Delete Point** — Click any point to remove it.

**Path Actions:**
- **Close Path** — Connects the last point back to the first (creates a closed shape).
- **New Path** — Starts a new sub-path for shapes with holes or separate parts.

**Sidebar:**
- View and copy the SVG path data.
- Adjust advance width and baseline metrics.

**Shortcuts:** `Ctrl+Z` Undo, `Ctrl+Y` Redo, `Delete` key removes selected point.

---

### Keyboard Mapper

Map physical keyboard keys to your custom characters. These mappings are used in the Text Editor.

**How to Map Keys:**
1. Select a modifier layer: **Normal**, **Shift**, **Ctrl**, or **Alt** (or combinations).
2. Click a key on the visual QWERTY keyboard to select it.
3. In the "Assign Character" panel below, click **Assign** next to the character you want for that key.

**Modifier Layers:**
Each key can have different characters for different modifier states. For example:
- `A` → character 1
- `Shift+A` → character 2
- `Alt+A` → character 3

**Removing Mappings:**
Click "Remove" in the Current Mappings table, or right-click a key on the virtual keyboard.

---

### Pronunciation

View your phoneme inventory and access IPA reference tools.

**Tabs:**
- **Phoneme Inventory** — Shows all your characters organized by group, with their IPA transcriptions.
- **IPA Chart** — Full International Phonetic Alphabet consonant chart (by place and manner of articulation) and vowel chart (by height and backness).
- **IPA Picker** — Click IPA symbols to build a string, then copy it to the clipboard. Categories include consonants, vowels, diacritics, tones, and suprasegmentals.

**Workflow for adding IPA to characters:**
1. Go to the IPA Picker tab.
2. Click the symbols you need.
3. Click "Copy" to copy them.
4. Go to Alphabet, edit a character, and paste into the IPA field.

---

### Grammar

Define the grammatical structure of your language.

**Parts of Speech:**
Create categories like Noun, Verb, Adjective, Adverb, etc. with optional abbreviations. These are used when adding words to the Dictionary and for inflection tables.

**Grammar Rules:**
Document rules organized by category:
- **Morphology** — Word formation rules (prefixes, suffixes, infixes, reduplication).
- **Syntax** — Sentence structure and word order rules.
- **Phonology** — Sound change rules and phonotactic constraints.
- **Semantics** — Meaning relationships and categorization.
- **Pragmatics** — Usage context rules.

Each rule has a name, description, and optional Rule Data field (JSON) for structured pattern definitions.

**Inflection Tables:**
Create conjugation and declension tables. Define:
- **Rows** — e.g., "1st Person, 2nd Person, 3rd Person" (comma-separated).
- **Columns** — e.g., "Singular, Plural" (comma-separated).
- **Cells** — Fill in the inflected forms in the generated grid.
- **Pattern** — Optional affix pattern template (e.g., `{root}+{suffix}`).

---

### Dictionary

Manage your language's complete vocabulary.

**Adding Words:**
Click "+ Add Word" and fill in:
- **Word** — The word in your custom script (optional).
- **Romanization** — Latin letter representation. This is the primary lookup key used by the spell checker and translator.
- **IPA** — Pronunciation transcription.
- **Part of Speech** — Select from categories defined in Grammar.
- **Definition** — Meaning in your base language.
- **Notes** — Additional information.
- **Example sentence/translation** — Usage examples.
- **Tags** — Comma-separated tags for categorization.

**Search & Filter:**
- Type in the search box to search across all fields (word, romanization, IPA, definition).
- Use the part of speech dropdown to filter.
- Click column headers to sort ascending/descending.

**Import/Export:**
- **Import** — Load words from a JSON file. Expected format: array of word objects with `romanization`, `definition`, and optionally `word`, `ipa`, `notes`, etc.
- **Export** — Download all words as a JSON file for backup or sharing.

---

### Text Editor

Type in your constructed language with live glyph rendering.

**How to Use:**
1. Click the editor area to focus it.
2. Type — keys you mapped in the Keyboard Mapper produce the corresponding character glyphs. Unmapped keys type normally.
3. The romanized version of your text appears below.

**Toolbar:**
- **Language** — Switch between constructed languages.
- **Font** — Switch between fonts to see different visual styles.
- **Clear** — Erase all text (with confirmation).
- **Copy Romanized** — Copy the romanization of your text to clipboard.
- **Copy as Text** — Copy the visible text content.
- **Spell Check** — Toggle spell checking. Misspelled words (not in your dictionary) are highlighted.

**Shortcuts:**
- `Ctrl+Z` — Undo
- `Ctrl+Y` / `Ctrl+Shift+Z` — Redo
- `Backspace` — Delete last character
- `Enter` — New line
- `Space` — Space

---

### Translator

Translate between any languages in your project, including natural reference languages like English.

**Translation:**
1. Select source and target languages from the dropdowns.
2. Enter text in the left pane.
3. Click "Translate".
4. Use the swap button to exchange source and target.

**How Translation Works (multi-level):**
1. **Phrase matching** — Checks the Phrase Book for exact phrase translations (longest match first).
2. **Translation Rules** — Applies user-defined rules with priority ordering.
3. **Dictionary lookup** — Falls back to word-by-word dictionary translation.
4. **N-gram statistics** — Lightweight statistical fallback for unknown words.

Results show each translated token with a confidence score and color-coded type (phrase, rule, dictionary, unknown).

**Translation Rules:**
Define custom rules in the "Translation Rules" tab:
- **Word** — Simple word-to-word replacements.
- **Phrase** — Multi-word pattern replacements.
- **Morphological** — Prefix/suffix/infix transformations.
- **Syntactic** — Word order and structural changes.
- **Regex** — Regular expression patterns for advanced matching.

Rules with higher **priority** are checked first. Enable **Bidirectional** for rules that work in both directions.

**Phrase Book:**
Add fixed translations for idioms, greetings, and common expressions that shouldn't be translated word-by-word.

---

### Spell Checker

Check romanized text against your dictionary to find misspelled or unknown words.

**How to Use:**
1. Enter romanized text in the text area.
2. Click "Check Spelling".
3. Words not found in your dictionary are highlighted as potential errors.
4. Suggestions are shown based on Levenshtein distance — the most similar dictionary words within 2 edits.

**Tips:**
- The spell checker works with **romanized text** (not custom script characters).
- Make sure to add words to your Dictionary first — only dictionary words are considered "correct".
- Spell checking is also available in the Text Editor via the "Spell Check" toggle.

---

### Help Buttons

Every page has a **?** button in the top-right corner. Click it to open context-sensitive help for that specific page.

---

## Features Summary

### Script & Writing Systems
- **Multiple writing system types**: Alphabet, Abjad, Abugida, Syllabary, Logographic, and Mixed
- **Custom alphabet editor**: Define characters with name, romanization, IPA, and type
- **Diacritics support**: Characters positioned above, below, before, after, or overlaid
- **Character groups**: Organize into consonants, vowels, diacritics, tones, radicals, etc.

### Font System
- **Multiple fonts per language**: Create fonts for different styles
- **Dual editor modes** (selectable per font):
  - **Canvas mode**: Freehand drawing with brush/eraser, variable size, pressure sensitivity, undo/redo
  - **Vector mode**: SVG path editor with bezier curves, control points, drag-to-edit
- **Drawing tablet support**: Pressure sensitivity, proper pen/mouse separation, coalesced events for smooth strokes
- **Guidelines**: Baseline, ascender, descender, x-height reference lines
- **TTF/OTF font export**: Export custom glyphs as actual font files via opentype.js

### Keyboard Mapper
- Map physical keys (with Shift/Ctrl/Alt modifiers) to custom characters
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
- Grammar rules by category (morphology, syntax, phonology, semantics, pragmatics)
- Inflection/conjugation table editor (spreadsheet-style)

### Dictionary
- Full vocabulary management with all fields
- Search across all fields, filter by part of speech, sort by any column
- JSON import/export

### Pronunciation
- Phoneme inventory display grouped by character groups
- Full IPA consonant and vowel charts
- Interactive IPA symbol picker with copy-to-clipboard

### Translator
- Cross-language translation between any project languages (including English)
- Multi-level engine: phrases, rules, dictionary, n-gram statistics
- Multiple rule types: word, phrase, morphological, syntactic, regex
- Bidirectional rules, priority ordering, confidence scoring
- Phrase book for idioms and fixed expressions

### Spell Checker
- Dictionary-based checking against your vocabulary
- Levenshtein distance suggestions (top closest matches)
- Highlighted error display with suggested corrections

### Project Management
- **Save/Load/Save As** with `.lingula` project files (SQLite-based)
- **Recent files** in File menu
- **Multiple languages per project** (constructed + natural reference)
- Full **undo/redo** system
- **Dark/light theme** toggle (`Ctrl+Shift+D`)
- Full application menus (File, Edit, View, Help)
- Right-click context menus throughout
- Per-page help system (? buttons)

## Tech Stack

- **Electron** (desktop application)
- **Vanilla HTML/CSS/JS** (no UI frameworks)
- **SQLite** via better-sqlite3 (local storage)
- **opentype.js** (font generation/export)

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
  components/        # Reusable UI components (sidebar, modal, toast, context menu, help)
  views/             # Feature views (13 views + 2 glyph editors)
  styles/            # CSS (theming, layout, glyph editor, text editor)
```

## License

MIT
