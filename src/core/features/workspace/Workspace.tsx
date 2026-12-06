import React, { useEffect, useReducer, useRef, useState } from "react";
import { getOperations, makeDraft, serverUrl } from "../../lib/api";
import { completeAuthorization } from "../../lib/oauth";
import { migrateLegacy, readJson } from "../../lib/platform";
import {
  persistWorkspace,
  restoreWorkspace,
  workspaceKey,
  workspaceReducer,
} from "../../lib/workspace";
import type {
  Credentials,
  Draft,
  Notify,
  OpenApiDocument,
  Operation,
  RequestCollection,
  SavedRequest,
  StorageLike,
} from "../../types";
import { Authorization } from "../authorization/Authorization";
import { CodeTools } from "../code/CodeTools";
import { History } from "../history/History";
import { Overview } from "../overview/Overview";
import { RequestView } from "../request/RequestView";
import { Runner } from "../runner/Runner";
import { Variables } from "../variables/Variables";
import { ActivityBar } from "./ActivityBar";
import { AppHeader } from "./AppHeader";
import { CollectionSidebar } from "./CollectionSidebar";
import {
  DEFAULT_SIDEBAR_WIDTH,
  REQUEST_LAYOUT_KEY,
  REQUEST_SPLIT_KEY,
  SIDEBAR_WIDTH_KEY,
  storedNumber,
  WORKSPACE_TOOLS,
} from "./constants";
import { RequestTabsBar } from "./RequestTabsBar";
import { ServerBar } from "./ServerBar";
import { useRequestExecution } from "./useRequestExecution";

export interface WorkspaceProps {
  spec: OpenApiDocument;
  source: string;
  storage: StorageLike;
  theme: string;
  onTheme: (theme: string) => void;
  notify: Notify;
  onImport: () => void;
}

