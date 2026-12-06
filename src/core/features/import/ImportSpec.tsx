import React, { useState } from "react";
import { FileCode2, Upload } from "lucide-react";
import { parseSpec } from "../../lib/api";
import { CodeEditor, Modal } from "../../components";
import type { Notify, OpenApiDocument } from "../../types";

export function ImportSpec({
  onImport,
  onClose,
  notify,
}: {
  onImport: (spec: OpenApiDocument, source: string, text: string) => void;
  onClose: () => void;
  notify: Notify;
}) {
  const [tab, setTab] = useState("URL");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  async function importValue(source: string, text?: string) {
    setBusy(true);
    try {
      let specText = text;
      if (specText === undefined) {
        const url = new URL(source, location.href);
        if (!["http:", "https:"].includes(url.protocol))
          throw new Error(
            "Only HTTP and HTTPS specification URLs are supported.",
          );
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        specText = await response.text();
        source = url.href;
      }
      onImport(parseSpec(specText), source, specText);
      onClose();
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="Import collection" onClose={onClose}>
      <div className="subtabs" role="tablist" aria-label="Import source">
        {["URL", "File", "Paste", "Examples"].map((name) => (
          <button
            role="tab"
            aria-selected={tab === name}
            key={name}
            onClick={() => {
              setTab(name);
              setValue("");
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="import-content">
        {tab === "URL" && (
          <label>
            Specification URL
            <input
              type="url"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="https://api.example.com/openapi.json"
            />
          </label>
        )}
        {tab === "File" && (
          <label className="file-import">
            <Upload size={26} />
            <span>OpenAPI JSON or YAML</span>
            <input
              aria-label="Specification file"
              type="file"
              accept=".json,.yaml,.yml"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (file)
                  await importValue(`file:${file.name}`, await file.text());
              }}
            />
          </label>
        )}
        {tab === "Paste" && (
          <CodeEditor
            label="Specification content"
            value={value}
            onChange={setValue}
          />
        )}
        {tab === "Examples" && (
          <div className="example-list">
            {[
              ["swagger.json", "Sample API"],
              ["sample-specs/interactive-api.json", "Interactive API"],
              [
                "sample-specs/test-security-swagger.json",
                "Authentication schemes",
              ],
            ].map(([url, name]) => (
              <button
                key={url}
                disabled={busy}
                onClick={() => importValue(url)}
              >
                <FileCode2 size={20} />
                {name}
              </button>
            ))}
          </div>
        )}
        {["URL", "Paste"].includes(tab) && (
          <button
            className="primary"
            disabled={busy || !value.trim()}
            onClick={() =>
              importValue(
                tab === "URL" ? value.trim() : "pasted-spec",
                tab === "Paste" ? value : undefined,
              )
            }
          >
            <Upload size={16} />
            {busy ? "Importing..." : "Import"}
          </button>
        )}
      </div>
    </Modal>
  );
}
