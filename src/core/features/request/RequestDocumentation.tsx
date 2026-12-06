import React from "react";
import { ChevronRight } from "lucide-react";
import { exampleFor, resolveRef } from "../../lib/api";
import { Markdown } from "../../components";
import type { OpenApiDocument, Operation } from "../../types";

export function RequestDocumentation({
  operation,
  spec,
}: {
  operation: Operation;
  spec: OpenApiDocument;
}) {
  return (
    <div className="documentation">
      <Markdown>{operation.description || operation.summary}</Markdown>
      {operation.deprecated && <p className="warning">Deprecated operation</p>}
      {operation.parameters.map((param) => (
        <div className="parameter-doc" key={`${param.in}:${param.name}`}>
          <strong>{param.name}</strong>
          <code>{param.in}</code>
          {param.required && <span className="required">required</span>}
          <Markdown>{param.description}</Markdown>
          <pre>{JSON.stringify(param.schema || param, null, 2)}</pre>
        </div>
      ))}
      {operation.requestBody && (
        <details>
          <summary>
            <ChevronRight className="expand-chevron" size={14} />
            Request schema
          </summary>
          <pre>{JSON.stringify(operation.requestBody, null, 2)}</pre>
        </details>
      )}
      {Object.entries(operation.responses || {}).map(([status, value]) => {
        const responseSpec = resolveRef(value, spec);
        const media: any = Object.values(responseSpec.content || {})[0];
        return (
          <details key={status}>
            <summary>
              <ChevronRight className="expand-chevron" size={14} />
              <strong>{status}</strong> {responseSpec.description}
            </summary>
            <pre>
              {JSON.stringify(
                media?.example ??
                  (media?.schema || responseSpec.schema
                    ? exampleFor(media?.schema || responseSpec.schema, spec)
                    : responseSpec),
                null,
                2,
              )}
            </pre>
            {media?.schema && (
              <pre>{JSON.stringify(media.schema, null, 2)}</pre>
            )}
          </details>
        );
      })}
    </div>
  );
}
