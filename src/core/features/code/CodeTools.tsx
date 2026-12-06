import React, { useState } from "react";
import { ChevronRight, Download } from "lucide-react";
import { CSharpApiGenerator } from "../../lib/generators/csharpApiClientGenerator";
import { JavaScriptApiGenerator } from "../../lib/generators/javascriptApiClientGenerator";
import { CodeSnippetGenerator } from "../../lib/generators/codeSnippets";
import { buildRequest, downloadBlob } from "../../lib/api";
import { CodeEditor, CopyButton, IconButton } from "../../components";
import type {
  Credentials,
  Draft,
  Notify,
  OpenApiDocument,
  Operation,
  Variables,
} from "../../types";

export function CodeTools({
  spec,
  operation,
  draft,
  server,
  variables,
  credentials,
  notify,
}: {
  spec: OpenApiDocument;
  operation?: Operation;
  draft?: Draft;
  server: string;
  variables: Variables;
  credentials: Credentials;
  notify: Notify;
}) {
  const [mode, setMode] = useState(
    operation ? "Request snippet" : "API client",
  );
  const [language, setLanguage] = useState("javascript");
  const [options, setOptions] = useState<Record<string, Record<string, any>>>(
    {},
  );
  const [name, setName] = useState("ApiClient");
  const [namespace, setNamespace] = useState("ApiClient");
  const [file, setFile] = useState("client");
  const snippetGenerator = new CodeSnippetGenerator();
  const Generator =
    language === "csharp" ? CSharpApiGenerator : JavaScriptApiGenerator;
  const generator = new Generator(options[language]);
  let files: Record<string, string> = {};
  let error = "";
  try {
    if (mode === "Request snippet" && operation) {
      const request = buildRequest(
        operation,
        draft,
        server,
        variables,
        credentials,
        spec,
      );
      const body =
        request.options.body instanceof URLSearchParams
          ? request.options.body.toString()
          : typeof request.options.body === "string"
            ? request.options.body
            : "";
      files.snippet = snippetGenerator.generateSnippet(
        language,
        operation.method,
        request.url,
        body,
        Object.fromEntries(request.options.headers),
      );
    } else {
      if (
        !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) ||
        !/^[A-Za-z_][A-Za-z0-9_.]*$/.test(namespace)
      )
        throw new Error(
          "Use valid identifiers for client and namespace names.",
        );
      generator.loadFromSwaggerData(spec);
      files = generator.generateClient(namespace, name) as Record<
        string,
        string
      >;
    }
  } catch (failure) {
    error = failure instanceof Error ? failure.message : String(failure);
  }
  const selected = files[file]
    ? file
    : Object.keys(files).find((key) => files[key]) || "";
  const code = files[selected] || "";
  const languages =
    mode === "API client"
      ? [
          { id: "javascript", name: "JavaScript / TypeScript" },
          { id: "csharp", name: "C#" },
        ]
      : snippetGenerator.getSupportedLanguages();
  return (
    <section className="tool-view code-tools">
      <header className="section-heading">
        <h1>Code</h1>
        <div className="actions">
          <CopyButton value={code} notify={notify} />
          <IconButton
            label="Download code"
            disabled={!code}
            onClick={() =>
              downloadBlob(
                new Blob([code], { type: "text/plain" }),
                `${selected}.${language === "csharp" ? "cs" : language === "python" ? "py" : language === "java" ? "java" : language === "curl" ? "sh" : options.javascript?.generateTypeScript ? "ts" : "js"}`,
              )
            }
          >
            <Download size={17} />
          </IconButton>
        </div>
      </header>
      <div className="subtabs" role="tablist" aria-label="Code generation">
        {["Request snippet", "API client"].map((value) => (
          <button
            role="tab"
            aria-selected={mode === value}
            disabled={value === "Request snippet" && !operation}
            key={value}
            onClick={() => {
              setMode(value);
              setLanguage("javascript");
            }}
          >
            {value}
          </button>
        ))}
      </div>
      <div className="code-options">
        <label>
          Language
          <select
            aria-label="Language"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          >
            {languages.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {mode === "API client" && (
          <>
            <label>
              Class name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label>
              Namespace / module
              <input
                value={namespace}
                onChange={(event) => setNamespace(event.target.value)}
              />
            </label>
          </>
        )}
      </div>
      {mode === "API client" && (
        <details>
          <summary>
            <ChevronRight className="expand-chevron" size={14} />
            Generator options
          </summary>
          <div className="generator-options">
            {Object.entries(generator.options).map(([key, value]) => (
              <label className="check-label" key={key}>
                {typeof value === "boolean" ? (
                  <input
                    type="checkbox"
                    checked={value}
                    onChange={(event) =>
                      setOptions((previous) => ({
                        ...previous,
                        [language]: {
                          ...previous[language],
                          [key]: event.target.checked,
                        },
                      }))
                    }
                  />
                ) : (
                  <select
                    value={value}
                    onChange={(event) =>
                      setOptions((previous) => ({
                        ...previous,
                        [language]: {
                          ...previous[language],
                          [key]: event.target.value,
                        },
                      }))
                    }
                  >
                    <option>fetch</option>
                    <option>axios</option>
                  </select>
                )}
                {key.replace(/([A-Z])/g, " $1")}
              </label>
            ))}
          </div>
        </details>
      )}
      {error ? (
        <p role="alert" className="error-banner">
          {error}
        </p>
      ) : (
        <>
          <div className="subtabs" role="tablist" aria-label="Generated files">
            {Object.keys(files)
              .filter((key) => files[key])
              .map((key) => (
                <button
                  role="tab"
                  aria-selected={selected === key}
                  key={key}
                  onClick={() => setFile(key)}
                >
                  {key}
                </button>
              ))}
          </div>
          <CodeEditor
            label="Generated code"
            value={code}
            readOnly
            language={language === "curl" ? "shell" : language}
          />
        </>
      )}
    </section>
  );
}
