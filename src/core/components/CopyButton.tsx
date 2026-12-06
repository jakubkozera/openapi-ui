import React from "react";
import { Copy } from "lucide-react";
import type { Notify } from "../types";
import { IconButton } from "./IconButton";

export function CopyButton({
  value,
  notify,
}: {
  value: string;
  notify?: Notify;
}) {
  return (
    <IconButton
      label="Copy to clipboard"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          notify?.("Copied");
        } catch {
          notify?.("Clipboard unavailable. Select and copy the text.", true);
        }
      }}
    >
      <Copy size={16} />
    </IconButton>
  );
}
