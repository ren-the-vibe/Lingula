const { Menu, app } = require('electron');

function buildAppMenu({ newProject, openProject, saveProject, saveProjectAs, recentFiles, mainWindow }) {
  const recentSubmenu = recentFiles.length > 0
    ? recentFiles.map(f => ({
        label: f,
        click: () => openProject(f)
      }))
    : [{ label: 'No Recent Files', enabled: false }];

  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'New Project', accelerator: 'CmdOrCtrl+N', click: () => newProject() },
        { label: 'Open Project...', accelerator: 'CmdOrCtrl+O', click: () => openProject() },
        { label: 'Open Recent', submenu: recentSubmenu },
        { type: 'separator' },
        { label: 'Save', accelerator: 'CmdOrCtrl+S', click: () => saveProject() },
        { label: 'Save As...', accelerator: 'CmdOrCtrl+Shift+S', click: () => saveProjectAs() },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        {
          label: 'Undo',
          accelerator: 'CmdOrCtrl+Z',
          click: () => { if (mainWindow) mainWindow.webContents.send('menu:undo'); }
        },
        {
          label: 'Redo',
          accelerator: 'CmdOrCtrl+Shift+Z',
          click: () => { if (mainWindow) mainWindow.webContents.send('menu:redo'); }
        },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Toggle Dark Mode',
          accelerator: 'CmdOrCtrl+Shift+D',
          click: () => { if (mainWindow) mainWindow.webContents.send('menu:toggleTheme'); }
        },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { role: 'resetZoom' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About Lingula',
          click: () => {
            const { dialog } = require('electron');
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About Lingula',
              message: 'Lingula — A Complete Conlang Creation Tool',
              detail: [
                'Version 1.0.0',
                '',
                'Create, manage, and use constructed languages with a full suite of tools:',
                '',
                '- Alphabet & Writing Systems: Define characters for alphabets, abjads, abugidas, syllabaries, logographic, and mixed systems with IPA transcription and diacritics support.',
                '- Font System: Draw custom glyphs with freehand canvas (with tablet pressure sensitivity) or vector SVG editors. Export as TTF/OTF font files.',
                '- Keyboard Mapper: Map physical keys to custom characters with Shift/Ctrl/Alt modifier layers.',
                '- Text Editor: Type in your language with live glyph rendering, romanization display, and integrated spell checking.',
                '- Grammar: Define parts of speech, grammar rules (morphology, syntax, phonology), and inflection/conjugation tables.',
                '- Dictionary: Full vocabulary management with search, filter, sort, and JSON import/export.',
                '- Pronunciation: Phoneme inventory, full IPA charts, and an interactive IPA symbol picker.',
                '- Translator: Multi-level translation engine with phrase matching, custom rules, dictionary lookup, and n-gram statistics.',
                '- Spell Checker: Dictionary-based checking with Levenshtein distance suggestions.',
                '- Project Management: Save/load .lingula files, multiple languages per project, undo/redo, dark/light theme.',
                '',
                'Click the ? button on any page for context-sensitive help.',
                '',
                'Tech: Electron + Vanilla JS + SQLite + opentype.js',
                'License: MIT'
              ].join('\n')
            });
          }
        }
      ]
    }
  ];

  // macOS app menu
  if (process.platform === 'darwin') {
    template.unshift({
      label: app.getName(),
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    });
  }

  return Menu.buildFromTemplate(template);
}

module.exports = { buildAppMenu };
