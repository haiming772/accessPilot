import { requestIntent } from "./api";
import { getSettings, setSettings } from "./storage";
import { parseRequestSchema } from "./schema";
import type { BackgroundMessage } from "../common/messages";

chrome.runtime.onMessage.addListener((message: BackgroundMessage, _sender, sendResponse) => {
  if (!message || typeof message !== "object" || !("type" in message)) {
    return;
  }

  (async () => {
    switch (message.type) {
      case "PARSE_INTENT": {
        const settings = await getSettings();
        if (!settings.apiKey) {
          throw new Error("API key not configured");
        }
        const payload = parseRequestSchema.parse({
          utterance: message.utterance,
          pageContext: message.pageContext
        });
        const intent = await requestIntent(settings.apiKey, payload);
        return intent;
      }
      case "GET_SETTINGS": {
        return getSettings();
      }
      case "SAVE_SETTINGS": {
        await setSettings(message.settings);
        return getSettings();
      }
      default:
        throw new Error(`Unknown message type: ${message.type}`);
    }
  })()
    .then((result) => sendResponse({ ok: true, data: result }))
    .catch((error: Error) => sendResponse({ ok: false, error: error.message }));

  return true;
});
