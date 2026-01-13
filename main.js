const { app, ipcMain, nativeTheme, Menu, Tray, BrowserWindow } = require('electron')
const path = require('path')

const width = 300
const startingHeight = 60

let win = null
const createWindow = () => {
    win = new BrowserWindow({
        width,
        height: startingHeight,
        show: false,
        frame: false,
        fullscreenable: false,
        resizable: false,
        transparent: true,
        opacity: 1,

        focusable: false,
        alwaysOnTop: true,
        skipTaskbar: true,

        webPreferences: {
            nodeIntegration: true,
            backgroundThrottling: false,
        },
    })

    win.loadFile('index.html')
    win.on('blur', win.hide)
    win.setVisibleOnAllWorkspaces(true)
    app.dock.hide()
}

const toggleWindow = () => {
    if (win.isVisible()) {
        win.hide()
    } else {
        showWindow()
    }
}

const showWindow = () => {
    const position = getWindowPosition()
    win.setPosition(position.x, position.y, false)

    // win.show()
    win.setOpacity(1)
    win.showInactive()
    // win.focus()
    // win.openDevTools({ mode: 'detach' })
}

ipcMain.on('hide-window', () => {
    win.hide()
})

ipcMain.on('change-height', (event, multiplier) => {
    win.setSize(width, startingHeight * multiplier)
})

ipcMain.on('opacity-decrement', (event, fadeTime) => {
    const intervalForFadeTime = 1 / fadeTime
    const opacity = win.getOpacity()
    const newOpacity = Math.max(0, opacity - intervalForFadeTime)

    win.setOpacity(newOpacity)
})

ipcMain.on('opacity-full', () => {
    win.setOpacity(1)
})

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
    }
})

app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) {
        createWindow()
    }
})

let tray = null
app.on('ready', () => {
    const icon = getIconColor(nativeTheme.shouldUseDarkColors)
    tray = new Tray(icon)

    tray.setToolTip('Set brightness')

    const contextMenu = Menu.buildFromTemplate([
        { label: 'Quit', type: 'normal', click: app.quit },
    ])

    tray.on('right-click', () => {
        tray.popUpContextMenu(contextMenu)
    })

    tray.on('click', function (event) {
        toggleWindow()

        if (win.isVisible() && process.defaultApp && event.metaKey) {
            win.openDevTools({ mode: 'detach' })
        }
    })
})

nativeTheme.on('updated', () => {
    const icon = getIconColor(nativeTheme.shouldUseDarkColors)
    tray.setImage(icon)
})

const getIconColor = darkModeEnabled => darkModeEnabled
    ? path.join(__dirname, 'sun-l.png')
    : path.join(__dirname, 'sun-d.png')

const getWindowPosition = () => {
    const windowBounds = win.getBounds()
    const trayBounds = tray.getBounds()

    const x = Math.round(trayBounds.x + (trayBounds.width / 2) - (windowBounds.width / 2))
    const y = Math.round(trayBounds.y + trayBounds.height + 4)

    return { x, y }
}
