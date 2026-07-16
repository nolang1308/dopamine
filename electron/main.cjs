const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')
const fs   = require('fs')

const isDev = process.env.NODE_ENV === 'development'

function savePath(slot) {
  return path.join(app.getPath('userData'), `save_${slot}.json`)
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    resizable: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
      devTools: isDev,
    },
  })

  win.setMenuBarVisibility(false)

  if (!isDev) {
    win.webContents.on('devtools-opened', () => {
      win.webContents.closeDevTools()
    })
  }

  win.webContents.on('context-menu', (e) => {
    e.preventDefault()
  })

  win.webContents.on('before-input-event', (event, input) => {
    if (isDev) return
    const blocked =
      input.key === 'F12' ||
      (input.key === 'I' && input.shift && (input.control || input.meta)) ||
      (input.key === 'J' && input.shift && (input.control || input.meta)) ||
      (input.key === 'C' && input.shift && (input.control || input.meta)) ||
      (input.key === 'U' && (input.control || input.meta))
    if (blocked) event.preventDefault()
  })

  if (isDev) {
    win.loadURL('http://localhost:5173')
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

// ── 저장 / 불러오기 IPC ──────────────────────────────────────────────
ipcMain.handle('save-game', (_event, slot, data) => {
  try {
    fs.writeFileSync(savePath(slot), JSON.stringify(data, null, 2), 'utf-8')
    return { ok: true }
  } catch (e) {
    return { ok: false, error: String(e) }
  }
})

// 동기 저장 — beforeunload 핸들러에서 사용 (앱 종료 전 보장)
ipcMain.on('save-game-sync', (event, slot, data) => {
  try {
    fs.writeFileSync(savePath(slot), JSON.stringify(data, null, 2), 'utf-8')
    event.returnValue = { ok: true }
  } catch (e) {
    event.returnValue = { ok: false, error: String(e) }
  }
})

ipcMain.handle('load-game', (_event, slot) => {
  try {
    const p = savePath(slot)
    if (!fs.existsSync(p)) return { ok: true, data: null }
    const raw = fs.readFileSync(p, 'utf-8')
    return { ok: true, data: JSON.parse(raw) }
  } catch (e) {
    return { ok: false, error: String(e) }
  }
})

ipcMain.handle('delete-save', (_event, slot) => {
  try {
    const p = savePath(slot)
    if (fs.existsSync(p)) fs.unlinkSync(p)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: String(e) }
  }
})

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
