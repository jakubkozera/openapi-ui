import {
  Braces,
  Code2,
  FolderOpen,
  History as HistoryIcon,
  KeyRound,
} from "lucide-react";
import { PlayIcon } from "../../components";
import type { StorageLike } from "../../types";

export const WORKSPACE_TOOLS = [
  { id: "requests", label: "Collections", icon: FolderOpen },
  { id: "history", label: "History", icon: HistoryIcon },
  { id: "variables", label: "Variables", icon: Braces },
  { id: "auth", label: "Authorization", icon: KeyRound },
  { id: "runner", label: "Runner", icon: PlayIcon },
  { id: "code", label: "Code", icon: Code2 },
];

export const SIDEBAR_WIDTH_KEY = "openapi-ui:sidebar-width";
export const REQUEST_LAYOUT_KEY = "openapi-ui:request-layout";
export const REQUEST_SPLIT_KEY = "openapi-ui:request-split";
export const DEFAULT_SIDEBAR_WIDTH = 280;
export const MIN_SIDEBAR_WIDTH = 180;
export const MAX_SIDEBAR_WIDTH = 520;

export function storedNumber(
  storage: StorageLike,
  key: string,
  fallback: number,
) {
  const stored = storage.getItem(key);
  if (stored === null) return fallback;
  const value = Number(stored);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

export function uiAssetUrl(asset: string) {
  const uiPath = location.pathname.replace(/\/+$/, "");
  return `${uiPath}/${asset}`;
}
