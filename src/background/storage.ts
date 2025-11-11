export interface AccessPilotSettings {
  apiKey?: string;
  voiceLocale: string;
  verbosity: "brief" | "detailed";
}

const STORAGE_KEY = "accesspilot.settings";

async function readSettings(): Promise<AccessPilotSettings> {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEY], (result) => {
      const raw = (result[STORAGE_KEY] ?? {}) as AccessPilotSettings;
      resolve({ voiceLocale: "en-US", verbosity: "brief", ...raw });
    });
  });
}

export async function getSettings(): Promise<AccessPilotSettings> {
  return readSettings();
}

export async function setSettings(settings: Partial<AccessPilotSettings>): Promise<void> {
  const existing = await readSettings();
  const next = { ...existing, ...settings } satisfies AccessPilotSettings;
  await new Promise<void>((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEY]: next }, () => resolve());
  });
}

export async function clearSettings(): Promise<void> {
  await new Promise<void>((resolve) => {
    chrome.storage.local.remove([STORAGE_KEY], () => resolve());
  });
}