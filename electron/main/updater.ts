import { app, BrowserWindow, ipcMain, shell } from "electron";
import { join } from "path";
import { homedir } from "os";
import { existsSync, readFileSync, copyFileSync, mkdirSync } from "fs";
import { execSync } from "child_process";

const LOCAL_UPDATE_PATH = join(homedir(), ".imessage-stats-updates");
const LATEST_YML = "latest-mac.yml";

export interface UpdateInfo {
  version: string;
  files: { url: string; sha512: string; size: number }[];
  path: string;
  releaseDate: string;
}

export interface UpdateStatus {
  status: "idle" | "checking" | "available" | "not-available" | "downloading" | "downloaded" | "error";
  info?: { version: string };
  progress?: number;
  error?: string;
}

let mainWindow: BrowserWindow | null = null;
let availableUpdate: UpdateInfo | null = null;

function getCurrentVersion(): string {
  return app.getVersion();
}

function parseYaml(content: string): UpdateInfo | null {
  try {
    const lines = content.split("\n");
    const info: Partial<UpdateInfo> = { files: [] };

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("version:")) {
        info.version = trimmed.replace("version:", "").trim();
      } else if (trimmed.startsWith("path:")) {
        info.path = trimmed.replace("path:", "").trim();
      } else if (trimmed.startsWith("releaseDate:")) {
        info.releaseDate = trimmed.replace("releaseDate:", "").trim().replace(/['"]/g, "");
      } else if (trimmed.startsWith("- url:")) {
        info.files?.push({
          url: trimmed.replace("- url:", "").trim(),
          sha512: "",
          size: 0,
        });
      }
    }

    if (info.version && info.path) {
      return info as UpdateInfo;
    }
    return null;
  } catch {
    return null;
  }
}

function compareVersions(v1: string, v2: string): number {
  const parts1 = v1.split(".").map(Number);
  const parts2 = v2.split(".").map(Number);

  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const p1 = parts1[i] || 0;
    const p2 = parts2[i] || 0;
    if (p1 > p2) return 1;
    if (p1 < p2) return -1;
  }
  return 0;
}

async function checkForLocalUpdate(): Promise<UpdateInfo | null> {
  const ymlPath = join(LOCAL_UPDATE_PATH, LATEST_YML);

  if (!existsSync(ymlPath)) {
    return null;
  }

  try {
    const content = readFileSync(ymlPath, "utf-8");
    const info = parseYaml(content);

    if (!info) return null;

    const currentVersion = getCurrentVersion();
    if (compareVersions(info.version, currentVersion) > 0) {
      // Check if the update file exists
      const updateFile = join(LOCAL_UPDATE_PATH, info.path);
      if (existsSync(updateFile)) {
        return info;
      }
    }

    return null;
  } catch {
    return null;
  }
}

async function installUpdate(): Promise<void> {
  if (!availableUpdate) return;

  const zipPath = join(LOCAL_UPDATE_PATH, availableUpdate.path);
  if (!existsSync(zipPath)) {
    throw new Error("Update file not found");
  }

  // Extract and replace the app
  const appPath = app.getPath("exe").replace(/MacOS\/.*$/, "");
  const tempDir = join(LOCAL_UPDATE_PATH, "temp-update");

  try {
    // Create temp directory
    mkdirSync(tempDir, { recursive: true });

    // Unzip the update
    execSync(`unzip -o "${zipPath}" -d "${tempDir}"`, { stdio: "ignore" });

    // Find the .app bundle in the extracted files
    const extractedApp = join(tempDir, "iMessage Stats.app");

    if (existsSync(extractedApp)) {
      // Use shell to open the new app after quit
      const script = `
        sleep 2
        rm -rf "${appPath}"
        cp -R "${extractedApp}" "${appPath.replace(/\/[^/]+\.app\/?$/, "")}"
        open "${appPath}"
        rm -rf "${tempDir}"
      `;

      // Write script to temp file and execute
      const scriptPath = join(LOCAL_UPDATE_PATH, "update.sh");
      require("fs").writeFileSync(scriptPath, script);
      execSync(`chmod +x "${scriptPath}"`);

      // Launch script in background and quit
      require("child_process").spawn("bash", [scriptPath], {
        detached: true,
        stdio: "ignore",
      });

      app.quit();
    }
  } catch (error) {
    // Cleanup on error
    try {
      execSync(`rm -rf "${tempDir}"`, { stdio: "ignore" });
    } catch {
      // Ignore cleanup errors
    }
    throw error;
  }
}

function sendStatus(status: UpdateStatus): void {
  mainWindow?.webContents.send("updater:status", status);
}

export function initUpdater(window: BrowserWindow): void {
  mainWindow = window;

  // Ensure update directory exists
  mkdirSync(LOCAL_UPDATE_PATH, { recursive: true });

  // IPC handlers
  ipcMain.handle("updater:check", async () => {
    try {
      sendStatus({ status: "checking" });

      const update = await checkForLocalUpdate();
      availableUpdate = update;

      if (update) {
        sendStatus({ status: "available", info: { version: update.version } });
        return { updateAvailable: true, version: update.version };
      } else {
        sendStatus({ status: "not-available" });
        return { updateAvailable: false };
      }
    } catch (err) {
      const error = (err as Error).message;
      sendStatus({ status: "error", error });
      return { error };
    }
  });

  ipcMain.handle("updater:download", async () => {
    // For local updates, the file is already there
    // Just verify it exists
    if (availableUpdate) {
      const updateFile = join(LOCAL_UPDATE_PATH, availableUpdate.path);
      if (existsSync(updateFile)) {
        sendStatus({ status: "downloaded", info: { version: availableUpdate.version } });
        return { success: true };
      }
    }
    return { error: "Update file not found" };
  });

  ipcMain.handle("updater:install", async () => {
    try {
      await installUpdate();
      return { success: true };
    } catch (err) {
      return { error: (err as Error).message };
    }
  });

  ipcMain.handle("updater:get-version", () => {
    return getCurrentVersion();
  });

  ipcMain.handle("updater:get-update-path", () => {
    return LOCAL_UPDATE_PATH;
  });

  ipcMain.handle("updater:open-update-folder", () => {
    shell.openPath(LOCAL_UPDATE_PATH);
  });
}

export function checkForUpdatesOnStartup(): void {
  // Check for updates 3 seconds after app starts
  setTimeout(async () => {
    try {
      const update = await checkForLocalUpdate();
      availableUpdate = update;
      if (update) {
        sendStatus({ status: "available", info: { version: update.version } });
      }
    } catch {
      // Silent fail on startup check
    }
  }, 3000);
}
