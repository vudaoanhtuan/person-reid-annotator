import { create } from "zustand";
import * as api from "../ipc/commands";
import type { ImageEntry } from "../types/models";
import { rangeBetween } from "../lib/selection";

interface DatasetState {
  // ---- dataset ----
  root: string | null;
  imagesDir: string | null;
  trashDir: string | null;
  totalPersons: number;

  // ---- persons ----
  personIds: string[];
  /** In-memory set of persons that have been opened this session. */
  viewedIds: Set<string>;
  selectedPersonId: string | null;

  // ---- current person content ----
  images: ImageEntry[];
  trashImages: ImageEntry[];
  loadingImages: boolean;

  // ---- center workspace selection (multi) ----
  selectedImageNames: Set<string>;
  /** Anchor index for shift-range selection over `images`. */
  lastClickedIndex: number | null;

  // ---- trash selection (single) ----
  selectedTrashName: string | null;

  // ---- error surface ----
  error: string | null;

  // ---- actions ----
  openDataset: (root: string) => Promise<void>;
  closeDataset: () => Promise<void>;
  selectPerson: (id: string) => Promise<void>;
  refreshCurrentPerson: () => Promise<void>;

  clearSelection: () => void;
  clickImage: (index: number, mods: { shift: boolean; meta: boolean }) => void;
  setSelection: (names: string[]) => void;

  deleteSelected: () => Promise<void>;
  undeleteTrash: (name: string) => Promise<void>;
  deletePerson: (id: string) => Promise<void>;

  selectTrash: (name: string | null) => void;
  setError: (msg: string | null) => void;
}

export const useDatasetStore = create<DatasetState>((set, get) => ({
  root: null,
  imagesDir: null,
  trashDir: null,
  totalPersons: 0,

  personIds: [],
  viewedIds: new Set(),
  selectedPersonId: null,

  images: [],
  trashImages: [],
  loadingImages: false,

  selectedImageNames: new Set(),
  lastClickedIndex: null,

  selectedTrashName: null,

  error: null,

  openDataset: async (root) => {
    try {
      const info = await api.openDataset(root);
      const page = await api.listPersons();
      set({
        root: info.root,
        imagesDir: info.imagesDir,
        trashDir: info.trashDir,
        totalPersons: info.totalPersons,
        personIds: page.items,
        viewedIds: new Set(),
        selectedPersonId: null,
        images: [],
        trashImages: [],
        selectedImageNames: new Set(),
        lastClickedIndex: null,
        selectedTrashName: null,
        error: null,
      });
    } catch (e) {
      set({ error: String(e) });
    }
  },

  closeDataset: async () => {
    try {
      await api.closeDataset();
    } catch {
      // ignore — clearing local state regardless
    }
    set({
      root: null,
      imagesDir: null,
      trashDir: null,
      totalPersons: 0,
      personIds: [],
      viewedIds: new Set(),
      selectedPersonId: null,
      images: [],
      trashImages: [],
      selectedImageNames: new Set(),
      lastClickedIndex: null,
      selectedTrashName: null,
      error: null,
    });
  },

  selectPerson: async (id) => {
    const { selectedPersonId, viewedIds } = get();
    if (selectedPersonId === id) return;
    // Mark viewed immediately for snappy UI feedback.
    const nextViewed = new Set(viewedIds);
    nextViewed.add(id);
    set({
      selectedPersonId: id,
      viewedIds: nextViewed,
      loadingImages: true,
      images: [],
      trashImages: [],
      selectedImageNames: new Set(),
      lastClickedIndex: null,
      selectedTrashName: null,
    });
    try {
      const [images, trashImages] = await Promise.all([
        api.listImages(id),
        api.listTrash(id),
      ]);
      // Guard against a race where the user switched persons mid-load.
      if (get().selectedPersonId !== id) return;
      set({ images, trashImages, loadingImages: false });
    } catch (e) {
      if (get().selectedPersonId !== id) return;
      set({ loadingImages: false, error: String(e) });
    }
  },

  refreshCurrentPerson: async () => {
    const id = get().selectedPersonId;
    if (!id) return;
    try {
      const [images, trashImages] = await Promise.all([
        api.listImages(id),
        api.listTrash(id),
      ]);
      if (get().selectedPersonId !== id) return;
      set({ images, trashImages });
    } catch (e) {
      set({ error: String(e) });
    }
  },

  clearSelection: () =>
    set({ selectedImageNames: new Set(), lastClickedIndex: null }),

  clickImage: (index, mods) => {
    const { images, selectedImageNames, lastClickedIndex } = get();
    const entry = images[index];
    if (!entry) return;

    if (mods.shift && lastClickedIndex !== null) {
      // Contiguous range from the anchor over the alpha-sorted images.
      const range = rangeBetween(lastClickedIndex, index);
      const next = new Set(selectedImageNames);
      for (const i of range) {
        const e = images[i];
        if (e) next.add(e.name);
      }
      set({ selectedImageNames: next });
      return;
    }

    // Click toggles this image; click again to deselect. Move the anchor here.
    const next = new Set(selectedImageNames);
    if (next.has(entry.name)) next.delete(entry.name);
    else next.add(entry.name);
    set({ selectedImageNames: next, lastClickedIndex: index });
  },

  setSelection: (names) =>
    set({ selectedImageNames: new Set(names) }),

  deleteSelected: async () => {
    const { selectedPersonId, selectedImageNames } = get();
    if (!selectedPersonId || selectedImageNames.size === 0) return;
    const names = [...selectedImageNames];
    try {
      const result = await api.moveToTrash(selectedPersonId, names);
      // Reflect the move locally.
      set((s) => ({
        images: s.images.filter((img) => !selectedImageNames.has(img.name)),
        selectedImageNames: new Set(),
        lastClickedIndex: null,
      }));
      if (result.personDirRemoved) {
        // Person folder is gone: drop it from the sidebar and clear panes.
        set((s) => ({
          personIds: s.personIds.filter((p) => p !== selectedPersonId),
          totalPersons: Math.max(0, s.totalPersons - 1),
          selectedPersonId: null,
          images: [],
          trashImages: [],
        }));
      } else {
        // Otherwise refresh trash so the moved files appear there.
        await get().refreshCurrentPerson();
      }
    } catch (e) {
      set({ error: String(e) });
    }
  },

  undeleteTrash: async (name) => {
    const { selectedPersonId } = get();
    if (!selectedPersonId) return;
    try {
      const result = await api.undelete(selectedPersonId, name);
      if (result.personRestored) {
        // Re-insert the person into the sidebar in sorted position.
        set((s) => {
          if (s.personIds.includes(selectedPersonId)) return {};
          const next = [...s.personIds, selectedPersonId].sort();
          return { personIds: next, totalPersons: s.totalPersons + 1 };
        });
      }
      set({ selectedTrashName: null });
      await get().refreshCurrentPerson();
    } catch (e) {
      set({ error: String(e) });
    }
  },

  deletePerson: async (id) => {
    try {
      await api.deletePerson(id);
      set((s) => {
        const wasSelected = s.selectedPersonId === id;
        return {
          personIds: s.personIds.filter((p) => p !== id),
          totalPersons: Math.max(0, s.totalPersons - 1),
          ...(wasSelected
            ? {
                selectedPersonId: null,
                images: [],
                trashImages: [],
                selectedImageNames: new Set<string>(),
                lastClickedIndex: null,
                selectedTrashName: null,
              }
            : {}),
        };
      });
    } catch (e) {
      set({ error: String(e) });
    }
  },

  selectTrash: (name) => set({ selectedTrashName: name }),
  setError: (msg) => set({ error: msg }),
}));
