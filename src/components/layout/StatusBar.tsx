import { useDatasetStore } from "../../store/useDatasetStore";

export default function StatusBar() {
  const root = useDatasetStore((s) => s.root);
  const totalPersons = useDatasetStore((s) => s.totalPersons);
  const viewedCount = useDatasetStore((s) => s.viewedIds.size);
  const unviewed = Math.max(0, totalPersons - viewedCount);

  return (
    <div className="flex h-7 shrink-0 items-center justify-between border-t border-slate-200 bg-white px-3 text-xs text-slate-500">
      <span className="truncate" title={root ?? ""}>
        {root}
      </span>
      <span className="shrink-0 pl-4 font-medium tabular-nums">
        <span className="text-slate-700">{viewedCount}</span> viewed /{" "}
        <span className="text-slate-700">{unviewed}</span> unviewed
        <span className="mx-1.5 text-slate-300">|</span>
        Total: <span className="text-slate-700">{totalPersons}</span>
      </span>
    </div>
  );
}