export function Workspace({
  spec,
  source,
  storage,
  theme,
  onTheme,
  notify,
  onImport,
}: WorkspaceProps) {
  const operations = getOperations(spec) as Operation[];
  const key = workspaceKey(source, spec);
  const [state, dispatch] = useReducer(workspaceReducer, null, () => {
    const restored = restoreWorkspace(storage, key, operations);
    const migrated = !storage.getItem(key)
      ? migrateLegacy(storage, spec, operations, makeDraft)
      : {};
    return {
      ...restored,
      ...migrated,
      tabs: restored.tabs.map((tab: any) => ({
        ...tab,
        draft: {
          ...makeDraft(
            operations.find((operation) => operation.id === tab.id),
            spec,
          ),
          ...tab.draft,
        },
      })),
    };
  });
  const [view, setView] = useState("requests");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(() =>
    storedNumber(storage, SIDEBAR_WIDTH_KEY, DEFAULT_SIDEBAR_WIDTH),
  );
  const [requestLayout, setRequestLayout] = useState<"stacked" | "columns">(
    () =>
      storage.getItem(REQUEST_LAYOUT_KEY) === "columns" ? "columns" : "stacked",
  );
  const [requestSplit, setRequestSplit] = useState(() =>
    Math.min(80, Math.max(20, storedNumber(storage, REQUEST_SPLIT_KEY, 58))),
  );
  const shellRef = useRef<HTMLDivElement>(null);
  const [savedRequest, setSavedRequest] = useState<SavedRequest | null>(null);
  const [storageFailed, setStorageFailed] = useState(false);
  const stateRef = useRef(state);
  const sessionCredentials = useRef(`${key}:credentials`);
  const [remember, setRemember] = useState(
    () => !!readJson(storage, sessionCredentials.current, null),
  );
  const [credentials, setCredentials] = useState<Credentials>(() =>
    readJson(storage, sessionCredentials.current, {}),
  );

  const active = state.tabs.find((tab: any) => tab.id === state.active);
  const operation = operations.find((item) => item.id === state.active);
  const rawBase = document.querySelector<HTMLMetaElement>(
    'meta[name="openapi-base-url"]',
  )?.content;
  const defaultServer = serverUrl(
    operation?.servers ? { ...spec, servers: operation.servers } : spec,
    source,
    rawBase && !rawBase.startsWith("#")
      ? rawBase
      : /^https?:/.test(location.origin)
        ? location.origin
        : "http://localhost",
  );
  const server = state.server ?? defaultServer;
  stateRef.current = state;

  const { responses, pending, files, execute, send, cancel, setFile, clearTabs } =
    useRequestExecution({
      spec,
      server,
      credentials,
      stateRef,
      dispatch,
      notify,
    });

  const closeTabs = (ids: string[], action: { type: string; id: string }) => {
    if (!ids.length) return;
    clearTabs(ids);
    dispatch(action);
  };

  useEffect(() => {
    setStorageFailed(!persistWorkspace(storage, key, state));
  }, [state]);
  useEffect(() => {
    try {
      storage.setItem(SIDEBAR_WIDTH_KEY, String(sidebarWidth));
    } catch {
      /* Resizing remains available when storage is unavailable. */
    }
  }, [sidebarWidth, storage]);
  useEffect(() => {
    try {
      storage.setItem(REQUEST_LAYOUT_KEY, requestLayout);
      storage.setItem(REQUEST_SPLIT_KEY, String(requestSplit));
    } catch {
      /* Layout remains usable when storage is unavailable. */
    }
  }, [requestLayout, requestSplit, storage]);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "workspaceSaveError") setStorageFailed(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  useEffect(() => {
    try {
      if (remember)
        storage.setItem(
          sessionCredentials.current,
          JSON.stringify(credentials),
        );
      else storage.removeItem(sessionCredentials.current);
    } catch {
      notify("Credentials could not be saved.", true);
    }
  }, [credentials, remember]);
  useEffect(() => {
    let mounted = true;
    completeAuthorization(location.href)
      .then((result) => {
        if (!result || !mounted) return;
        if (result.workspace !== key) {
          notify("OAuth callback belongs to another collection.", true);
          return;
        }
        setCredentials((previous) => ({
          ...previous,
          [result.scheme]: result.credential,
        }));
        history.replaceState(null, "", location.pathname);
        notify("Authorization completed");
      })
      .catch((error) => notify(error.message, true));
    return () => {
      mounted = false;
    };
  }, []);
  useEffect(() => {
    const navigate = () => {
      let hash;
      try {
        hash = decodeURIComponent(location.hash.slice(1));
      } catch {
        return;
      }
      const match = operations.find(
        (item) =>
          `${item.method}-${item.path}` === hash ||
          `${item.method}-${item.path.replace(/[{}]/g, "")}` === hash,
      );
      if (match) openOperation(match);
    };
    navigate();
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);

  function openOperation(
    item?: Operation,
    draft?: Draft,
    saved?: SavedRequest,
  ) {
    if (!item) {
      notify("This operation is no longer present in the specification.", true);
      return;
    }
    dispatch({
      type: "open",
      id: item.id,
      draft: draft || makeDraft(item, spec),
    });
    if (draft) dispatch({ type: "draft", id: item.id, patch: draft });
    setSavedRequest(saved ? { ...saved, operationId: item.id } : null);
    setView("requests");
    setSidebarOpen(false);
  }

  function addTabToRunner(tabId: string) {
    const tab = state.tabs.find((item: any) => item.id === tabId);
    const tabOperation = operations.find((item) => item.id === tabId);
    if (!tab || !tabOperation) return;
    const collection = state.collections[0] || {
      id: crypto.randomUUID(),
      name: spec.info?.title || "Collection",
      requests: [],
      delay: 0,
    };
    const request = {
      id: crypto.randomUUID(),
      operationId: tabOperation.id,
      draft: structuredClone(tab.draft),
      enabled: true,
    };
    const updated = {
      ...collection,
      requests: [...collection.requests, request],
    };
    dispatch({
      type: "update",
      patch: {
        collections: state.collections.length
          ? state.collections.map((item: any) =>
              item.id === collection.id ? updated : item,
            )
          : [updated],
      },
    });
    notify(`Added to ${collection.name}`);
  }

  function activate(id: string) {
    dispatch({ type: "activate", id });
    setView("requests");
    setSidebarOpen(false);
  }

  const host =
    !!window.openapiHost || document.body.className.includes("vscode-");

  return (
    <div
      ref={shellRef}
      className="app-shell"
      style={{ "--sidebar-width": `${sidebarWidth}px` } as React.CSSProperties}
    >
      <AppHeader
        title={spec.info?.title || "Collection"}
        theme={theme}
        isHosted={host}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        onActivateOverview={() => activate("overview")}
        onImport={onImport}
        onTheme={onTheme}
      />
      <ActivityBar
        view={view}
        onSelect={(id) => {
          setView(id);
          setSidebarOpen(false);
        }}
      />
      <CollectionSidebar
        spec={spec}
        operations={operations}
        activeId={state.active}
        view={view}
        favorites={state.favorites}
        sidebarOpen={sidebarOpen}
        sidebarWidth={sidebarWidth}
        shellRef={shellRef}
        onCloseSidebar={() => setSidebarOpen(false)}
        onSidebarWidthChange={setSidebarWidth}
        onImport={onImport}
        onActivateOverview={() => activate("overview")}
        onOpenOperation={(item) => openOperation(item)}
      />
      <main className="workspace-main">
        <RequestTabsBar
          tabs={state.tabs}
          operations={operations}
          activeId={state.active}
          view={view}
          pending={pending}
          favorites={state.favorites}
          onActivate={activate}
          onCloseTabs={closeTabs}
          onToggleFavorite={(id) => dispatch({ type: "favorite", id })}
          onAddToRunner={addTabToRunner}
        />
        <ServerBar
          spec={spec}
          source={source}
          operation={operation}
          server={server}
          defaultServer={defaultServer}
          variables={state.variables}
          onServerChange={(nextServer) =>
            dispatch({ type: "update", patch: { server: nextServer } })
          }
        />
        {storageFailed && (
          <p role="alert" className="error-banner">
            Session could not be saved. Browser storage is unavailable or full.
          </p>
        )}
        {savedRequest &&
          operation &&
          savedRequest.operationId === operation.id &&
          view === "requests" && (
            <div className="saved-request-bar">
              <span>Editing a saved collection request</span>
              <button
                onClick={() => {
                  dispatch({
                    type: "update",
                    patch: {
                      collections: state.collections.map((collection: any) =>
                        collection.id === savedRequest.collectionId
                          ? {
                              ...collection,
                              requests: collection.requests.map(
                                (request: any) =>
                                  request.id === savedRequest.requestId
                                    ? {
                                        ...request,
                                        draft: structuredClone(active.draft),
                                      }
                                    : request,
                              ),
                            }
                          : collection,
                      ),
                    },
                  });
                  notify("Collection request updated");
                }}
              >
                Save to collection
              </button>
            </div>
          )}
        <div className="workspace-content">
          {view === "requests" &&
            (active && operation ? (
              <RequestView
                key={operation.id}
                operation={operation}
                spec={spec}
                draft={active.draft}
                variables={state.variables}
                outputDefinitions={[
                  ...state.tabs.flatMap(
                    (tab: { draft: Draft }) => tab.draft.outputs || [],
                  ),
                  ...state.collections.flatMap(
                    (collection: RequestCollection) =>
                      collection.requests.flatMap(
                        (request) => request.draft.outputs || [],
                      ),
                  ),
                ]}
                onChange={(patch) =>
                  dispatch({ type: "draft", id: operation.id, patch })
                }
                onSend={(requestFiles) =>
                  send(operation, active.draft, requestFiles)
                }
                onCancel={() => cancel(operation.id)}
                response={responses[operation.id]}
                pending={pending[operation.id]}
                favorite={state.favorites.includes(operation.id)}
                onFavorite={() =>
                  dispatch({ type: "favorite", id: operation.id })
                }
                onAddToCollection={() => addTabToRunner(operation.id)}
                notify={notify}
                files={files[operation.id] || {}}
                onFile={(name, file) => setFile(operation.id, name, file)}
                onAuth={() => setView("auth")}
                layout={requestLayout}
                split={requestSplit}
                onLayoutChange={setRequestLayout}
                onSplitChange={setRequestSplit}
              />
            ) : (
              <Overview
                spec={spec}
                operations={operations}
                onOpen={openOperation}
                onRunner={() => {
                  if (!state.collections.length)
                    dispatch({
                      type: "update",
                      patch: {
                        collections: [
                          {
                            id: crypto.randomUUID(),
                            name: spec.info?.title || "Collection",
                            requests: operations.map((item) => ({
                              id: crypto.randomUUID(),
                              operationId: item.id,
                              draft: makeDraft(item, spec),
                              enabled: true,
                            })),
                            delay: 0,
                          },
                        ],
                      },
                    });
                  setView("runner");
                }}
              />
            ))}
          {view === "variables" && (
            <Variables
              variables={state.variables}
              onChange={(variables) =>
                dispatch({ type: "update", patch: { variables } })
              }
            />
          )}
          {view === "history" && (
            <History
              history={state.history}
              onOpen={(id) =>
                openOperation(operations.find((item) => item.id === id))
              }
              onClear={() =>
                dispatch({ type: "update", patch: { history: [] } })
              }
            />
          )}
          {view === "auth" && (
            <Authorization
              spec={spec}
              credentials={credentials}
              onChange={setCredentials}
              workspace={key}
              remember={remember}
              onRemember={setRemember}
              notify={notify}
              operation={operation}
              enabled={active?.draft.authEnabled}
              onEnabled={(authEnabled) =>
                operation &&
                dispatch({
                  type: "draft",
                  id: operation.id,
                  patch: { authEnabled },
                })
              }
            />
          )}
          {view === "runner" && (
            <Runner
              collections={state.collections}
              onChange={(collections) =>
                dispatch({ type: "update", patch: { collections } })
              }
              operations={operations}
              onOpen={openOperation}
              execute={execute}
              variables={state.variables}
              notify={notify}
            />
          )}
          {view === "code" && (
            <CodeTools
              spec={spec}
              operation={operation}
              draft={active?.draft}
              server={server}
              variables={state.variables}
              credentials={credentials}
              notify={notify}
            />
          )}
        </div>
        <footer className="workspace-status">
          <span>
            {view === "requests"
              ? active && operation
                ? `${operation.method.toUpperCase()} ${operation.path}`
                : "Collection overview"
              : WORKSPACE_TOOLS.find((tool) => tool.id === view)?.label}
          </span>
          <span>{state.tabs.length} open tabs</span>
          <span>{storageFailed ? "Not saved" : "Session saved"}</span>
        </footer>
      </main>
    </div>
  );
}
