import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { AccessPilotSettings } from "../background/storage";
import { fetchSettings, persistSettings } from "../common/messages";

function Options() {
  const [settings, setSettings] = useState<AccessPilotSettings | null>(null);
  const [status, setStatus] = useState("Loading...");

  useEffect(() => {
    fetchSettings()
      .then((data) => {
        setSettings(data);
        setStatus("Ready");
      })
      .catch((error) => setStatus(error.message));
  }, []);

  const update = (patch: Partial<AccessPilotSettings>) => {
    setSettings((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const persist = async () => {
    if (!settings) {
      return;
    }
    setStatus("Saving...");
    try {
      const saved = await persistSettings(settings);
      setSettings(saved);
      setStatus("Saved");
    } catch (error) {
      setStatus((error as Error).message);
    }
  };

  if (!settings) {
    return <p>{status}</p>;
  }

  return (
    <main style={{ fontFamily: "Segoe UI, sans-serif", maxWidth: 480, margin: "0 auto" }}>
      <h1>AccessPilot Settings</h1>
      <label>OpenAI API key</label>
      <input
        type="password"
        value={settings.apiKey ?? ""}
        onChange={(event) => update({ apiKey: event.target.value })}
        style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #d1d5db" }}
      />
      <label style={{ display: "block", marginTop: 16 }}>Voice locale</label>
      <input
        type="text"
        value={settings.voiceLocale}
        onChange={(event) => update({ voiceLocale: event.target.value })}
      />
      <label style={{ display: "block", marginTop: 16 }}>Verbosity</label>
      <select
        value={settings.verbosity}
        onChange={(event) => update({ verbosity: event.target.value as AccessPilotSettings["verbosity"] })}
      >
        <option value="brief">Brief</option>
        <option value="detailed">Detailed</option>
      </select>
      <button onClick={persist} style={{ display: "block", marginTop: 16 }}>
        Save
      </button>
      <p>{status}</p>
    </main>
  );
}

const container = document.getElementById("root");
if (container) {
  const root = createRoot(container);
  root.render(<Options />);
}