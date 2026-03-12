const { registerLanguageHandlers } = require('./language-handlers');
const { registerAlphabetHandlers } = require('./alphabet-handlers');
const { registerFontHandlers } = require('./font-handlers');
const { registerKeyboardHandlers } = require('./keyboard-handlers');
const { registerGrammarHandlers } = require('./grammar-handlers');
const { registerVocabularyHandlers } = require('./vocabulary-handlers');
const { registerTranslatorHandlers } = require('./translator-handlers');
const { registerSpellcheckHandlers } = require('./spellcheck-handlers');
const { registerUndoHandlers } = require('./undo-handlers');

function registerAllHandlers() {
  registerLanguageHandlers();
  registerAlphabetHandlers();
  registerFontHandlers();
  registerKeyboardHandlers();
  registerGrammarHandlers();
  registerVocabularyHandlers();
  registerTranslatorHandlers();
  registerSpellcheckHandlers();
  registerUndoHandlers();
}

module.exports = { registerAllHandlers };
