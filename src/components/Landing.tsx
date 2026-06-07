import { pickAndOpenDataset } from "../lib/openDataset";

const APP_VERSION = "0.1.0";

export default function Landing() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md">
          <svg viewBox="0 0 24 24" className="h-11 w-11" fill="currentColor">
            <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.42 0-8 2.69-8 6v2h16v-2c0-3.31-3.58-6-8-6Z" />
          </svg>
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Person ReID Annotator
          </h1>
          <p className="mt-1 text-sm text-slate-500">Version {APP_VERSION}</p>
        </div>
        <button
          onClick={() => void pickAndOpenDataset()}
          className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700"
        >
          Open Dataset
        </button>
        <p className="text-xs text-slate-400">
          or press{" "}
          <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px]">
            ⌘O
          </kbd>
        </p>
      </div>
    </div>
  );
}
