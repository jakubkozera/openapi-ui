import React from "react";
import { createRoot } from "react-dom/client";
import { ErrorBoundary } from "./components";
import { App } from "./features/workspace/App";
import "./styles/styles.css";
import "./styles/code-font.css";
import "./styles/tab-context-menu.css";

const configured = document.querySelector<HTMLMetaElement>(
  'meta[name="openapi-source"]',
)?.content;
const source =
  !configured || configured.startsWith("#") ? "swagger.json" : configured;
const root = document.getElementById("root");
if (!root) throw new Error("OpenAPI UI root element is missing.");
createRoot(root).render(
  <ErrorBoundary>
    <App initialSource={source} />
  </ErrorBoundary>,
);
