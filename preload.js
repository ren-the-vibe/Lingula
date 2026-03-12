const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
  send: (channel, ...args) => ipcRenderer.send(channel, ...args),
  on: (channel, callback) => {
    const sub = (event, ...args) => callback(...args);
    ipcRenderer.on(channel, sub);
    return () => ipcRenderer.removeListener(channel, sub);
  },
  once: (channel, callback) => {
    ipcRenderer.once(channel, (event, ...args) => callback(...args));
  },

  // Project operations
  project: {
    new: () => ipcRenderer.invoke('project:new'),
    open: (path) => ipcRenderer.invoke('project:open', path),
    save: () => ipcRenderer.invoke('project:save'),
    saveAs: () => ipcRenderer.invoke('project:saveAs'),
    getRecent: () => ipcRenderer.invoke('project:getRecent'),
    getCurrent: () => ipcRenderer.invoke('project:getCurrent')
  },

  // Language operations
  languages: {
    list: () => ipcRenderer.invoke('languages:list'),
    get: (id) => ipcRenderer.invoke('languages:get', id),
    create: (data) => ipcRenderer.invoke('languages:create', data),
    update: (id, data) => ipcRenderer.invoke('languages:update', id, data),
    delete: (id) => ipcRenderer.invoke('languages:delete', id)
  },

  // Character groups
  charGroups: {
    list: (langId) => ipcRenderer.invoke('charGroups:list', langId),
    create: (data) => ipcRenderer.invoke('charGroups:create', data),
    update: (id, data) => ipcRenderer.invoke('charGroups:update', id, data),
    delete: (id) => ipcRenderer.invoke('charGroups:delete', id)
  },

  // Characters
  characters: {
    list: (langId) => ipcRenderer.invoke('characters:list', langId),
    get: (id) => ipcRenderer.invoke('characters:get', id),
    create: (data) => ipcRenderer.invoke('characters:create', data),
    update: (id, data) => ipcRenderer.invoke('characters:update', id, data),
    delete: (id) => ipcRenderer.invoke('characters:delete', id)
  },

  // Fonts
  fonts: {
    list: (langId) => ipcRenderer.invoke('fonts:list', langId),
    get: (id) => ipcRenderer.invoke('fonts:get', id),
    create: (data) => ipcRenderer.invoke('fonts:create', data),
    update: (id, data) => ipcRenderer.invoke('fonts:update', id, data),
    delete: (id) => ipcRenderer.invoke('fonts:delete', id),
    exportTTF: (fontId) => ipcRenderer.invoke('fonts:exportTTF', fontId)
  },

  // Glyphs
  glyphs: {
    get: (fontId, charId) => ipcRenderer.invoke('glyphs:get', fontId, charId),
    upsert: (data) => ipcRenderer.invoke('glyphs:upsert', data),
    listForFont: (fontId) => ipcRenderer.invoke('glyphs:listForFont', fontId)
  },

  // Keyboard layouts
  keyboard: {
    getLayout: (langId) => ipcRenderer.invoke('keyboard:getLayout', langId),
    createLayout: (data) => ipcRenderer.invoke('keyboard:createLayout', data),
    setMapping: (data) => ipcRenderer.invoke('keyboard:setMapping', data),
    removeMapping: (layoutId, keyCode, mods) => ipcRenderer.invoke('keyboard:removeMapping', layoutId, keyCode, mods),
    getMappings: (layoutId) => ipcRenderer.invoke('keyboard:getMappings', layoutId)
  },

  // Parts of speech
  partsOfSpeech: {
    list: (langId) => ipcRenderer.invoke('partsOfSpeech:list', langId),
    create: (data) => ipcRenderer.invoke('partsOfSpeech:create', data),
    update: (id, data) => ipcRenderer.invoke('partsOfSpeech:update', id, data),
    delete: (id) => ipcRenderer.invoke('partsOfSpeech:delete', id)
  },

  // Grammar rules
  grammar: {
    listRules: (langId) => ipcRenderer.invoke('grammar:listRules', langId),
    createRule: (data) => ipcRenderer.invoke('grammar:createRule', data),
    updateRule: (id, data) => ipcRenderer.invoke('grammar:updateRule', id, data),
    deleteRule: (id) => ipcRenderer.invoke('grammar:deleteRule', id),
    listTables: (langId) => ipcRenderer.invoke('grammar:listTables', langId),
    createTable: (data) => ipcRenderer.invoke('grammar:createTable', data),
    updateTable: (id, data) => ipcRenderer.invoke('grammar:updateTable', id, data),
    deleteTable: (id) => ipcRenderer.invoke('grammar:deleteTable', id)
  },

  // Vocabulary
  vocabulary: {
    list: (langId, opts) => ipcRenderer.invoke('vocabulary:list', langId, opts),
    get: (id) => ipcRenderer.invoke('vocabulary:get', id),
    create: (data) => ipcRenderer.invoke('vocabulary:create', data),
    update: (id, data) => ipcRenderer.invoke('vocabulary:update', id, data),
    delete: (id) => ipcRenderer.invoke('vocabulary:delete', id),
    search: (langId, query) => ipcRenderer.invoke('vocabulary:search', langId, query),
    importJSON: (langId, words) => ipcRenderer.invoke('vocabulary:importJSON', langId, words),
    exportJSON: (langId) => ipcRenderer.invoke('vocabulary:exportJSON', langId)
  },

  // Translator
  translator: {
    translate: (data) => ipcRenderer.invoke('translator:translate', data),
    listRules: (srcLangId, tgtLangId) => ipcRenderer.invoke('translator:listRules', srcLangId, tgtLangId),
    createRule: (data) => ipcRenderer.invoke('translator:createRule', data),
    updateRule: (id, data) => ipcRenderer.invoke('translator:updateRule', id, data),
    deleteRule: (id) => ipcRenderer.invoke('translator:deleteRule', id),
    listPhrases: (srcLangId, tgtLangId) => ipcRenderer.invoke('translator:listPhrases', srcLangId, tgtLangId),
    createPhrase: (data) => ipcRenderer.invoke('translator:createPhrase', data),
    updatePhrase: (id, data) => ipcRenderer.invoke('translator:updatePhrase', id, data),
    deletePhrase: (id) => ipcRenderer.invoke('translator:deletePhrase', id)
  },

  // Spell checker
  spellcheck: {
    check: (langId, text) => ipcRenderer.invoke('spellcheck:check', langId, text),
    suggest: (langId, word) => ipcRenderer.invoke('spellcheck:suggest', langId, word)
  }
});
