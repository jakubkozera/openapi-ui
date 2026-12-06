import React, { useDeferredValue, useRef, useState, type RefObject } from "react";
import {
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Search,
  Star,
  Upload,
  X,
} from "lucide-react";
import { METHODS } from "../../lib/api";
import { IconButton, Method } from "../../components";
import type { OpenApiDocument, Operation } from "../../types";
import {
  DEFAULT_SIDEBAR_WIDTH,
  MAX_SIDEBAR_WIDTH,
  MIN_SIDEBAR_WIDTH,
} from "./constants";

interface CollectionSidebarProps {
  spec: OpenApiDocument;
  operations: Operation[];
  activeId: string;
  view: string;
  favorites: string[];
  sidebarOpen: boolean;
  sidebarWidth: number;
  shellRef: RefObject<HTMLDivElement | null>;
  onCloseSidebar: () => void;
  onSidebarWidthChange: (updater: number | ((width: number) => number)) => void;
  onImport: () => void;
  onActivateOverview: () => void;
  onOpenOperation: (operation: Operation) => void;
}

export function CollectionSidebar({
  spec,
  operations,
  activeId,
  view,
  favorites,
  sidebarOpen,
  sidebarWidth,
  shellRef,
  onCloseSidebar,
  onSidebarWidthChange,
  onImport,
  onActivateOverview,
  onOpenOperation,
}: CollectionSidebarProps) {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [method, setMethod] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const requestTreeRef = useRef<HTMLDivElement>(null);

  const query = deferredSearch.toLowerCase().trim();
  const filtered = operations.filter(
    (item) =>
      (!method || item.method === method) &&
      (!onlyFavorites || favorites.includes(item.id)) &&
      `${item.method} ${item.path} ${item.summary || ""} ${item.operationId || ""} ${(item.tags || []).join(" ")}`
        .toLowerCase()
        .includes(query),
  );
  const groups = [
    ...new Set(filtered.map((item) => item.tags?.[0] || "Requests")),
  ];

  const toggleCollectionSections = () => {
    const sections = Array.from(
      requestTreeRef.current?.querySelectorAll("details") || [],
    );
    const shouldExpand = sections.some((section) => !section.open);
    sections.forEach((section) => {
      section.open = shouldExpand;
    });
  };

  return (
    <>
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close collections"
          onClick={onCloseSidebar}
        />
      )}
      <aside
        className={`collection-sidebar ${sidebarOpen ? "is-open" : ""}`}
        aria-label="Collection navigation"
      >
        <div className="sidebar-heading">
          <strong>Collections</strong>
          <IconButton label="Import collection" onClick={onImport}>
            <Upload size={16} />
          </IconButton>
        </div>
        <div className="search-field">
          <Search size={16} />
          <input
            aria-label="Search requests"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search requests"
          />
          {search && (
            <IconButton
              label="Clear request search"
              onClick={() => setSearch("")}
            >
              <X size={14} />
            </IconButton>
          )}
        </div>
        <div className="sidebar-filters">
          <select
            aria-label="Filter by HTTP method"
            value={method}
            onChange={(event) => setMethod(event.target.value)}
          >
            <option value="">All methods</option>
            {METHODS.map((value) => (
              <option value={value} key={value}>
                {value.toUpperCase()}
              </option>
            ))}
          </select>
          <IconButton
            label="Show favorites"
            aria-pressed={onlyFavorites}
            onClick={() => setOnlyFavorites(!onlyFavorites)}
          >
            <Star size={16} fill={onlyFavorites ? "currentColor" : "none"} />
          </IconButton>
        </div>
        <button
          className={`collection-root ${activeId === "overview" && view === "requests" ? "selected" : ""}`}
          onClick={() => {
            onActivateOverview();
            toggleCollectionSections();
          }}
        >
          <ChevronDown size={14} />
          <FolderOpen size={17} />
          <span>{spec.info?.title || "Collection"}</span>
          <span className="count">{operations.length}</span>
        </button>
        <div className="request-tree" ref={requestTreeRef}>
          {groups.map((group) => (
            <details key={`${group}:${query}:${method}:${onlyFavorites}`} open>
              <summary>
                <ChevronRight className="expand-chevron" size={14} />
                {group}
                <span>
                  {
                    filtered.filter(
                      (item) => (item.tags?.[0] || "Requests") === group,
                    ).length
                  }
                </span>
              </summary>
              {filtered
                .filter((item) => (item.tags?.[0] || "Requests") === group)
                .map((item) => (
                  <button
                    className={`tree-request ${activeId === item.id ? "selected" : ""}`}
                    key={item.id}
                    title={`${item.method.toUpperCase()} ${item.path}`}
                    onClick={() => onOpenOperation(item)}
                  >
                    <Method method={item.method} />
                    <span>{item.summary || item.path}</span>
                    {favorites.includes(item.id) && <Star size={12} />}
                  </button>
                ))}
            </details>
          ))}
          {filtered.length === 0 && (
            <p className="empty">No matching requests.</p>
          )}
        </div>
        <footer className="sidebar-footer">
          <span className="status-dot" />
          {operations.length} requests
          <span>v{spec.info?.version || "1.0"}</span>
        </footer>
      </aside>
      <div
        className="sidebar-resizer"
        role="separator"
        aria-label="Resize collection sidebar"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={MAX_SIDEBAR_WIDTH}
        aria-valuenow={sidebarWidth}
        tabIndex={0}
        onDoubleClick={() =>
          onSidebarWidthChange((width) =>
            width === 0 ? DEFAULT_SIDEBAR_WIDTH : 0,
          )
        }
        onKeyDown={(event) => {
          if (!["ArrowLeft", "ArrowRight", "Home"].includes(event.key)) return;
          event.preventDefault();
          if (event.key === "Home")
            onSidebarWidthChange(DEFAULT_SIDEBAR_WIDTH);
          else
            onSidebarWidthChange((width) => {
              const next = width + (event.key === "ArrowRight" ? 20 : -20);
              return next < MIN_SIDEBAR_WIDTH
                ? 0
                : Math.min(MAX_SIDEBAR_WIDTH, next);
            });
        }}
        onPointerDown={(event) => {
          event.preventDefault();
          const resize = (moveEvent: PointerEvent) => {
            const shellLeft =
              shellRef.current?.getBoundingClientRect().left || 0;
            const activityWidth = window.innerWidth <= 1100 ? 62 : 70;
            const next = moveEvent.clientX - shellLeft - activityWidth;
            onSidebarWidthChange(
              next < 140
                ? 0
                : Math.min(
                    MAX_SIDEBAR_WIDTH,
                    Math.max(MIN_SIDEBAR_WIDTH, next),
                  ),
            );
          };
          const stop = () => {
            window.removeEventListener("pointermove", resize);
            window.removeEventListener("pointerup", stop);
          };
          window.addEventListener("pointermove", resize);
          window.addEventListener("pointerup", stop);
        }}
      />
    </>
  );
}
