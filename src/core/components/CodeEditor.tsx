import React, { useEffect, useState } from "react";
import Editor, { loader } from "@monaco-editor/react";
import type { editor as MonacoEditor } from "monaco-editor";
import { bindVariableDecorations } from "../lib/variableDecorations";
import type { KeyValueRow, Variables } from "../types";

loader.config({
  paths: {
    vs: "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/vs",
  },
});

interface CodeEditorProps {
  value?: string;
  onChange?: (value: string) => void;
  language?: string;
  readOnly?: boolean;
  label?: string;
  variables?: Variables;
  outputDefinitions?: KeyValueRow[];
}

export function CodeEditor({
  value,
  onChange,
  language = "json",
  readOnly = false,
  label = "Code editor",
  variables,
  outputDefinitions,
}: CodeEditorProps) {
  const [editor, setEditor] =
    useState<MonacoEditor.IStandaloneCodeEditor | null>(null);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);
  const [monaco, setMonaco] = useState<Awaited<
    ReturnType<typeof loader.init>
  > | null>(null);
  useEffect(() => {
    if (import.meta.env?.MODE === "test") return;
    let mounted = true;
    const timeout = setTimeout(() => {
      if (mounted) setOffline(true);
    }, 6000);
    loader
      .init()
      .then(() => {
        if (mounted) {
          clearTimeout(timeout);
          setReady(true);
        }
      })
      .catch(() => {
        if (mounted) setOffline(true);
      });
    return () => {
      mounted = false;
      clearTimeout(timeout);
    };
  }, []);
  useEffect(() => {
    if (!monaco) return;
    const sync = () => {
      const style = getComputedStyle(document.body);
      const dark =
        style.getPropertyValue("--color-scheme").trim() === "dark" ||
        document.body.classList.contains("vscode-dark") ||
        document.body.classList.contains("vscode-high-contrast");
      const color = (name: string, fallback: string) => {
        const val = style.getPropertyValue(name).trim();
        if (/^#[0-9a-f]{6}$/i.test(val)) return val;
        const match = val.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
        return match
          ? `#${match
              .slice(1)
              .map((channel) => Number(channel).toString(16).padStart(2, "0"))
              .join("")}`
          : fallback;
      };
      monaco.editor.defineTheme("openapi-ui", {
        base: dark ? "vs-dark" : "vs",
        inherit: true,
        rules: [],
        colors: {
          "editor.background": color("--surface", dark ? "#1e1e1e" : "#ffffff"),
          "editor.foreground": color("--text", dark ? "#cccccc" : "#242424"),
        },
      });
      monaco.editor.setTheme("openapi-ui");
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["style", "data-theme"],
    });
    return () => observer.disconnect();
  }, [monaco]);
  useEffect(() => {
    if (!editor || !monaco || !variables || readOnly) return;
    return bindVariableDecorations(
      editor,
      monaco,
      variables,
      outputDefinitions,
    );
  }, [editor, monaco, variables, outputDefinitions, readOnly]);
  return (
    <div className="code-editor" aria-label={label}>
      {ready && !offline ? (
        <Editor
          height="100%"
          language={language}
          value={value || ""}
          onChange={(next) => onChange?.(next || "")}
          onMount={(mountedEditor, instance) => {
            setEditor(mountedEditor);
            setMonaco(instance);
          }}
          options={{
            readOnly,
            automaticLayout: true,
            fixedOverflowWidgets: true,
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: "JetBrains Mono",
            scrollBeyondLastLine: false,
            wordWrap: "on",
            ariaLabel: label,
            padding: { top: 12 },
            tabSize: 2,
          }}
        />
      ) : (
        <textarea
          aria-label={label}
          spellCheck="false"
          readOnly={readOnly}
          value={value || ""}
          onChange={(event) => onChange?.(event.target.value)}
        />
      )}
    </div>
  );
}
