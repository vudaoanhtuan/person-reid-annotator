import { create } from "zustand";
import type { PanelImperativeHandle } from "react-resizable-panels";

/** Default (minimum) image-cell dimensions and the per-step growth in px. */
export const BASE_CELL_W = 170;
export const BASE_CELL_H = 280;
export const CELL_STEP_PX = 10;
/** Largest step, capping cell width at BASE_CELL_W + MAX_CELL_STEP * CELL_STEP_PX. */
export const MAX_CELL_STEP = 30;

/**
 * Image-cell dimensions for a given zoom step, growing width by 10px per step
 * with height tracking proportionally to keep the original portrait ratio.
 */
export function cellDims(step: number): { w: number; h: number } {
  const w = BASE_CELL_W + step * CELL_STEP_PX;
  return { w, h: Math.round((w * BASE_CELL_H) / BASE_CELL_W) };
}

/**
 * Holds the imperative handles for the collapsible sidebars so that keyboard
 * shortcuts and menus can toggle them without threading refs through the tree.
 * Sizes/collapsed state themselves are persisted by the layout's
 * `useDefaultLayout` (localStorage); this store only drives collapse/expand.
 *
 * Also holds the per-session image-cell zoom step (in-memory only — resets on
 * app restart); the current size is the minimum, growable in 10px steps.
 */
interface LayoutState {
  leftPanel: PanelImperativeHandle | null;
  rightPanel: PanelImperativeHandle | null;
  setLeftPanel: (panel: PanelImperativeHandle | null) => void;
  setRightPanel: (panel: PanelImperativeHandle | null) => void;
  toggleLeft: () => void;
  toggleRight: () => void;
  /** Expand the right sidebar if it is currently collapsed. */
  showRight: () => void;
  /** Image-cell zoom step (0 = default/minimum size, capped at MAX_CELL_STEP). */
  cellStep: number;
  increaseCellSize: () => void;
  decreaseCellSize: () => void;
  resetCellSize: () => void;
}

function toggle(panel: PanelImperativeHandle | null) {
  if (!panel) return;
  if (panel.isCollapsed()) panel.expand();
  else panel.collapse();
}

export const useLayoutStore = create<LayoutState>((set, get) => ({
  leftPanel: null,
  rightPanel: null,
  setLeftPanel: (panel) => set({ leftPanel: panel }),
  setRightPanel: (panel) => set({ rightPanel: panel }),
  toggleLeft: () => toggle(get().leftPanel),
  toggleRight: () => toggle(get().rightPanel),
  showRight: () => {
    const panel = get().rightPanel;
    if (panel && panel.isCollapsed()) panel.expand();
  },
  cellStep: 0,
  increaseCellSize: () =>
    set((s) => ({ cellStep: Math.min(MAX_CELL_STEP, s.cellStep + 1) })),
  decreaseCellSize: () =>
    set((s) => ({ cellStep: Math.max(0, s.cellStep - 1) })),
  resetCellSize: () => set({ cellStep: 0 }),
}));
