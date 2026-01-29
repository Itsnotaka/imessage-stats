import { contextBridge, ipcRenderer } from "electron";

export type ElectronAPI = typeof electronAPI;

const electronAPI = {
  // Permissions
  checkPermissions: () => ipcRenderer.invoke("check-permissions"),
  getStats: () => ipcRenderer.invoke("get-stats"),
  getTopContacts: (limit: number) => ipcRenderer.invoke("get-top-contacts", limit),
  getMonthlyStats: () => ipcRenderer.invoke("get-monthly-stats"),
  getHourlyStats: () => ipcRenderer.invoke("get-hourly-stats"),
  getDayOfWeekStats: () => ipcRenderer.invoke("get-day-of-week-stats"),
  getWrappedStats: () => ipcRenderer.invoke("get-wrapped-stats"),
  getMostUsedWords: (limit: number) => ipcRenderer.invoke("get-most-used-words", limit),
  getRecentAddresses: (days: number) => ipcRenderer.invoke("get-recent-addresses", days),
  getSharedLinks: (contact?: string) => ipcRenderer.invoke("get-shared-links", contact),
  getCommitments: () => ipcRenderer.invoke("get-commitments"),
  getPhotosSent: (contact?: string) => ipcRenderer.invoke("get-photos-sent", contact),
  getContactMediaStats: (contact: string) => ipcRenderer.invoke("get-contact-media-stats", contact),
  getLastTexted: (contact: string) => ipcRenderer.invoke("get-last-texted", contact),
  getTopicDiscussions: (topic: string) => ipcRenderer.invoke("get-topic-discussions", topic),
  getRestaurantRecommendations: () => ipcRenderer.invoke("get-restaurant-recommendations"),
  getAttachments: (limit?: number, offset?: number) =>
    ipcRenderer.invoke("get-attachments", limit, offset),
  getAttachmentStats: () => ipcRenderer.invoke("get-attachment-stats"),
  getLinksWithMeta: (limit?: number) => ipcRenderer.invoke("get-links-with-meta", limit),
  openSystemPreferences: () => ipcRenderer.invoke("open-system-preferences"),
  // Contacts
  getContacts: () => ipcRenderer.invoke("get-contacts"),
  resolveContact: (identifier: string) => ipcRenderer.invoke("resolve-contact", identifier),
  getTopContactsResolved: (limit: number) => ipcRenderer.invoke("get-top-contacts-resolved", limit),
  getBlocklist: () => ipcRenderer.invoke("get-blocklist"),
  buildContactLookup: () => ipcRenderer.invoke("build-contact-lookup"),
  clearContactCache: () => ipcRenderer.invoke("clear-contact-cache"),
  // Updater
  updater: {
    check: () => ipcRenderer.invoke("updater:check"),
    download: () => ipcRenderer.invoke("updater:download"),
    install: () => ipcRenderer.invoke("updater:install"),
    getVersion: () => ipcRenderer.invoke("updater:get-version"),
    getUpdatePath: () => ipcRenderer.invoke("updater:get-update-path"),
    openUpdateFolder: () => ipcRenderer.invoke("updater:open-update-folder"),
    onStatus: (callback: (status: unknown) => void) => {
      const handler = (_: unknown, status: unknown) => callback(status);
      ipcRenderer.on("updater:status", handler);
      return () => ipcRenderer.removeListener("updater:status", handler);
    },
  },
};

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld("electron", electronAPI);
  } catch (error) {
    console.error(error);
  }
} else {
  // @ts-ignore
  window.electron = electronAPI;
}
