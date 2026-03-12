// Help system — per-page documentation accessible via ? button
const HelpSystem = {
  topics: {
    'home': {
      title: 'Dashboard',
      content: `
        <h4>Overview</h4>
        <p>The Dashboard is your home screen for managing languages and project files.</p>

        <h4>Creating Languages</h4>
        <ul>
          <li><strong>+ New Conlang</strong> — Create a new constructed language. You'll be taken to the language settings to configure it.</li>
          <li><strong>+ Add Natural Language</strong> — Add a reference language (e.g., English, French) for translation.</li>
        </ul>

        <h4>Language Cards</h4>
        <p>Each language card shows its name, writing system type, and word order. Click <strong>Open</strong> to select it and start editing, or right-click for a context menu with more options.</p>

        <h4>Project Actions</h4>
        <ul>
          <li><strong>Save/Save As</strong> — Save the current project to a <code>.lingula</code> file.</li>
          <li><strong>Open</strong> — Load an existing project file.</li>
          <li><strong>New Project</strong> — Start a fresh project (unsaved changes will be lost).</li>
        </ul>

        <h4>Keyboard Shortcuts</h4>
        <ul>
          <li><kbd>Ctrl+S</kbd> — Save project</li>
          <li><kbd>Ctrl+N</kbd> — New project</li>
          <li><kbd>Ctrl+O</kbd> — Open project</li>
        </ul>
      `
    },

    'language-settings': {
      title: 'Language Settings',
      content: `
        <h4>Overview</h4>
        <p>Configure the basic properties of your language.</p>

        <h4>Fields</h4>
        <ul>
          <li><strong>Name</strong> — The display name of your language.</li>
          <li><strong>Author</strong> — Optional creator attribution.</li>
          <li><strong>Description</strong> — A brief description of the language.</li>
        </ul>

        <h4>Writing System Types</h4>
        <ul>
          <li><strong>Alphabet</strong> — Each character = one phoneme (like Latin, Cyrillic).</li>
          <li><strong>Abjad</strong> — Consonants are full letters; vowels are optional diacritics (like Arabic, Hebrew).</li>
          <li><strong>Abugida</strong> — Consonants carry inherent vowels, modified by marks (like Devanagari).</li>
          <li><strong>Syllabary</strong> — Each character = one syllable (like Japanese Hiragana).</li>
          <li><strong>Logographic</strong> — Characters represent words/morphemes, built from radicals (like Chinese).</li>
          <li><strong>Mixed</strong> — Combination of multiple types.</li>
        </ul>
        <p>The writing system type determines which character types and group types are available in the Alphabet section.</p>

        <h4>Word Order</h4>
        <p>Choose the default sentence structure: SVO (Subject-Verb-Object like English), SOV (like Japanese), VSO (like Arabic), or Free word order.</p>
      `
    },

    'alphabet': {
      title: 'Alphabet',
      content: `
        <h4>Overview</h4>
        <p>Define all the characters (letters, diacritics, etc.) in your writing system.</p>

        <h4>Character Groups</h4>
        <p>Organize characters into groups like "Consonants", "Vowels", "Diacritics", etc. Click <strong>+ Group</strong> to create one.</p>

        <h4>Characters</h4>
        <p>Each character has:</p>
        <ul>
          <li><strong>Name</strong> — A descriptive name (e.g., "Alpha", "Ba").</li>
          <li><strong>Romanization</strong> — How it's written in Latin letters (e.g., "a", "ba").</li>
          <li><strong>IPA</strong> — International Phonetic Alphabet transcription. Use the Pronunciation page's IPA picker to find symbols.</li>
          <li><strong>Type</strong> — Varies by writing system: letter, vowel_mark, diacritic, tone_mark, radical, logograph, punctuation.</li>
          <li><strong>Diacritic Position</strong> — For abjad/abugida systems: above, below, before, after, or overlay.</li>
        </ul>

        <h4>Tips</h4>
        <ul>
          <li>Create groups first, then add characters to them.</li>
          <li>Characters added here will appear in the Fonts page for glyph drawing, and in the Keyboard Mapper for key assignment.</li>
          <li>Right-click any character row for quick actions.</li>
        </ul>
      `
    },

    'fonts': {
      title: 'Fonts',
      content: `
        <h4>Overview</h4>
        <p>Create multiple fonts per language, each with a different visual style. Each font has its own set of glyph drawings for every character.</p>

        <h4>Creating a Font</h4>
        <p>Click <strong>+ New Font</strong> and choose:</p>
        <ul>
          <li><strong>Name</strong> — e.g., "Printed", "Handwriting", "Noble Script".</li>
          <li><strong>Editor Mode</strong>:
            <ul>
              <li><strong>Canvas</strong> — Freehand drawing. Best for organic, hand-drawn styles. Supports drawing tablets with pressure sensitivity.</li>
              <li><strong>Vector</strong> — SVG path editor with bezier curves. Best for precise, geometric designs.</li>
            </ul>
          </li>
          <li><strong>Metrics</strong> — Units Per Em, Ascender, Descender affect font export.</li>
        </ul>

        <h4>Glyph Grid</h4>
        <p>Shows all characters with their drawn glyphs (or a placeholder). Click any cell to open the glyph editor for that character.</p>

        <h4>Font Export</h4>
        <p>Click <strong>Export TTF/OTF</strong> to generate an actual font file you can install on your system and use in other applications. Characters are mapped to Unicode Private Use Area (U+E000+).</p>
      `
    },

    'glyph-editor-canvas': {
      title: 'Canvas Glyph Editor',
      content: `
        <h4>Overview</h4>
        <p>Freehand drawing editor for creating glyph shapes. Supports mouse and drawing tablets.</p>

        <h4>Tools</h4>
        <ul>
          <li><strong>Brush</strong> — Draw strokes. Adjust size and color.</li>
          <li><strong>Eraser</strong> — Remove parts of your drawing.</li>
        </ul>

        <h4>Drawing Tablet Support</h4>
        <ul>
          <li><strong>Pressure sensitivity</strong> — Enable/disable with the "Pressure" checkbox. When enabled, pressing harder makes thicker lines.</li>
          <li>Tablet pen and mouse are tracked independently — switching between them won't cause phantom lines.</li>
          <li>The input device type is shown below the canvas.</li>
        </ul>

        <h4>Guidelines</h4>
        <ul>
          <li><span style="color: #e94560;">Red</span> — Baseline (where letters sit)</li>
          <li><span style="color: #60a5fa;">Blue</span> — Ascender/Descender lines</li>
          <li><span style="color: #fbbf24;">Yellow</span> — x-height (top of lowercase)</li>
        </ul>

        <h4>Keyboard Shortcuts</h4>
        <ul>
          <li><kbd>Ctrl+Z</kbd> — Undo</li>
          <li><kbd>Ctrl+Y</kbd> — Redo</li>
        </ul>

        <h4>Saving</h4>
        <p>Click <strong>Save Glyph</strong> to store your drawing. Adjust <strong>Advance Width</strong> (character spacing) and <strong>Baseline</strong> in the sidebar.</p>
      `
    },

    'glyph-editor-vector': {
      title: 'Vector Glyph Editor',
      content: `
        <h4>Overview</h4>
        <p>SVG path editor for creating precise glyph shapes with bezier curves.</p>

        <h4>Tools</h4>
        <ul>
          <li><strong>Pen</strong> — Click to add line points. Hold <kbd>Shift</kbd> and click to add curve points.</li>
          <li><strong>Select</strong> — Click a point to select it, then drag to move. Drag handles to adjust curves.</li>
          <li><strong>Delete Point</strong> — Click a point to remove it.</li>
        </ul>

        <h4>Path Actions</h4>
        <ul>
          <li><strong>Close Path</strong> — Connects the last point back to the first.</li>
          <li><strong>New Path</strong> — Starts a new sub-path (for shapes with holes or separate parts).</li>
        </ul>

        <h4>Keyboard Shortcuts</h4>
        <ul>
          <li><kbd>Ctrl+Z</kbd> — Undo</li>
          <li><kbd>Ctrl+Y</kbd> — Redo</li>
          <li><kbd>Delete</kbd> — Delete selected point</li>
        </ul>

        <h4>Path Data</h4>
        <p>The SVG path data is shown in the sidebar. This is the actual data used for font export.</p>
      `
    },

    'keyboard': {
      title: 'Keyboard Mapper',
      content: `
        <h4>Overview</h4>
        <p>Map physical keyboard keys to your custom characters. These mappings are used in the Text Editor for typing.</p>

        <h4>How to Map Keys</h4>
        <ol>
          <li>Select a modifier layer (Normal, Shift, Ctrl, Alt) to choose which modifier combination you're mapping.</li>
          <li>Click a key on the visual keyboard to select it.</li>
          <li>In the "Assign Character" panel, click <strong>Assign</strong> next to the character you want.</li>
        </ol>

        <h4>Modifier Layers</h4>
        <p>Each key can have different characters for different modifier combinations. For example, "A" could type one character normally, and a different character with Shift held.</p>

        <h4>Removing Mappings</h4>
        <p>Use the <strong>Remove</strong> button in the Current Mappings table, or right-click a key on the virtual keyboard.</p>
      `
    },

    'pronunciation': {
      title: 'Pronunciation',
      content: `
        <h4>Overview</h4>
        <p>View your language's phoneme inventory and access IPA reference charts.</p>

        <h4>Tabs</h4>
        <ul>
          <li><strong>Phoneme Inventory</strong> — Shows all your characters grouped by type, with their IPA values.</li>
          <li><strong>IPA Chart</strong> — Full International Phonetic Alphabet consonant and vowel charts for reference.</li>
          <li><strong>IPA Picker</strong> — Click IPA symbols to build a string, then copy it. Useful for setting character IPA values in the Alphabet page.</li>
        </ul>

        <h4>Workflow</h4>
        <ol>
          <li>Use the IPA Picker to find the correct IPA symbol for a sound.</li>
          <li>Copy it to your clipboard.</li>
          <li>Go to Alphabet and paste it into the IPA field when editing a character.</li>
        </ol>
      `
    },

    'grammar': {
      title: 'Grammar',
      content: `
        <h4>Overview</h4>
        <p>Define the grammatical structure of your language.</p>

        <h4>Parts of Speech</h4>
        <p>Define categories like Noun, Verb, Adjective, etc. These are used when adding words to the Dictionary and for inflection tables.</p>

        <h4>Grammar Rules</h4>
        <p>Document rules organized by category:</p>
        <ul>
          <li><strong>Morphology</strong> — Word formation (prefixes, suffixes, infixes).</li>
          <li><strong>Syntax</strong> — Sentence structure and word order.</li>
          <li><strong>Phonology</strong> — Sound rules and patterns.</li>
          <li><strong>Semantics</strong> — Meaning relationships.</li>
        </ul>
        <p>Use the Rule Data JSON field for structured pattern definitions.</p>

        <h4>Inflection Tables</h4>
        <p>Create conjugation/declension tables (like verb conjugation or noun cases). Define rows (e.g., "1st Person, 2nd Person, 3rd Person") and columns (e.g., "Singular, Plural"), then fill in the forms.</p>
      `
    },

    'vocabulary': {
      title: 'Dictionary',
      content: `
        <h4>Overview</h4>
        <p>Manage your language's complete vocabulary.</p>

        <h4>Adding Words</h4>
        <p>Click <strong>+ Add Word</strong> and fill in:</p>
        <ul>
          <li><strong>Word</strong> — The word in your custom script.</li>
          <li><strong>Romanization</strong> — Latin letter representation (used by spell checker and translator).</li>
          <li><strong>IPA</strong> — Pronunciation.</li>
          <li><strong>Part of Speech</strong> — Grammatical category (define these in Grammar first).</li>
          <li><strong>Definition</strong> — Meaning in your base language.</li>
          <li><strong>Example sentence/translation</strong> — Usage examples.</li>
        </ul>

        <h4>Search & Filter</h4>
        <p>Search across all fields (word, romanization, IPA, definition). Filter by part of speech. Click column headers to sort.</p>

        <h4>Import/Export</h4>
        <ul>
          <li><strong>Import</strong> — Load words from a JSON file (array of word objects).</li>
          <li><strong>Export</strong> — Download all words as a JSON file for backup or sharing.</li>
        </ul>
      `
    },

    'text-editor': {
      title: 'Text Editor',
      content: `
        <h4>Overview</h4>
        <p>Type in your constructed language using keyboard mappings, with live glyph rendering.</p>

        <h4>Typing</h4>
        <p>Click the editor area to focus it, then type. Keys you mapped in the Keyboard Mapper will produce the corresponding character glyphs. Unmapped keys type normally.</p>

        <h4>Toolbar</h4>
        <ul>
          <li><strong>Language/Font</strong> — Switch between languages and fonts on the fly.</li>
          <li><strong>Clear</strong> — Erase all text.</li>
          <li><strong>Copy Romanized</strong> — Copy the romanization of your text.</li>
          <li><strong>Copy as Text</strong> — Copy the visible text content.</li>
          <li><strong>Spell Check</strong> — Toggle spell checking (misspelled words are highlighted).</li>
        </ul>

        <h4>Romanization Display</h4>
        <p>Below the main editor area, you'll see the romanized version of everything you type.</p>

        <h4>Keyboard Shortcuts</h4>
        <ul>
          <li><kbd>Ctrl+Z</kbd> — Undo</li>
          <li><kbd>Ctrl+Y</kbd> / <kbd>Ctrl+Shift+Z</kbd> — Redo</li>
          <li><kbd>Backspace</kbd> — Delete last character</li>
        </ul>
      `
    },

    'translator': {
      title: 'Translator',
      content: `
        <h4>Overview</h4>
        <p>Translate between any languages in your project, including natural reference languages like English.</p>

        <h4>Translation</h4>
        <ol>
          <li>Select source and target languages from the dropdowns.</li>
          <li>Enter text in the left pane.</li>
          <li>Click <strong>Translate</strong>.</li>
        </ol>
        <p>The swap button (&harr;) exchanges source and target languages.</p>

        <h4>How Translation Works</h4>
        <p>The translator uses a multi-level approach:</p>
        <ol>
          <li><strong>Phrase matching</strong> — Checks the Phrase Book for exact phrase translations (longest match first).</li>
          <li><strong>Translation Rules</strong> — Applies user-defined rules: word, phrase, morphological, syntactic, or regex patterns.</li>
          <li><strong>Dictionary lookup</strong> — Falls back to word-by-word dictionary translation.</li>
          <li><strong>N-gram statistics</strong> — Lightweight statistical fallback for unknown words.</li>
        </ol>

        <h4>Translation Rules</h4>
        <p>Define custom rules in the "Translation Rules" tab:</p>
        <ul>
          <li><strong>Word</strong> — Simple word-to-word replacements.</li>
          <li><strong>Phrase</strong> — Multi-word patterns.</li>
          <li><strong>Morphological</strong> — Prefix/suffix/infix transformations.</li>
          <li><strong>Syntactic</strong> — Word order and structural changes.</li>
          <li><strong>Regex</strong> — Regular expression patterns for advanced matching.</li>
        </ul>
        <p>Rules with higher priority are checked first. Bidirectional rules work in both directions.</p>

        <h4>Phrase Book</h4>
        <p>Add fixed translations for idioms, greetings, and common expressions that shouldn't be translated word-by-word.</p>
      `
    },

    'spellchecker': {
      title: 'Spell Checker',
      content: `
        <h4>Overview</h4>
        <p>Check text against your dictionary to find misspelled or unknown words.</p>

        <h4>How to Use</h4>
        <ol>
          <li>Enter romanized text in the text area.</li>
          <li>Click <strong>Check Spelling</strong>.</li>
          <li>Words not found in your dictionary are highlighted as potential errors.</li>
          <li>Suggestions are shown based on Levenshtein distance (edit distance) — the most similar dictionary words.</li>
        </ol>

        <h4>Tips</h4>
        <ul>
          <li>The spell checker works with <strong>romanized</strong> text (not custom script).</li>
          <li>Add words to your Dictionary first — only words in the dictionary are considered "correct".</li>
          <li>Spell checking is also available in the Text Editor via the "Spell Check" toggle.</li>
        </ul>
      `
    }
  },

  show(topicId) {
    const topic = this.topics[topicId];
    if (!topic) {
      Modal.show('Help', '<p>No help available for this page.</p>', {
        buttons: [{ label: 'Close', action: 'close', class: 'btn-primary', onClick: () => Modal.hide() }]
      });
      return;
    }

    Modal.show(`Help: ${topic.title}`, `
      <div style="max-height: 60vh; overflow-y: auto; line-height: 1.7;">
        ${topic.content}
      </div>
    `, {
      buttons: [{ label: 'Close', action: 'close', class: 'btn-primary', onClick: () => Modal.hide() }]
    });
  }
};
