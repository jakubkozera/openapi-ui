import React from "react";
import { bodyExample, resolveRef } from "../../lib/api";
import { CodeEditor, KeyValueEditor, VariableHelp } from "../../components";
import type {
  Draft,
  KeyValueRow,
  OpenApiDocument,
  Operation,
  Variables,
} from "../../types";

interface RequestBodyEditorProps {
  operation: Operation;
  spec: OpenApiDocument;
  draft: Draft;
  onChange: (patch: Draft) => void;
  onFile?: (name: string, file?: File) => void;
  variables?: Variables;
  outputDefinitions?: KeyValueRow[];
}

export function RequestBodyEditor({
  operation,
  spec,
  draft,
  onChange,
  onFile,
  variables,
  outputDefinitions,
}: RequestBodyEditorProps) {
  const contentTypes = Object.keys(operation.requestBody?.content || {});
  return (
    <>
      <div className="body-toolbar">
        <label>
          Content type{" "}
          <select
            aria-label="Content type"
            value={draft.contentType || ""}
            onChange={(event) => {
              const contentType = event.target.value;
              const schema = resolveRef(
                operation.requestBody?.content?.[contentType]?.schema,
                spec,
              );
              onChange({
                contentType,
                body: bodyExample(operation, spec, contentType),
                form: Object.entries(schema.properties || {}).map(
                  ([name, value]: [string, any]) => ({
                    name,
                    value: value.default ?? "",
                    enabled: true,
                    file: value.format === "binary" || value.type === "file",
                  }),
                ),
              });
            }}
          >
            <option value="">None</option>
            {[
              ...new Set([
                ...contentTypes,
                "application/json",
                "text/plain",
                "application/xml",
                "application/x-www-form-urlencoded",
                "multipart/form-data",
              ]),
            ].map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
        <VariableHelp />
        <button
          className="text-button"
          onClick={() =>
            onChange({
              body: bodyExample(operation, spec, draft.contentType),
            })
          }
        >
          Reset example
        </button>
      </div>
      {["multipart/form-data", "application/x-www-form-urlencoded"].includes(
        draft.contentType,
      ) ? (
        <KeyValueEditor
          rows={draft.form}
          variables={variables}
          outputDefinitions={outputDefinitions}
          onChange={(form) => onChange({ form })}
          files={draft.contentType === "multipart/form-data"}
          onFile={onFile}
          addLabel="Add field"
        />
      ) : (
        <CodeEditor
          label="Request body"
          variables={variables}
          outputDefinitions={outputDefinitions}
          value={draft.body}
          onChange={(body) => onChange({ body })}
          language={
            draft.contentType?.includes("json")
              ? "json"
              : draft.contentType?.includes("xml")
                ? "xml"
                : "plaintext"
          }
        />
      )}
    </>
  );
}
