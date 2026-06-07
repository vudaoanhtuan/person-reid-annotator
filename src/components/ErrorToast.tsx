import { useEffect } from "react";
import { useDatasetStore } from "../store/useDatasetStore";

/** A small dismissible banner for surfacing command errors. */
export default function ErrorToast() {
  const error = useDatasetStore((s) => s.error);
  const setError = useDatasetStore((s) => s.setError);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 6000);
    return () => clearTimeout(t);
  }, [error, setError]);

  if (!error) return null;

  return (
    <div className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2">
      <div className="flex items-center gap-3 rounded-lg bg-red-600 px-4 py-2 text-sm text-white shadow-lg">
        <span className="max-w-md truncate">{error}</span>
        <button
          onClick={() => setError(null)}
          className="rounded px-1 text-white/80 hover:text-white"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
