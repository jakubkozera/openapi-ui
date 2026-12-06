import React, { type ReactNode } from "react";
import DOMPurify from "dompurify";
import { marked } from "marked";

export function Markdown({ children }: { children?: ReactNode }) {
  const html = marked.parse(String(children || ""), { async: false }) as string;
  return (
    <div
      className="markdown"
      dangerouslySetInnerHTML={{
        __html: DOMPurify.sanitize(html, {
          FORBID_TAGS: ["img", "style", "iframe"],
          FORBID_ATTR: ["style"],
        }),
      }}
    />
  );
}
