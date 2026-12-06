import React from "react";
import { WORKSPACE_TOOLS } from "./constants";

interface ActivityBarProps {
  view: string;
  onSelect: (view: string) => void;
}

export function ActivityBar({ view, onSelect }: ActivityBarProps) {
  return (
    <nav className="activity-bar" aria-label="Workspace tools">
      {WORKSPACE_TOOLS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          title={label}
          aria-label={label}
          aria-current={view === id ? "page" : undefined}
          onClick={() => onSelect(id)}
        >
          <Icon size={20} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
