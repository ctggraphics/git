const { app, BrowserWindow, ipcMain } = require("electron");
// Allow live TV autoplay like Android TV players.
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.commandLine.appendSwitch("ignore-gpu-blocklist");
const path = require("path");
const { fork, spawn } = require("child_process");
const fs = require("fs");

let mainWindow;
let serverProcess;
const PORT = process.env.PORT || "3000";

function startLocalServer() {
  const appRoot = app.getAppPath();
  const serverFile = path.join(appRoot, "dist", "server.cjs");
  serverProcess = fork(serverFile, [], {
    env: {
      ...process.env,
      NODE_ENV: "production",
      PORT,
      APP_ROOT: appRoot,
    },
    stdio: "ignore",
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 1024,
    minHeight: 600,
    title: "AMR TV",
    backgroundColor: "#0d0e12",
    show: false,
    frame: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  setTimeout(() => {
    mainWindow.loadURL(`http://127.0.0.1:${PORT}`);
  }, 1200);

  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.on("maximize", () => mainWindow.webContents.send("window-maximized", true));
  mainWindow.on("unmaximize", () => mainWindow.webContents.send("window-maximized", false));
  mainWindow.on("closed", () => { mainWindow = null; });
}


let mpvProcess = null;

function findMpvExecutable() {
  const candidates = [
    path.join(process.resourcesPath || "", "bin", "mpv", "mpv.exe"),
    path.join(app.getAppPath(), "bin", "mpv", "mpv.exe"),
    path.join(__dirname, "..", "bin", "mpv", "mpv.exe"),
    "mpv.exe"
  ];
  for (const c of candidates) {
    try {
      if (c === "mpv.exe" || fs.existsSync(c)) return c;
    } catch (_) {}
  }
  return "mpv.exe";
}

function normalizePlayableUrl(inputUrl) {
  if (!inputUrl) return "";
  const raw = String(inputUrl).trim();
  if (raw.startsWith("/")) return `http://127.0.0.1:${PORT}${raw}`;
  return raw;
}

ipcMain.handle("native-play", async (_event, payload = {}) => {
  const url = normalizePlayableUrl(payload.url);
  const title = payload.title || "AMR TV";
  if (!url) return { ok: false, error: "Stream URL missing" };

  try {
    if (mpvProcess && !mpvProcess.killed) {
      try { mpvProcess.kill(); } catch (_) {}
    }

    const mpv = findMpvExecutable();
    const args = [
      "--force-window=yes",
      "--title=" + title,
      "--ontop",
      "--geometry=960x540+80+80",
      "--user-agent=Mozilla/5.0 (Linux; Android 10; AMR TV) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36",
      "--http-header-fields=Authorization: Bearer 7806f8ccfb2d19f29c9c5b4287666894999216035e90366026d34c15c450f5b2",
      "--http-header-fields=X-API-Key: 7806f8ccfb2d19f29c9c5b4287666894999216035e90366026d34c15c450f5b2",
      "--http-header-fields=Token: 7806f8ccfb2d19f29c9c5b4287666894999216035e90366026d34c15c450f5b2",
      url
    ];

    mpvProcess = spawn(mpv, args, { windowsHide: false, stdio: "ignore" });
    mpvProcess.on("exit", () => { mpvProcess = null; });
    return { ok: true, player: mpv, url };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
});

ipcMain.handle("native-stop", async () => {
  try {
    if (mpvProcess && !mpvProcess.killed) mpvProcess.kill();
    mpvProcess = null;
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
});

ipcMain.on("window-minimize", () => mainWindow && mainWindow.minimize());
ipcMain.on("window-maximize", () => {
  if (!mainWindow) return;
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
});
ipcMain.on("window-close", () => mainWindow && mainWindow.close());

ipcMain.handle("get-hardware-id", async () => {
  const os = require("os");
  const crypto = require("crypto");
  const raw = `${os.hostname()}-${os.platform()}-${os.arch()}-${os.userInfo().username}`;
  return "WIN-" + crypto.createHash("sha256").update(raw).digest("hex").slice(0, 24).toUpperCase();
});

app.whenReady().then(() => {
  startLocalServer();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("before-quit", () => {
  if (mpvProcess && !mpvProcess.killed) mpvProcess.kill();
  if (serverProcess) serverProcess.kill();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
