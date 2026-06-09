import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { useDatasetStore } from "../store/useDatasetStore";
import { useLayoutStore } from "../store/useLayoutStore";
import { pickAndOpenDataset } from "../lib/openDataset";

/** Wires the native File / View menu events to dataset and layout actions. */
export function useNativeMenu() {
  useEffect(() => {
    const unlistenOpen = listen("menu://open-dataset", () => {
      void pickAndOpenDataset();
    });
    const unlistenClose = listen("menu://close-dataset", () => {
      void useDatasetStore.getState().closeDataset();
    });
    const unlistenToggleLeft = listen("menu://toggle-left", () => {
      useLayoutStore.getState().toggleLeft();
    });
    const unlistenToggleRight = listen("menu://toggle-right", () => {
      useLayoutStore.getState().toggleRight();
    });
    const unlistenIncreaseCell = listen("menu://increase-cell", () => {
      useLayoutStore.getState().increaseCellSize();
    });
    const unlistenDecreaseCell = listen("menu://decrease-cell", () => {
      useLayoutStore.getState().decreaseCellSize();
    });
    const unlistenResetCell = listen("menu://reset-cell", () => {
      useLayoutStore.getState().resetCellSize();
    });
    return () => {
      void unlistenOpen.then((f) => f());
      void unlistenClose.then((f) => f());
      void unlistenToggleLeft.then((f) => f());
      void unlistenToggleRight.then((f) => f());
      void unlistenIncreaseCell.then((f) => f());
      void unlistenDecreaseCell.then((f) => f());
      void unlistenResetCell.then((f) => f());
    };
  }, []);
}
