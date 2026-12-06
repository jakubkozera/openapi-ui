import React, { useEffect, useState } from "react";
import { KeyRound, Plus, Square, Star } from "lucide-react";
import {
  IconButton,
  KeyValueEditor,
  Method,
  PlayIcon,
  VariableHelp,
  VariableInput,
} from "../../components";
import type {
  Draft,
  KeyValueRow,
  Notify,
  OpenApiDocument,
  Operation,
  ResponseData,
  Variables,
} from "../../types";
import { RequestBodyEditor } from "./RequestBodyEditor";
import { RequestDocumentation } from "./RequestDocumentation";
import { ResponsePane } from "./ResponsePane";

interface RequestViewProps {
  operation: Operation;
  spec: OpenApiDocument;
  draft: Draft;
  onChange: (patch: Draft) => void;
  onSend: (files: Record<string, File | undefined>) => void;
  onCancel: () => void;
  response?: ResponseData;
  pending?: boolean;
  favorite?: boolean;
  onFavorite: () => void;
  onAddToCollection: () => void;
  notify?: Notify;
  files?: Record<string, File | undefined>;
  onFile?: (name: string, file?: File) => void;
  onAuth: () => void;
  layout?: "stacked" | "columns";
  split?: number;
  variables?: Variables;
  outputDefinitions?: KeyValueRow[];
  onLayoutChange?: (layout: "stacked" | "columns") => void;
  onSplitChange?: (split: number) => void;
}

export function RequestView({
  operation,
  spec,
  draft,
  onChange,
  onSend,
  onCancel,
  response,
  pending,
  favorite,
  onFavorite,
  onAddToCollection,
  notify,
  files = {},
  onFile,
  onAuth,
  layout = "stacked",
  split = 58,
  variables = [],
  outputDefinitions = [],
  onLayoutChange,
  onSplitChange,
}: RequestViewProps) {
  const [tab, setTab] = useState("Parameters");
  const [narrow, setNarrow] = useState(
    () => window.matchMedia?.("(max-width: 820px)").matches ?? false,
  );
  useEffect(() => {
    const media = window.matchMedia?.("(max-width: 820px)");
    const update = () => setNarrow(window.innerWidth <= 820);
    media?.addEventListener("change", update);
    window.addEventListener("resize", update);
    update();
    return () => {
      media?.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  const effectiveLayout = narrow ? "stacked" : layout;
  return (
    <div
      className={`request-view request-layout-${effectiveLayout}`}
      style={{ "--request-split": `${split}%` } as React.CSSProperties}
    >
      <div className="request-pane">
        <header className="request-heading">
          <div>
            <div className="eyebrow">{operation.tags?.[0] || "Requests"}</div>
            <h1>
              {operation.summary || operation.operationId || operation.path}
            </h1>
          </div>
          <div className="actions">
            <IconButton
              label={favorite ? "Remove favorite" : "Add favorite"}
              aria-pressed={favorite}
              onClick={onFavorite}
            >
              <Star size={18} fill={favorite ? "currentColor" : "none"} />
            </IconButton>
            {operation.security.length > 0 && (
              <IconButton label="Configure authorization" onClick={onAuth}>
                <KeyRound size={18} />
              </IconButton>
            )}
            <IconButton
              label="Add request to runner"
              onClick={onAddToCollection}
            >
              <Plus size={19} />
            </IconButton>
          </div>
        </header>
        <form
          className="request-url"
          onSubmit={(event) => {
            event.preventDefault();
            onSend(files);
          }}
        >
          <Method method={operation.method} />
          <VariableHelp />
          <VariableInput
            aria-label="Request path"
            variables={variables}
            outputDefinitions={outputDefinitions}
            value={draft.path || ""}
            onChange={(event) => onChange({ path: event.target.value })}
          />
          {pending ? (
            <button type="button" className="primary" onClick={onCancel}>
              <Square size={15} />
              Cancel
            </button>
          ) : (
            <button type="submit" className="primary">
              <PlayIcon size={16} />
              Send
            </button>
          )}
        </form>
        <div className="subtabs" role="tablist" aria-label="Request details">
          {[
            "Parameters",
            "Headers",
            "Body",
            "Documentation",
            "Output variables",
          ].map((name) => (
            <button
              role="tab"
              aria-selected={tab === name}
              key={name}
              onClick={() => setTab(name)}
            >
              {name}
              {name === "Parameters" && draft.parameters?.length > 0 && (
                <span className="count">{draft.parameters.length}</span>
              )}
            </button>
          ))}
        </div>
        <section className="request-details" role="tabpanel" aria-label={tab}>
          {tab === "Parameters" && (
            <KeyValueEditor
              rows={draft.parameters}
              variables={variables}
              outputDefinitions={outputDefinitions}
              onChange={(parameters) => onChange({ parameters })}
              locations
              addLabel="Add parameter"
            />
          )}
          {tab === "Headers" && (
            <KeyValueEditor
              rows={draft.headers}
              variables={variables}
              outputDefinitions={outputDefinitions}
              onChange={(headers) => onChange({ headers })}
              addLabel="Add header"
            />
          )}
          {tab === "Body" && (
            <RequestBodyEditor
              operation={operation}
              spec={spec}
              draft={draft}
              onChange={onChange}
              onFile={onFile}
              variables={variables}
              outputDefinitions={outputDefinitions}
            />
          )}
          {tab === "Documentation" && (
            <RequestDocumentation operation={operation} spec={spec} />
          )}
          {tab === "Output variables" && (
            <KeyValueEditor
              rows={draft.outputs}
              onChange={(outputs) => onChange({ outputs })}
              outputs
              valueLabel="JSONPath"
              addLabel="Add output variable"
            />
          )}
        </section>
      </div>
      <div
        className="request-resizer"
        role="separator"
        aria-label="Resize request and response"
        aria-orientation={
          effectiveLayout === "columns" ? "vertical" : "horizontal"
        }
        aria-valuemin={20}
        aria-valuemax={80}
        aria-valuenow={Math.round(split)}
        tabIndex={0}
        onDoubleClick={() => onSplitChange?.(58)}
        onKeyDown={(event) => {
          if (
            ![
              "ArrowLeft",
              "ArrowRight",
              "ArrowUp",
              "ArrowDown",
              "Home",
            ].includes(event.key)
          )
            return;
          event.preventDefault();
          if (event.key === "Home") onSplitChange?.(58);
          else {
            const decrease =
              event.key === "ArrowLeft" || event.key === "ArrowUp";
            onSplitChange?.(
              Math.min(80, Math.max(20, split + (decrease ? -2 : 2))),
            );
          }
        }}
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest("button")) return;
          event.preventDefault();
          const container = event.currentTarget.parentElement;
          const resize = (moveEvent: PointerEvent) => {
            if (!container) return;
            const bounds = container.getBoundingClientRect();
            const position =
              effectiveLayout === "columns"
                ? moveEvent.clientX - bounds.left
                : moveEvent.clientY - bounds.top;
            const total =
              effectiveLayout === "columns" ? bounds.width : bounds.height;
            onSplitChange?.(
              Math.min(80, Math.max(20, (position / total) * 100)),
            );
          };
          const stop = () => {
            window.removeEventListener("pointermove", resize);
            window.removeEventListener("pointerup", stop);
          };
          window.addEventListener("pointermove", resize);
          window.addEventListener("pointerup", stop);
        }}
      />
      <ResponsePane
        response={response}
        pending={pending}
        notify={notify}
        layout={layout}
        onLayoutChange={onLayoutChange}
      />
    </div>
  );
}
