import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import overlayStyles from "./overlay.css?inline";

export interface ActionLogEntry {
  id: string;
  message: string;
  outcome: string;
  createdAt: number;
}

export interface OverlayRenderState {
  transcript: string;
  listening: boolean;
  busy: boolean;
  status: string;
  supportsVoice: boolean;
  log: ActionLogEntry[];
  requiresConfirmation?: { summary: string };
  disambiguation?: string[];
}

export interface OverlayHandlers {
  onToggleListening: (next: boolean) => void;
  onSendText: (text: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

interface OverlayProps extends OverlayRenderState {
  handlers: OverlayHandlers;
}

function Overlay({
  transcript,
  listening,
  busy,
  status,
  supportsVoice,
  log,
  requiresConfirmation,
  disambiguation,
  handlers
}: OverlayProps) {
  const [textInput, setTextInput] = useState("");
  const recentLog = useMemo(() => log.slice(-10), [log]);

  const submitText = () => {
    if (!textInput.trim()) {
      return;
    }
    handlers.onSendText(textInput.trim());
    setTextInput("");
  };

  return (
    <div className="accesspilot-overlay" role="dialog" aria-label="AccessPilot assistant">
      <header className="ap-header">
        <div>
          <span className="ap-title">AccessPilot</span>
          <span className="ap-subtitle">OCBC secure assistant</span>
        </div>
        <span className="ap-status-chip">{busy ? "Processing" : "Ready"}</span>
      </header>

      {(transcript || status) && (
        <div className="ap-transcript">{transcript ? `"${transcript}"` : status}</div>
      )}

      <div className="ap-body">
        <div className="chat-log" aria-live="polite">
          {recentLog.length === 0 ? (
            <div className="chat-bubble system">
              Say "Open statements" or type a command to get started.
            </div>
          ) : (
            recentLog.map((entry) => (
              <div key={entry.id} className="chat-bubble system">
                <strong>{entry.message}</strong>
                <div>{entry.outcome}</div>
                <time>{new Date(entry.createdAt).toLocaleTimeString()}</time>
              </div>
            ))
          )}
        </div>

        {disambiguation && disambiguation.length > 0 && (
          <div className="ap-disambiguation">
            I found a few matches:
            <ul>
              {disambiguation.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {requiresConfirmation && (
          <div className="ap-confirmation" role="alert">
            <strong>Confirmation required</strong>
            <span>{requiresConfirmation.summary}</span>
            <div className="input-row">
              <button
                className="ap-button primary"
                onClick={handlers.onConfirm}
                disabled={busy}
              >
                Confirm
              </button>
              <button
                className="ap-button secondary"
                onClick={handlers.onCancel}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="ap-status-line">
          {supportsVoice
            ? listening
              ? "Listeningâ€¦ tap Stop when you are done."
              : "Use the mic or type below."
            : "Voice input unavailable in this browser. Use the text box."}
        </div>

        <div className="input-block">
          <textarea
            className="ap-textarea"
            rows={3}
            placeholder='e.g. "Filter last month"'
            value={textInput}
            onChange={(event) => setTextInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submitText();
              }
            }}
          />
          <div className="input-row">
            {supportsVoice && (
              <button
                className="ap-button tertiary"
                onClick={() => handlers.onToggleListening(!listening)}
                aria-pressed={listening}
              >
                {listening ? "Stop" : "Speak"}
              </button>
            )}
            <button className="ap-button primary" onClick={submitText} disabled={busy}>
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function mountOverlay(
  shadowRoot: ShadowRoot,
  initialState: OverlayRenderState,
  handlers: OverlayHandlers
) {
  const container = document.createElement("div");
  const style = document.createElement("style");
  style.textContent = overlayStyles;
  shadowRoot.appendChild(style);
  shadowRoot.appendChild(container);
  const root = createRoot(container);

  const render = (state: OverlayRenderState) => {
    root.render(<Overlay {...state} handlers={handlers} />);
  };

  render(initialState);

  return {
    update(state: OverlayRenderState) {
      render(state);
    }
  };
}
