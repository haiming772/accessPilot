import type { Intent } from "../background/schema";
import type { IntentEnvelope } from "../background/schema";
import { mountOverlay, type OverlayRenderState, type ActionLogEntry } from "../ui/overlay";
import { SpeechToText } from "../stt/stt";
import { speak, stopSpeaking } from "../tts/tts";
import { parseIntent, fetchSettings } from "../common/messages";
import { executeIntent } from "./executor";

const HOST_ID = "accesspilot-overlay-host";

let overlayState: OverlayRenderState = {
  transcript: "",
  listening: false,
  busy: false,
  status: "Ready",
  supportsVoice: false,
  log: []
};

let overlayBridge: ReturnType<typeof mountOverlay> | null = null;
let stt: SpeechToText | null = null;
let latestTranscript = "";
let pendingIntent: Intent | null = null;
let pendingSummary: string | undefined;
let voiceLocale = "en-US";

function ensureOverlay(): ShadowRoot {
  let host = document.getElementById(HOST_ID);
  if (host) {
    return host.shadowRoot as ShadowRoot;
  }
  host = document.createElement("div");
  host.id = HOST_ID;
  host.setAttribute("aria-hidden", "true");
  const shadow = host.attachShadow({ mode: "open" });
  document.documentElement.appendChild(host);
  return shadow;
}

function setState(patch: Partial<OverlayRenderState>) {
  overlayState = { ...overlayState, ...patch };
  overlayBridge?.update(overlayState);
}

function logAction(message: string, outcome: string) {
  const entry: ActionLogEntry = {
    id: typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : String(Date.now()),
    message,
    outcome,
    createdAt: Date.now()
  };
  const nextLog = [...overlayState.log, entry].slice(-10);
  setState({ log: nextLog });
}

async function handleUtterance(text: string) {
  if (!text.trim()) {
    return;
  }
  setState({ busy: true, status: "Parsing command...", transcript: text });
  try {
    const intentEnvelope = await parseIntent({ utterance: text, pageContext: { url: location.href, title: document.title } });
    processIntent(intentEnvelope);
  } catch (error) {
    const message = (error as Error).message;
    setState({ status: message, busy: false });
    logAction("Intent parse failed", message);
  }
}

function processIntent(envelope: IntentEnvelope) {
  const { intent, requiresConfirmation, summary, disambiguation } = envelope;
  setState({ disambiguation, requiresConfirmation: undefined });
  if (intent.kind === "CONFIRM" && pendingIntent) {
    const next = pendingIntent;
    pendingIntent = null;
    pendingSummary = undefined;
    executeResolvedIntent(next);
    return;
  }
  if (intent.kind === "CANCEL") {
    pendingIntent = null;
    pendingSummary = undefined;
    setState({ requiresConfirmation: undefined, busy: false, status: "Cancelled" });
    speak("Cancelled", voiceLocale);
    return;
  }
  if (disambiguation && disambiguation.length > 0) {
    logAction("Disambiguation", disambiguation.join(", "));
    setState({ busy: false, status: "Need clarification" });
    speak("I need more detail for that action.", voiceLocale);
    return;
  }
  if (requiresConfirmation) {
    pendingIntent = intent;
    pendingSummary = summary ?? "Please confirm";
    setState({
      busy: false,
      requiresConfirmation: { summary: pendingSummary },
      status: "Awaiting confirmation"
    });
    speak(pendingSummary ?? "Confirm before continuing", voiceLocale);
    return;
  }
  executeResolvedIntent(intent);
}

function describeIntent(intent: Intent): string {
  switch (intent.kind) {
    case "CLICK":
    case "NAVIGATE":
      return intent.target;
    case "FILL":
      return `${intent.target} with ${intent.value}`;
    case "FILTER":
      return `${intent.field} -> ${intent.value}`;
    case "READ":
      return intent.target ?? "page";
    case "SCROLL":
      return intent.direction;
    case "SUBMIT":
      return intent.target ?? "form";
    default:
      return intent.kind;
  }
}

async function executeResolvedIntent(intent: Intent) {
  setState({ busy: true, status: `Executing ${intent.kind}` });
  try {
    const result = await executeIntent(intent);
    if (!result.success && result.choices) {
      setState({
        busy: false,
        transcript: "",
        disambiguation: result.choices,
        status: "Multiple matches"
      });
      logAction("Disambiguation", result.choices.join(", "));
      speak("I found multiple matches. Please clarify.", voiceLocale);
      return;
    }
    setState({
      busy: false,
      transcript: "",
      requiresConfirmation: undefined,
      disambiguation: undefined,
      status: result.detail
    });
    logAction(`${intent.kind} ${describeIntent(intent)}`, result.detail);
    speak(result.data ?? result.detail, voiceLocale);
  } catch (error) {
    const message = (error as Error).message;
    setState({ busy: false, status: message });
    logAction("Execution failed", message);
  }
}

function setupHandlers(shadow: ShadowRoot) {
  overlayBridge = mountOverlay(
    shadow,
    overlayState,
    {
      onToggleListening(next) {
        if (!stt || !stt.isSupported()) {
          setState({ supportsVoice: false, status: "Speech recognition unavailable" });
          return;
        }
        if (next) {
          stt.start();
          setState({ listening: true, status: "Listening..." });
        } else {
          stt.stop();
          setState({ listening: false, status: "Processing voice" });
          handleUtterance(latestTranscript);
          latestTranscript = "";
        }
      },
      onSendText(text) {
        handleUtterance(text);
      },
      onConfirm() {
        if (!pendingIntent) {
          return;
        }
        const intent = pendingIntent;
        pendingIntent = null;
        pendingSummary = undefined;
        executeResolvedIntent(intent);
      },
      onCancel() {
        pendingIntent = null;
        pendingSummary = undefined;
        setState({ requiresConfirmation: undefined, status: "Cancelled" });
        stopSpeaking();
      }
    }
  );
}

async function bootstrap() {
  if (window.top !== window.self) {
    return;
  }
  const settings = await fetchSettings();
  voiceLocale = settings.voiceLocale;
  const shadow = ensureOverlay();
  setupHandlers(shadow);
  stt = new SpeechToText(settings.voiceLocale);
  const supportsVoice = stt.isSupported();
  setState({ supportsVoice });
  if (supportsVoice) {
    stt.onTranscript((text) => {
      latestTranscript = text;
      setState({ transcript: text });
    });
  }
}

bootstrap().catch((error) => {
  console.error("AccessPilot init failed", error);
});
