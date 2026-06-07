import { create } from "zustand";
import type { PanelImperativeHandle } from "react-resizable-panels";

/**
 * Holds the imperative handles for the collapsible sidebars so that keyboard
 * shortcuts and menus can toggle them without threading refs through the tree.
 * Sizes/collapsed state themselves are persisted by the layout's
 * `useDefaultLayout` (localStorage); this store only drives collapse/expand.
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
}));
