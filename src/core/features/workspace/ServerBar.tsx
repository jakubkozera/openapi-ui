import React from "react";
import { serverUrl } from "../../lib/api";
import { VariableInput } from "../../components";
import type { OpenApiDocument, Operation, Variables } from "../../types";

interface ServerBarProps {
  spec: OpenApiDocument;
  source: string;
  operation?: Operation;
  server: string;
  defaultServer: string;
  variables: Variables;
  onServerChange: (server: string) => void;
}

export function ServerBar({
  spec,
  source,
  operation,
  server,
  defaultServer,
  variables,
  onServerChange,
}: ServerBarProps) {
  return (
    <div className="server-bar">
      <div className="server-label">
        <span className="status-dot" />
        Server
        <VariableInput
          aria-label="Server URL"
          variables={variables}
          list="server-options"
          value={server}
          onChange={(event) => onServerChange(event.target.value)}
        />
      </div>
      <datalist id="server-options">
        {(operation?.servers || spec.servers || []).map(
          (item: any, index: number) => (
            <option
              key={`${item.url}:${index}`}
              value={serverUrl({ servers: [item] }, source, defaultServer)}
            >
              {item.description}
            </option>
          ),
        )}
      </datalist>
    </div>
  );
}
