import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { fetchSettings, persistSettings } from "../common/messages";

function Popup() {
  const [apiKey, setApiKey] = useState("");
  const [status, setStatus] = useState("Loading settings...");

  useEffect(() => {
    fetchSettings()
      .then((data) => {
        setApiKey(data.apiKey ?? "");
        setStatus("Ready");
      })
      .catch((error) => setStatus(error.message));
  }, []);

  const handleSave = async () => {
    try {
      setStatus("Saving...");
      await persistSettings({ apiKey });
      setStatus("Saved");
    } catch (error) {
      setStatus((error as Error).message);
    }
  };

  return (
    <div style={{ fontFamily: "Segoe UI, sans-serif", minWidth: 280 }}>
      <h1 style={{ fontSize: 18 }}>AccessPilot</h1>
      <label style={{ display: "block", marginBottom: 4 }}>OpenAI API Key</label>
      <input
        type="password"
        value={apiKey}
        onChange={(event) => setApiKey(event.target.value)}
        placeholder="sk-..."
        style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #d1d5db" }}
      />
      <button onClick={handleSave} style={{ marginTop: 12, width: "100%" }}>
        Save
      </button>
      <p style={{ fontSize: 12, color: "#555" }}>{status}</p>
      <button onClick={() => chrome.runtime.openOptionsPage?.()} style={{ width: "100%" }}>
        Open options
      </button>
    </div>
  );
}

const container = document.getElementById("root");
if (container) {
  const root = createRoot(container);
  root.render(<Popup />);
}
