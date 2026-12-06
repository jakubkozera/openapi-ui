import React from "react";
import { Plus, Trash2 } from "lucide-react";
import type { KeyValueRow, Variables } from "../types";
import { IconButton } from "./IconButton";
import { InfoTip } from "./InfoTip";
import { VariableInput } from "./VariableInput";

interface KeyValueEditorProps {
  rows?: KeyValueRow[];
  onChange: (rows: KeyValueRow[]) => void;
  nameLabel?: string;
  valueLabel?: string;
  addLabel?: string;
  locations?: boolean;
  outputs?: boolean;
  files?: boolean;
  onFile?: (name: string, file?: File) => void;
  variables?: Variables;
  outputDefinitions?: KeyValueRow[];
}

export function KeyValueEditor({
  rows = [],
  onChange,
  nameLabel = "Name",
  valueLabel = "Value",
  addLabel = "Add row",
  locations = false,
  outputs = false,
  files,
  onFile,
  variables,
  outputDefinitions,
}: KeyValueEditorProps) {
  const update = (index: number, patch: Partial<KeyValueRow>) =>
    onChange(
      rows.map((row, position) =>
        position === index ? { ...row, ...patch } : row,
      ),
    );
  return (
    <div className="key-values">
      <div className="kv-heading">
        <span>
          {nameLabel}
          {outputs && (
            <InfoTip label="Output variable name help">
              Enter a name without braces or @, for example <code>petId</code>.
              After extracting it from a response, use{" "}
              <code>{"{{@petId}}"}</code> in a later request.
            </InfoTip>
          )}
        </span>
        <span>
          {valueLabel}
          {outputs && (
            <InfoTip label="Output variable JSONPath help">
              Use JSONPath to select a response value, for example{" "}
              <code>$.data.id</code> or <code>$.items[0].id</code>. The first
              match is stored after a successful request with a JSON response.
              Run it before requests that use this output. JSONPath scripts are
              disabled.
            </InfoTip>
          )}
        </span>
      </div>
      {rows.map((row, index) => (
        <div className="kv-row" key={index}>
          {!outputs && (
            <input
              type="checkbox"
              aria-label={`Enable ${row.name || index + 1}`}
              checked={row.enabled !== false}
              disabled={row.required}
              onChange={(event) =>
                update(index, { enabled: event.target.checked })
              }
            />
          )}
          <div className="kv-name">
            <VariableInput
              aria-label={`${nameLabel} ${index + 1}`}
              variables={variables}
              outputDefinitions={outputDefinitions}
              value={row.name || ""}
              readOnly={row.required}
              onChange={(event) => update(index, { name: event.target.value })}
              placeholder={nameLabel}
            />
            {row.required && <span className="required">required</span>}
          </div>
          {locations && (
            <select
              aria-label={`Location ${index + 1}`}
              value={row.location || "query"}
              onChange={(event) =>
                update(index, { location: event.target.value })
              }
            >
              <option value="query">Query</option>
              <option value="path">Path</option>
              <option value="header">Header</option>
              <option value="cookie">Cookie</option>
            </select>
          )}
          {row.file ? (
            <input
              type="file"
              aria-label={`File ${row.name}`}
              onChange={(event) => onFile?.(row.name, event.target.files?.[0])}
            />
          ) : (
            <VariableInput
              aria-label={`${valueLabel} ${row.name || index + 1}`}
              variables={variables}
              outputDefinitions={outputDefinitions}
              value={(outputs ? row.path : row.value) ?? ""}
              onChange={(event) =>
                update(index, {
                  [outputs ? "path" : "value"]: event.target.value,
                })
              }
              placeholder={outputs ? "$.data.id" : valueLabel}
            />
          )}
          {files && (
            <select
              aria-label={`Type ${row.name || index + 1}`}
              value={row.file ? "file" : "text"}
              onChange={(event) =>
                update(index, { file: event.target.value === "file" })
              }
            >
              <option value="text">Text</option>
              <option value="file">File</option>
            </select>
          )}
          <IconButton
            label={`Remove ${row.name || "row " + (index + 1)}`}
            disabled={row.required}
            onClick={() =>
              onChange(rows.filter((_item, position) => position !== index))
            }
          >
            <Trash2 size={15} />
          </IconButton>
        </div>
      ))}
      <button
        className="text-button"
        onClick={() =>
          onChange([
            ...rows,
            {
              name: "",
              value: "",
              enabled: true,
              ...(locations ? { location: "query" } : {}),
              ...(outputs ? { path: "" } : {}),
            },
          ])
        }
      >
        <Plus size={15} />
        {addLabel}
      </button>
    </div>
  );
}
