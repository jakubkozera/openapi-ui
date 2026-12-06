import React, { useEffect, useRef, useState } from "react";
import { PanelsTopLeft, Upload, X } from "lucide-react";
import { parseSpec } from "../../lib/api";
import { browserStorage, initialTheme, readJson } from "../../lib/platform";
import { workspaceKey } from "../../lib/workspace";
import { IconButton } from "../../components";
import type { OpenApiDocument, StorageLike } from "../../types";
import { ImportSpec } from "../import/ImportSpec";
import { Workspace } from "./Workspace";

export { uiAssetUrl } from "./constants";
export { Workspace } from "./Workspace";

interface AppProps {
  initialSpec?: OpenApiDocument;
  initialSource?: string;
  storage?: StorageLike;
}

interface LoadedSpec {
  spec: OpenApiDocument;
  source: string;
  revision?: number;
}

export function App({
  initialSpec,
  initialSource = "swagger.json",
  storage = browserStorage(),
}: AppProps) {
  const [loaded, setLoaded] = useState<LoadedSpec | null>(
    initialSpec ? { spec: initialSpec, source: initialSource } : null,
  );
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);
  const [theme, setTheme] = useState(() => initialTheme(storage));
  const [toast, setToast] = useState<{
    message: string;
    failure: boolean;
  } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const importKey = `openapi-ui:last-import:${location.pathname}`;

  function notify(message: string, failure = false) {
    setToast({ message, failure });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 6000);
  }

  useEffect(() => () => clearTimeout(toastTimer.current), []);
  useEffect(() => {
    document.body.dataset.theme = theme;
    try {
      storage.setItem("openapi-ui:theme", theme);
    } catch {
      /* Theme remains usable without storage. */
    }
  }, [theme]);
  useEffect(() => {
    if (initialSpec) return;
    const abort = new AbortController();
    async function load() {
      try {
        const imported =
          !window.openapiHost && readJson(storage, importKey, null);
        if (imported?.text) {
          setLoaded({
            spec: parseSpec(imported.text),
            source: imported.source,
          });
          return;
        }
        const source = new URL(initialSource, location.href).href;
        const response = await fetch(source, { signal: abort.signal });
        if (!response.ok)
          throw new Error(`Cannot load specification: HTTP ${response.status}`);
        const spec = parseSpec(await response.text());
        if (!abort.signal.aborted) setLoaded({ spec, source });
      } catch (failure) {
        if (!(failure instanceof DOMException && failure.name === "AbortError"))
          setError(
            failure instanceof Error ? failure.message : String(failure),
          );
      }
    }
    load();
    return () => abort.abort();
  }, [initialSpec, initialSource]);

  return (
    <>
      {loaded ? (
        <Workspace
          key={`${workspaceKey(loaded.source, loaded.spec)}:${loaded.revision || 0}`}
          {...loaded}
          storage={storage}
          theme={theme}
          onTheme={setTheme}
          notify={notify}
          onImport={() => setImporting(true)}
        />
      ) : (
        <main className="startup">
          <PanelsTopLeft size={36} />
          <h1>OpenAPI UI</h1>
          {error ? (
            <>
              <p role="alert">{error}</p>
              <button className="primary" onClick={() => setImporting(true)}>
                <Upload size={16} />
                Import collection
              </button>
              <button
                onClick={() => {
                  storage.removeItem(importKey);
                  location.reload();
                }}
              >
                Retry configured source
              </button>
            </>
          ) : (
            <p role="status">Loading collection...</p>
          )}
        </main>
      )}
      {importing && (
        <ImportSpec
          onClose={() => setImporting(false)}
          notify={notify}
          onImport={(spec, source, text) => {
            try {
              storage.setItem(importKey, JSON.stringify({ source, text }));
            } catch {
              notify(
                "Collection loaded, but it could not be saved for the next session.",
                true,
              );
            }
            setLoaded((previous) => ({
              spec,
              source,
              revision: (previous?.revision || 0) + 1,
            }));
            setError("");
          }}
        />
      )}
      {toast && (
        <div
          className={`toast ${toast.failure ? "toast-error" : ""}`}
          role={toast.failure ? "alert" : "status"}
        >
          {toast.message}
          <IconButton
            label="Dismiss notification"
            onClick={() => setToast(null)}
          >
            <X size={16} />
          </IconButton>
        </div>
      )}
    </>
  );
}
