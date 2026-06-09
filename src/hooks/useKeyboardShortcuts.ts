import { useEffect } from "react";
import { useDatasetStore } from "../store/useDatasetStore";
import { useLayoutStore } from "../store/useLayoutStore";
import { pickAndOpenDataset } from "../lib/openDataset";

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable;
}

/** Global keyboard shortcuts: Cmd/Ctrl+O, Cmd/Ctrl+B, Cmd/Ctrl +/-/0 (image size), Space, Arrow keys, Delete/Backspace. */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const store = useDatasetStore.getState();

      // Cmd/Ctrl + O → open dataset
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "o") {
        e.preventDefault();
        void pickAndOpenDataset();
        return;
      }

      // Cmd/Ctrl + B → toggle left sidebar; add Alt → toggle right sidebar
      // (VSCode-style). No-ops when the workspace (and its panels) aren't mounted.
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        const layout = useLayoutStore.getState();
        if (e.altKey) layout.toggleRight();
        else layout.toggleLeft();
        return;
      }

      // Cmd/Ctrl + =/+ → increase image cell size; -/_ → decrease; 0 → reset.
      if (e.metaKey || e.ctrlKey) {
        const layout = useLayoutStore.getState();
        if (e.key === "=" || e.key === "+") {
          e.preventDefault();
          layout.increaseCellSize();
          return;
        }
        if (e.key === "-" || e.key === "_") {
          e.preventDefault();
          layout.decreaseCellSize();
          return;
        }
        if (e.key === "0") {
          e.preventDefault();
          layout.resetCellSize();
          return;
        }
      }

      // Only the remaining shortcuts require an open dataset.
      if (!store.root) return;

      // Space / ArrowRight → next person; Shift+Space / ArrowLeft → previous person.
      if (e.key === " " || e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const { personIds, selectedPersonId } = store;
        if (personIds.length === 0) return;
        const backward = e.key === "ArrowLeft" || (e.key === " " && e.shiftKey);
        const current = selectedPersonId
          ? personIds.indexOf(selectedPersonId)
          : -1;
        const next = backward
          ? (current <= 0 ? personIds.length : current) - 1
          : (current + 1) % personIds.length;
        void store.selectPerson(personIds[next]);
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        if (store.selectedImageNames.size > 0) {
          e.preventDefault();
          void store.deleteSelected();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
