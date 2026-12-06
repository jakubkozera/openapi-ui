import React from "react";
import { ChevronRight, FileCode2 } from "lucide-react";
import { Markdown, Method, PlayIcon } from "../../components";
import type { OpenApiDocument, Operation } from "../../types";

export function Overview({
  spec,
  operations,
  onOpen,
  onRunner,
}: {
  spec: OpenApiDocument;
  operations: Operation[];
  onOpen: (operation: Operation) => void;
  onRunner: () => void;
}) {
  const groups = [
    ...new Set(
      operations.flatMap((operation) =>
        operation.tags?.length ? operation.tags : ["Requests"],
      ),
    ),
  ];
  return (
    <section className="overview">
      <div className="eyebrow">Collection overview</div>
      <header className="overview-heading">
        <div>
          <h1>{spec.info?.title || "Untitled API"}</h1>
          <div className="collection-meta">
            <span>
              {String(spec.info?.version || "1.0").replace(/^v?/, "v")}
            </span>
            <span>OpenAPI {spec.openapi || spec.swagger}</span>
            {spec.info?.license?.name && <span>{spec.info.license.name}</span>}
          </div>
        </div>
        <button className="primary" onClick={onRunner}>
          <PlayIcon size={16} />
          Run collection
        </button>
      </header>
      <Markdown>{spec.info?.description}</Markdown>
      <div className="collection-stats">
        <div>
          <strong>{operations.length}</strong>
          <span>Requests</span>
        </div>
        <div>
          <strong>{groups.length}</strong>
          <span>Groups</span>
        </div>
        <div>
          <strong>
            {
              Object.keys(spec.components?.schemas || spec.definitions || {})
                .length
            }
          </strong>
          <span>Schemas</span>
        </div>
      </div>
      <section className="endpoint-list">
        <header className="section-heading">
          <h2>Requests</h2>
          <span className="muted">{operations.length} operations</span>
        </header>
        {groups.map((group) => (
          <details key={group} open>
            <summary>
              <ChevronRight className="expand-chevron" size={14} />
              {group}
              <span className="count">
                {
                  operations.filter((operation) =>
                    (operation.tags || ["Requests"]).includes(group),
                  ).length
                }
              </span>
            </summary>
            {operations
              .filter((operation) =>
                (operation.tags?.length
                  ? operation.tags
                  : ["Requests"]
                ).includes(group),
              )
              .map((operation) => (
                <button
                  className="endpoint-row"
                  key={operation.id}
                  onClick={() => onOpen(operation)}
                >
                  <Method method={operation.method} />
                  <code>{operation.path}</code>
                  <span>{operation.summary}</span>
                </button>
              ))}
          </details>
        ))}
      </section>
      {Object.entries(spec.components?.schemas || spec.definitions || {})
        .length > 0 && (
        <section className="schemas">
          <h2>Schemas</h2>
          {Object.entries(spec.components?.schemas || spec.definitions).map(
            ([name, schema]) => (
              <details key={name}>
                <summary>
                  <ChevronRight className="expand-chevron" size={14} />
                  <FileCode2 size={16} />
                  {name}
                </summary>
                <pre>{JSON.stringify(schema, null, 2)}</pre>
              </details>
            ),
          )}
        </section>
      )}
      {spec.info?.contact && (
        <footer className="collection-contact">
          {spec.info.contact.name}
          {spec.info.contact.email && (
            <a href={`mailto:${spec.info.contact.email}`}>
              {spec.info.contact.email}
            </a>
          )}
        </footer>
      )}
    </section>
  );
}
