/* ================================================================ */
/*  iFreeCloud Pro - Electron Main Process                         */
/* ================================================================ */

const { app, BrowserWindow, screen } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow;
let serverProcess;

function startServer() {
    const serverPath = path.join(__dirname, 'server.js');
    serverProcess = spawn('node', [serverPath], {
        cwd: __dirname,
        stdio: 'pipe',
        env: { ...process.env, PORT: '3000' }
    });

    serverProcess.stdout.on('data', (data) => {
        console.log(`[Server] ${data}`);
    });

    serverProcess.stderr.on('data', (data) => {
        console.error(`[Server Error] ${data}`);
    });

    return new Promise((resolve) => {
        setTimeout(resolve, 2000);
    });
}

function createWindow() {
    const { width, height } = screen.getPrimaryDisplay().workAreaSize;

    mainWindow = new BrowserWindow({
        width: Math.min(1280, width - 100),
        height: Math.min(800, height - 100),
        minWidth: 900,
        minHeight: 600,
        title: 'iFreeCloud Pro',
        icon: path.join(__dirname, '..', 'frontend', 'assets', 'icon.png'),
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            devTools: false
        },
        frame: true,
        backgroundColor: '#0f0f12',
        show: false
    });

    mainWindow.loadURL('http://localhost:3000');

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        mainWindow.setTitle('iFreeCloud Pro');
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(async () => {
    await startServer();
    createWindow();
});

app.on('window-all-closed', () => {
    if (serverProcess) {
        serverProcess.kill();
    }
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (mainWindow === null) {
        createWindow();
    }
});

app.on('before-quit', () => {
    if (serverProcess) {
        serverProcess.kill();
    }
});