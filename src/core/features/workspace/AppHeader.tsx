import React from "react";
import { Github, Menu, Upload } from "lucide-react";
import { IconButton } from "../../components";
import { uiAssetUrl } from "./constants";

interface AppHeaderProps {
  title: string;
  theme: string;
  isHosted: boolean;
  onToggleSidebar: () => void;
  onActivateOverview: () => void;
  onImport: () => void;
  onTheme: (theme: string) => void;
}

export function AppHeader({
  title,
  theme,
  isHosted,
  onToggleSidebar,
  onActivateOverview,
  onImport,
  onTheme,
}: AppHeaderProps) {
  return (
    <header className="app-header">
      <IconButton label="Toggle collections" onClick={onToggleSidebar}>
        <Menu size={19} />
      </IconButton>
      <a
        className="brand"
        href="#"
        onClick={(event) => {
          event.preventDefault();
          onActivateOverview();
        }}
      >
        <img
          className="brand-logo"
          src={uiAssetUrl("openapi-ui.png")}
          alt="OpenAPI UI logo"
        />
        <span>OpenAPI UI</span>
      </a>
      <a
        className="github-link"
        href="https://github.com/jakubkozera/openapi-ui"
        target="_blank"
        rel="noreferrer"
        aria-label="Open OpenAPI UI on GitHub"
        title="Open OpenAPI UI on GitHub"
      >
        <Github size={19} />
      </a>
      <span className="header-divider" />
      <span className="header-title">{title}</span>
      <button className="text-button import-button" onClick={onImport}>
        <Upload size={15} />
        Import
      </button>
      {!isHosted && (
        <label className="theme-picker">
          <span>Theme</span>
          <select
            aria-label="Theme"
            value={theme}
            onChange={(event) => onTheme(event.target.value)}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark-plus">Dark+</option>
            <option value="dark-modern">Dark Modern</option>
            <option value="graphite">Graphite</option>
            <option value="github-light">GitHub Light</option>
            <option value="github-dark">GitHub Dark</option>
            <option value="visual-studio-light">Visual Studio Light</option>
            <option value="visual-studio-dark">Visual Studio Dark</option>
            <option value="contrast">High contrast</option>
          </select>
        </label>
      )}
    </header>
  );
}
