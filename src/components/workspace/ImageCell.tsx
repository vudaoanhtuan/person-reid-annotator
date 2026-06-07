import { memo } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import type { ImageEntry } from "../../types/models";

interface Props {
  entry: ImageEntry;
  selected: boolean;
  width: number;
  height: number;
  left: number;
  top: number;
  onMouseDown: (e: React.MouseEvent) => void;
}

/** A single image tile in the center grid. Memoized to avoid re-rendering
 *  every cell on each selection change. */
function ImageCellInner({
  entry,
  selected,
  width,
  height,
  left,
  top,
  onMouseDown,
}: Props) {
  const src = convertFileSrc(entry.path) + `?v=${entry.mtimeMs}`;
  return (
    <div
      className="absolute"
      style={{ width, height, transform: `translate(${left}px, ${top}px)` }}
      onMouseDown={onMouseDown}
    >
      <div
        className={`flex h-full w-full flex-col overflow-hidden rounded-md bg-white ${
          selected
            ? "border-2 border-blue-500"
            : "border-2 border-slate-200"
        }`}
      >
        <div className="flex h-full w-full items-center justify-center overflow-hidden bg-slate-100">
          <img
            src={src}
            alt={entry.name}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      </div>
    </div>
  );
}

export default memo(ImageCellInner);
