import React, { useState } from "react";
import { House, X } from "lucide-react";
import { IconButton, Method } from "../../components";
import type { Operation } from "../../types";
import { RequestTabContextMenu } from "./RequestTabContextMenu";

interface RequestTab {
  id: string;
}

interface RequestTabsBarProps {
  tabs: RequestTab[];
  operations: Operation[];
  activeId: string;
  view: string;
  pending: Record<string, boolean>;
  favorites: string[];
  onActivate: (id: string) => void;
  onCloseTabs: (ids: string[], action: { type: string; id: string }) => void;
  onToggleFavorite: (id: string) => void;
  onAddToRunner: (id: string) => void;
}

export function RequestTabsBar({
  tabs,
  operations,
  activeId,
  view,
  pending,
  favorites,
  onActivate,
  onCloseTabs,
  onToggleFavorite,
  onAddToRunner,
}: RequestTabsBarProps) {
  const [contextMenu, setContextMenu] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);

  return (
    <>
      <div
        className="request-tabs"
        role="tablist"
        aria-label="Open requests"
        onKeyDown={(event) => {
          const current = event.target as HTMLElement;
          if (
            !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) ||
            current.getAttribute("role") !== "tab"
          )
            return;
          const tabElements = [
            ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
              '[role="tab"]',
            ),
          ];
          const index = tabElements.indexOf(current as HTMLButtonElement);
          const target =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? tabElements.length - 1
                : (index +
                    (event.key === "ArrowRight" ? 1 : -1) +
                    tabElements.length) %
                  tabElements.length;
          event.preventDefault();
          tabElements[target].focus();
          tabElements[target].click();
        }}
      >
        <button
          role="tab"
          aria-selected={activeId === "overview" && view === "requests"}
          onClick={() => onActivate("overview")}
        >
          <House size={15} />
          Overview
        </button>
        {tabs.map((tab) => {
          const item = operations.find((candidate) => candidate.id === tab.id);
          if (!item) return null;
          return (
            <div
              className={`request-tab ${activeId === tab.id && view === "requests" ? "active" : ""}`}
              key={tab.id}
              onContextMenu={(event) => {
                event.preventDefault();
                setContextMenu({
                  id: tab.id,
                  x: event.clientX,
                  y: event.clientY,
                });
              }}
            >
              <button
                role="tab"
                aria-selected={activeId === tab.id && view === "requests"}
                onClick={() => onActivate(tab.id)}
                title={`${item.method.toUpperCase()} ${item.path}`}
              >
                <Method method={item.method} />
                <span>{item.summary || item.path}</span>
                {pending[item.id] && <span className="pending-dot" />}
              </button>
              <IconButton
                label={`Close ${item.summary || item.path}`}
                onClick={() =>
                  onCloseTabs([tab.id], { type: "close", id: tab.id })
                }
              >
                <X size={14} />
              </IconButton>
            </div>
          );
        })}
      </div>
      {contextMenu && (
        <RequestTabContextMenu
          tabs={tabs}
          tabId={contextMenu.id}
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          isFavorite={favorites.includes(contextMenu.id)}
          onFavorite={() => {
            onToggleFavorite(contextMenu.id);
            setContextMenu(null);
          }}
          onAddToRunner={() => {
            onAddToRunner(contextMenu.id);
            setContextMenu(null);
          }}
          onAction={(action, ids) => {
            onCloseTabs(ids, { type: action, id: contextMenu.id });
            setContextMenu(null);
          }}
        />
      )}
    </>
  );
}
