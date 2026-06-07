import { useDatasetStore } from "../../store/useDatasetStore";

export default function SelectionToolbar() {
  const selectedPersonId = useDatasetStore((s) => s.selectedPersonId);
  const imageCount = useDatasetStore((s) => s.images.length);
  const selectedCount = useDatasetStore((s) => s.selectedImageNames.size);
  const clearSelection = useDatasetStore((s) => s.clearSelection);
  const deleteSelected = useDatasetStore((s) => s.deleteSelected);

  return (
    <div className="flex h-11 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4">
      <div className="flex items-center gap-2 text-sm">
        <span className="font-medium text-slate-800">
          {selectedPersonId ?? "No person selected"}
        </span>
        {selectedPersonId && (
          <span className="text-slate-400">
            {imageCount} image{imageCount === 1 ? "" : "s"}
          </span>
        )}
        {selectedCount > 0 && (
          <button
            onClick={clearSelection}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 transition-colors hover:bg-slate-50"
            title="Clear selection (Esc)"
          >
            Clear Selection ({selectedCount})
          </button>
        )}
      </div>
      {selectedCount > 0 && (
        <div className="flex items-center gap-2">
          <button
            onClick={() => void deleteSelected()}
            className="rounded-md bg-red-600 px-6 py-1.5 text-sm font-medium text-white transition-colors hover:bg-red-700"
            title="Delete selected (Delete/Backspace)"
          >
            Delete ({selectedCount})
          </button>
        </div>
      )}
    </div>
  );
}
