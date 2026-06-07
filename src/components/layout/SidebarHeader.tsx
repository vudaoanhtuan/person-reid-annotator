/** Shared chrome for the left/right sidebars: title, optional count, collapse button. */
export default function SidebarHeader({
  title,
  count,
  side,
  onCollapse,
}: {
  title: string;
  count?: number;
  side: "left" | "right";
  onCollapse: () => void;
}) {
  return (
    <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate">{title}</span>
        {count !== undefined && (
          <span className="font-mono text-[11px] normal-case text-slate-400">
            {count}
          </span>
        )}
      </span>
      <button
        type="button"
        onClick={onCollapse}
        title={`Collapse ${title.toLowerCase()} panel`}
        className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
      >
        <svg
          viewBox="0 0 16 16"
          className="h-3.5 w-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {side === "left" ? (
            <path d="M10 4 6 8l4 4" />
          ) : (
            <path d="M6 4l4 4-4 4" />
          )}
        </svg>
      </button>
    </div>
  );
}
