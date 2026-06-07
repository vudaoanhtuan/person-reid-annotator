import { useDatasetStore } from "../../store/useDatasetStore";

export default function SelectionToolbar() {
  const selectedPersonId = useDatasetStore((s) => s.selectedPersonId);
  const imageCount = useDatasetStore((s) => s.images.length);
  const selectedCount = useDatasetStore((s) => s.selectedImageNames.size);
  const clearSelection = useDatasetStore((s) => s.clearSelection);
  const deleteSelected = useDatasetStore((s) => s.deleteSelected);

  return (
    <div className="flex h-11 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4">
      <div className="flex items-baseline gap-2 text-sm">
        <span className="font-medium text-slate-800">
          {selectedPersonId ?? "No person selected"}
        </span>
        {selectedPersonId && (
          <span className="text-slate-400">
            {imageCount} image{imageCount === 1 ? "" : "s"}
            {selectedCount > 0 && (
              <span className="text-blue-600"> · {selectedCount} selected</span>
            )}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={clearSelection}
          disabled={selectedCount === 0}
          className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          title="Clear selection (Esc)"
        >
          Clear Selection
        </button>
        <button
          onClick={() => void deleteSelected()}
          disabled={selectedCount === 0}
          className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
          title="Delete selected (Delete/Backspace)"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
