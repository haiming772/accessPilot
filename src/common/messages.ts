import type { AccessPilotSettings } from "../background/storage";
import type { ParseRequest, IntentEnvelope } from "../background/schema";

export type BackgroundMessage =
  | ({ type: "PARSE_INTENT" } & ParseRequest)
  | { type: "GET_SETTINGS" }
  | { type: "SAVE_SETTINGS"; settings: Partial<AccessPilotSettings> };

export type BackgroundResponse<T> = { ok: true; data: T };
export type BackgroundError = { ok: false; error: string };
export type BackgroundReply<T> = BackgroundResponse<T> | BackgroundError;

export async function sendBackgroundMessage<T>(
  message: BackgroundMessage
): Promise<T> {
  const response = (await chrome.runtime.sendMessage(message)) as BackgroundReply<T>;
  if (!response.ok) {
    throw new Error(response.error);
  }
  return response.data;
}

export function parseIntent(payload: ParseRequest): Promise<IntentEnvelope> {
  return sendBackgroundMessage<IntentEnvelope>({
    type: "PARSE_INTENT",
    ...payload
  });
}

export function fetchSettings(): Promise<AccessPilotSettings> {
  return sendBackgroundMessage<AccessPilotSettings>({ type: "GET_SETTINGS" });
}

export function persistSettings(
  settings: Partial<AccessPilotSettings>
): Promise<AccessPilotSettings> {
  return sendBackgroundMessage<AccessPilotSettings>({
    type: "SAVE_SETTINGS",
    settings
  });
}