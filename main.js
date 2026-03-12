const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const path = require('path');
const { initDatabase, getDb, closeDatabase } = require('./src/db/database');
const { registerAllHandlers } = require('./src/ipc/handlers');
const { buildAppMenu } = require('./src/menu');

let mainWindow = null;
let currentProjectPath = null;
const recentFiles = [];
const MAX_RECENT = 10;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'Lingula',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.on('close', (e) => {
    // Could prompt for unsaved changes here
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function getMainWindow() {
  return mainWindow;
}

// --- Project file management ---

function newProject() {
  if (currentProjectPath) {
    closeDatabase();
  }
  currentProjectPath = null;
  initDatabase(':memory:');
  if (mainWindow) {
    mainWindow.setTitle('Lingula — Untitled Project');
    mainWindow.webContents.send('project-changed', { path: null, isNew: true });
  }
  updateMenu();
}

async function openProject(filePath) {
  if (!filePath) {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Open Lingula Project',
      filters: [{ name: 'Lingula Project', extensions: ['lingula'] }],
      properties: ['openFile']
    });
    if (result.canceled || result.filePaths.length === 0) return;
    filePath = result.filePaths[0];
  }
  closeDatabase();
  initDatabase(filePath);
  currentProjectPath = filePath;
  addRecentFile(filePath);
  if (mainWindow) {
    mainWindow.setTitle(`Lingula — ${path.basename(filePath)}`);
    mainWindow.webContents.send('project-changed', { path: filePath, isNew: false });
  }
  updateMenu();
}

async function saveProject() {
  if (!currentProjectPath) {
    return saveProjectAs();
  }
  // Already saving to the file (SQLite writes directly)
  // But if in-memory, we need to copy
  const db = getDb();
  if (db && db.memory) {
    db.backup(currentProjectPath);
  }
  if (mainWindow) {
    mainWindow.webContents.send('project-saved', currentProjectPath);
  }
}

async function saveProjectAs() {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Save Lingula Project',
    filters: [{ name: 'Lingula Project', extensions: ['lingula'] }],
    defaultPath: 'Untitled.lingula'
  });
  if (result.canceled) return;
  const filePath = result.filePath;
  const db = getDb();
  if (db) {
    await db.backup(filePath);
  }
  closeDatabase();
  initDatabase(filePath);
  currentProjectPath = filePath;
  addRecentFile(filePath);
  if (mainWindow) {
    mainWindow.setTitle(`Lingula — ${path.basename(filePath)}`);
    mainWindow.webContents.send('project-saved', filePath);
  }
  updateMenu();
}

function addRecentFile(filePath) {
  const idx = recentFiles.indexOf(filePath);
  if (idx !== -1) recentFiles.splice(idx, 1);
  recentFiles.unshift(filePath);
  if (recentFiles.length > MAX_RECENT) recentFiles.pop();
}

function updateMenu() {
  const menu = buildAppMenu({
    newProject,
    openProject,
    saveProject,
    saveProjectAs,
    recentFiles,
    mainWindow
  });
  Menu.setApplicationMenu(menu);
}

// --- IPC for project ops ---
ipcMain.handle('project:new', () => newProject());
ipcMain.handle('project:open', (e, filePath) => openProject(filePath));
ipcMain.handle('project:save', () => saveProject());
ipcMain.handle('project:saveAs', () => saveProjectAs());
ipcMain.handle('project:getRecent', () => recentFiles);
ipcMain.handle('project:getCurrent', () => currentProjectPath);

// --- App lifecycle ---
app.whenReady().then(() => {
  try {
    // Start with in-memory DB (untitled project)
    initDatabase(':memory:');
  } catch (err) {
    dialog.showErrorBox(
      'Database Error',
      `Failed to initialize the database.\n\n` +
      `This usually means the native module "better-sqlite3" needs to be rebuilt for Electron.\n\n` +
      `Fix: Run the following in your project directory:\n` +
      `  npx electron-rebuild\n\n` +
      `Error: ${err.message}`
    );
    app.quit();
    return;
  }
  registerAllHandlers();
  createWindow();
  updateMenu();
});

app.on('window-all-closed', () => {
  closeDatabase();
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

module.exports = { getMainWindow };
