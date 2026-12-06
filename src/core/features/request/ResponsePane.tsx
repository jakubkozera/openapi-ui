import React, { useEffect, useState } from "react";
import { Columns2, Download, Rows2 } from "lucide-react";
import { downloadBlob } from "../../lib/api";
import { CodeEditor, CopyButton, IconButton, PlayIcon } from "../../components";
import type { Notify, ResponseData } from "../../types";

interface ResponsePaneProps {
  response?: ResponseData;
  pending?: boolean;
  notify?: Notify;
  layout: "stacked" | "columns";
  onLayoutChange?: (layout: "stacked" | "columns") => void;
}

export function ResponsePane({
  response,
  pending,
  notify,
  layout,
  onLayoutChange,
}: ResponsePaneProps) {
  const [responseTab, setResponseTab] = useState("Body");
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!response?.blob || !response.contentType?.startsWith("image/")) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(response.blob);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [response]);

  return (
    <section className="response-section" aria-label="Response">
      <header className="response-heading">
        <h2>Response</h2>
        {pending && <span role="status">Sending request...</span>}
        <div className="response-meta">
          {response && (
            <>
              <strong className={response.ok ? "success" : "error-text"}>
                {response.status} {response.statusText}
              </strong>
              <span>{response.duration} ms</span>
              <span>{response.size?.toLocaleString()} B</span>
              {response.blob && (
                <IconButton
                  label="Download response"
                  onClick={() =>
                    downloadBlob(
                      response.blob,
                      response.headers?.["content-disposition"]?.match(
                        /filename="?([^";]+)/,
                      )?.[1] || "response",
                    )
                  }
                >
                  <Download size={16} />
                </IconButton>
              )}
              <CopyButton value={response.body || ""} notify={notify} />
            </>
          )}
          <span className="response-layout-toggle">
            <IconButton
              label={
                layout === "stacked"
                  ? "Show panels side by side"
                  : "Stack panels vertically"
              }
              onClick={() =>
                onLayoutChange?.(layout === "stacked" ? "columns" : "stacked")
              }
            >
              {layout === "stacked" ? (
                <Columns2 size={15} />
              ) : (
                <Rows2 size={15} />
              )}
            </IconButton>
          </span>
        </div>
      </header>
      {!response && !pending && (
        <div className="response-empty">
          <PlayIcon size={28} />
          <span>No response yet</span>
        </div>
      )}
      {response && (
        <>
          <div className="subtabs" role="tablist" aria-label="Response details">
            {["Body", "Headers", "Request"].map((name) => (
              <button
                key={name}
                role="tab"
                aria-selected={responseTab === name}
                onClick={() => setResponseTab(name)}
              >
                {name}
              </button>
            ))}
          </div>
          {responseTab === "Body" &&
            (preview ? (
              <img
                className="response-image"
                src={preview}
                alt="API response"
              />
            ) : response.binary ? (
              <p className="empty">Binary response ({response.contentType})</p>
            ) : (
              <CodeEditor
                label="Response body"
                readOnly
                value={response.body}
                language={
                  response.contentType?.includes("json") ? "json" : "plaintext"
                }
              />
            ))}
          {responseTab === "Headers" && (
            <dl className="response-headers">
              {Object.entries(response.headers || {}).map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{String(value)}</dd>
                </div>
              ))}
            </dl>
          )}
          {responseTab === "Request" && <pre>{response.request}</pre>}
        </>
      )}
    </section>
  );
}
