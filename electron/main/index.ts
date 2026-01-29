import { app, BrowserWindow, ipcMain, shell } from "electron";
import { join } from "path";
import { electronApp, optimizer, is } from "@electron-toolkit/utils";
import { initUpdater, checkForUpdatesOnStartup } from "./updater";
import {
  checkPermissions,
  getStats,
  getTopContacts,
  getMonthlyStats,
  getHourlyStats,
  getDayOfWeekStats,
  getWrappedStats,
  getMostUsedWords,
  getRecentAddresses,
  getSharedLinks,
  getCommitments,
  getPhotosSent,
  getContactMediaStats,
  getLastTexted,
  getTopicDiscussions,
  getRestaurantRecommendations,
  getAttachments,
  getAttachmentStats,
  getLinksWithMeta,
} from "./imessage-db";
import {
  getContacts,
  resolveContact,
  resolveContactStats,
  buildContactLookup,
  clearContactCache,
} from "./contacts-db";
import { DEFAULT_BLOCKLIST, filterBlockedContacts } from "./blocklist";

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    backgroundColor: "#0b0c0e",
    titleBarStyle: "hiddenInset",
    trafficLightPosition: { x: 16, y: 16 },
    vibrancy: "under-window",
    visualEffectState: "active",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.on("ready-to-show", () => {
    mainWindow?.show();
  });

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);
    return { action: "deny" };
  });

  if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId("com.imessage-stats");

  app.on("browser-window-created", (_, window) => {
    optimizer.watchWindowShortcuts(window);
  });

  // IPC Handlers
  ipcMain.handle("check-permissions", checkPermissions);
  ipcMain.handle("get-stats", getStats);
  ipcMain.handle("get-top-contacts", async (_, limit: number) => {
    const contacts = await getTopContacts(limit + DEFAULT_BLOCKLIST.length);
    return filterBlockedContacts(contacts, DEFAULT_BLOCKLIST).slice(0, limit);
  });
  ipcMain.handle("get-monthly-stats", getMonthlyStats);
  ipcMain.handle("get-hourly-stats", getHourlyStats);
  ipcMain.handle("get-day-of-week-stats", getDayOfWeekStats);
  ipcMain.handle("get-wrapped-stats", getWrappedStats);
  ipcMain.handle("get-most-used-words", (_, limit: number) => getMostUsedWords(limit));
  ipcMain.handle("get-recent-addresses", (_, days: number) => getRecentAddresses(days));
  ipcMain.handle("get-shared-links", (_, contact?: string) => getSharedLinks(contact));
  ipcMain.handle("get-commitments", getCommitments);
  ipcMain.handle("get-photos-sent", (_, contact?: string) => getPhotosSent(contact));
  ipcMain.handle("get-contact-media-stats", (_, contact: string) => getContactMediaStats(contact));
  ipcMain.handle("get-last-texted", (_, contact: string) => getLastTexted(contact));
  ipcMain.handle("get-topic-discussions", (_, topic: string) => getTopicDiscussions(topic));
  ipcMain.handle("get-restaurant-recommendations", getRestaurantRecommendations);
  ipcMain.handle("get-attachments", (_, limit?: number, offset?: number) =>
    getAttachments(limit, offset)
  );
  ipcMain.handle("get-attachment-stats", getAttachmentStats);
  ipcMain.handle("get-links-with-meta", (_, limit?: number) => getLinksWithMeta(limit));

  ipcMain.handle("open-system-preferences", () => {
    shell.openExternal("x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles");
  });

  // Contacts handlers
  ipcMain.handle("get-contacts", getContacts);
  ipcMain.handle("resolve-contact", (_, identifier: string) => resolveContact(identifier));
  ipcMain.handle("get-top-contacts-resolved", async (_, limit: number) => {
    const contacts = await getTopContacts(limit + DEFAULT_BLOCKLIST.length);
    const filtered = filterBlockedContacts(contacts, DEFAULT_BLOCKLIST).slice(0, limit);
    return resolveContactStats(filtered);
  });
  ipcMain.handle("get-blocklist", () => DEFAULT_BLOCKLIST);
  ipcMain.handle("build-contact-lookup", buildContactLookup);
  ipcMain.handle("clear-contact-cache", clearContactCache);

  createWindow();

  // Initialize updater after window is created
  if (mainWindow) {
    initUpdater(mainWindow);
    if (!is.dev) {
      checkForUpdatesOnStartup();
    }
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
