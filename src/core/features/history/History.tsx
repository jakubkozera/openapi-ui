import React from "react";
import { Trash2 } from "lucide-react";
import { IconButton, Method } from "../../components";

export function History({
  history,
  onOpen,
  onClear,
}: {
  history: any[];
  onOpen: (id: string) => void;
  onClear: () => void;
}) {
  return (
    <section className="tool-view">
      <header className="section-heading">
        <h1>History</h1>
        <IconButton label="Clear history" onClick={onClear}>
          <Trash2 size={17} />
        </IconButton>
      </header>
      {history.length === 0 ? (
        <p className="empty">No requests in history.</p>
      ) : (
        history.map((entry) => (
          <button
            className="history-row"
            key={entry.id}
            onClick={() => onOpen(entry.operationId)}
          >
            <Method method={entry.method} />
            <div>
              <code>{entry.path}</code>
              <span>{new Date(entry.at).toLocaleString()}</span>
            </div>
            <span
              className={
                entry.status >= 200 && entry.status < 400
                  ? "success"
                  : "error-text"
              }
            >
              {entry.status || "Error"}
            </span>
            <span className="muted">{entry.duration} ms</span>
          </button>
        ))
      )}
    </section>
  );
}
