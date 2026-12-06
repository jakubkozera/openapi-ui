import React from "react";
import { KeyValueEditor, VariableHelp } from "../../components";
import type { Variables as VariableList } from "../../types";

export function Variables({
  variables,
  onChange,
}: {
  variables: VariableList;
  onChange: (variables: VariableList) => void;
}) {
  return (
    <section className="tool-view">
      <header className="section-heading">
        <h1>Variables</h1>
        <VariableHelp />
        <span className="count">{variables.length}</span>
      </header>
      <p className="empty">
        Variables can be used in path parameters, query parameters, headers, and
        request bodies using the format: <code>{"{{variableName}}"}</code>
      </p>
      <KeyValueEditor
        rows={variables}
        onChange={onChange}
        addLabel="Add variable"
      />
    </section>
  );
}
