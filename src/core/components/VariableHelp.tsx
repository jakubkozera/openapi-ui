import React from "react";
import { InfoTip } from "./InfoTip";

export function VariableHelp() {
  return (
    <InfoTip label="Variable syntax help">
      Use <code>{"{{name}}"}</code> for an enabled variable from Variables, or{" "}
      <code>{"{{@name}}"}</code> for a value extracted from a previous response.
      Variables are substituted in the server URL, request path, parameters,
      headers and body when sending. Run the request defining an output first.
    </InfoTip>
  );
}
