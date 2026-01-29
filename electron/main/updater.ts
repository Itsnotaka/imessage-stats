import { autoUpdater, UpdateInfo } from "electron-updater";
import { BrowserWindow, ipcMain } from "electron";
import { join } from "path";
import { homedir } from "os";

const LOCAL_UPDATE_PATH = join(homedir(), ".imessage-stats-updates");

export interface UpdateStatus {
  status: "checking" | "available" | "not-available" | "downloading" | "downloaded" | "error";
  info?: UpdateInfo;
  progress?: number;
  error?: string;
}

let mainWindow: BrowserWindow | null = null;

export function initUpdater(window: BrowserWindow): void {
  mainWindow = window;

  // Configure for local updates
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  // Use generic provider pointing to local directory
  autoUpdater.setFeedURL({
    provider: "generic",
    url: `file://${LOCAL_UPDATE_PATH}`,
  });

  // Event handlers
  autoUpdater.on("checking-for-update", () => {
    sendStatus({ status: "checking" });
  });

  autoUpdater.on("update-available", (info) => {
    sendStatus({ status: "available", info });
  });

  autoUpdater.on("update-not-available", (info) => {
    sendStatus({ status: "not-available", info });
  });

  autoUpdater.on("download-progress", (progress) => {
    sendStatus({ status: "downloading", progress: progress.percent });
  });

  autoUpdater.on("update-downloaded", (info) => {
    sendStatus({ status: "downloaded", info });
  });

  autoUpdater.on("error", (err) => {
    sendStatus({ status: "error", error: err.message });
  });

  // IPC handlers
  ipcMain.handle("updater:check", async () => {
    try {
      return await autoUpdater.checkForUpdates();
    } catch (err) {
      return { error: (err as Error).message };
    }
  });

  ipcMain.handle("updater:download", async () => {
    try {
      await autoUpdater.downloadUpdate();
      return { success: true };
    } catch (err) {
      return { error: (err as Error).message };
    }
  });

  ipcMain.handle("updater:install", () => {
    autoUpdater.quitAndInstall(false, true);
  });

  ipcMain.handle("updater:get-version", () => {
    return autoUpdater.currentVersion.version;
  });

  ipcMain.handle("updater:get-update-path", () => {
    return LOCAL_UPDATE_PATH;
  });
}

function sendStatus(status: UpdateStatus): void {
  mainWindow?.webContents.send("updater:status", status);
}

export function checkForUpdatesOnStartup(): void {
  // Check for updates 3 seconds after app starts
  setTimeout(() => {
    autoUpdater.checkForUpdates().catch(() => {
      // Silent fail on startup check
    });
  }, 3000);
}
