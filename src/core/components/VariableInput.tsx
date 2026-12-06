import React, { type InputHTMLAttributes } from "react";
import { variableReferences } from "../lib/api";
import { referenceDescription } from "../lib/variableDecorations";
import type { KeyValueRow, Variables } from "../types";
import { InfoTip } from "./InfoTip";

export function VariableInput({
  variables,
  outputDefinitions,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  variables?: Variables;
  outputDefinitions?: KeyValueRow[];
}) {
  const references = variables
    ? variableReferences(props.value, variables, outputDefinitions)
    : [];
  if (!variables) return <input {...props} />;
  const status = references.some((reference) => reference.status === "missing")
    ? "missing"
    : references.some((reference) => reference.status === "pending")
      ? "pending"
      : "resolved";
  return (
    <InfoTip
      label={`Variable values for ${props["aria-label"] || "field"}`}
      active={references.length > 0}
      trigger={
        <input
          {...props}
          className={`${references.length ? `variable-field-${status}` : ""} ${props.className || ""}`}
        />
      }
    >
      {references.map((reference) => (
        <div key={reference.start} className="variable-preview">
          {referenceDescription(reference)}
        </div>
      ))}
    </InfoTip>
  );
}
