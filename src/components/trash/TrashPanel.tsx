import { useCallback, useEffect, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { convertFileSrc } from "@tauri-apps/api/core";
import { useDatasetStore } from "../../store/useDatasetStore";
import { useLayoutStore } from "../../store/useLayoutStore";
import ContextMenu from "../ui/ContextMenu";

const CELL_W = 96;
const CELL_H = 110;
const GAP = 8;
const PAD = 8;

/**
 * Trash bin rendered as a vertical scrolling grid for the right sidebar.
 * Column count adapts to the panel width (measured via ResizeObserver, mirroring
 * ImageGrid). Right-click a thumbnail to undelete it.
 */
export default function TrashPanel() {
  const trashImages = useDatasetStore((s) => s.trashImages);
  const selectedTrashName = useDatasetStore((s) => s.selectedTrashName);
  const selectTrash = useDatasetStore((s) => s.selectTrash);
  const undeleteTrash = useDatasetStore((s) => s.undeleteTrash);
  const showRight = useLayoutStore((s) => s.showRight);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const roRef = useRef<ResizeObserver | null>(null);
  const [width, setWidth] = useState(0);
  const [menu, setMenu] = useState<{
    x: number;
    y: number;
    name: string;
  } | null>(null);

  // Auto-expand the right sidebar when something new is trashed (but not on
  // mount, so a deliberately-collapsed panel stays collapsed across restarts).
  const prevLen = useRef(trashImages.length);
  useEffect(() => {
    if (trashImages.length > prevLen.current) showRight();
    prevLen.current = trashImages.length;
  }, [trashImages.length, showRight]);

  const setScrollEl = useCallback((el: HTMLDivElement | null) => {
    scrollRef.current = el;
    roRef.current?.disconnect();
    if (el) {
      const ro = new ResizeObserver((entries) => {
        setWidth(entries[0].contentRect.width);
      });
      ro.observe(el);
      roRef.current = ro;
      setWidth(el.clientWidth);
    }
  }, []);

  const innerWidth = Math.max(0, width - PAD * 2);
  const columns = Math.max(1, Math.floor((innerWidth + GAP) / (CELL_W + GAP)));
  const rowCount = Math.ceil(trashImages.length / columns);

  const rowVirtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => CELL_H + GAP,
    overscan: 4,
  });

  const cellLeft = (index: number) => PAD + (index % columns) * (CELL_W + GAP);

  if (trashImages.length === 0) {
    return (
      <div className="flex h-full items-center justify-center px-4 text-center text-sm text-slate-400">
        Deleted images appear here.
      </div>
    );
  }

  return (
    <div ref={setScrollEl} className="h-full overflow-y-auto overflow-x-hidden">
      <div
        style={{
          height: rowVirtualizer.getTotalSize(),
          position: "relative",
          width: "100%",
        }}
      >
        {rowVirtualizer.getVirtualItems().map((vRow) => {
          const start = vRow.index * columns;
          const end = Math.min(start + columns, trashImages.length);
          const cells = [];
          for (let i = start; i < end; i++) {
            const entry = trashImages[i];
            const selected = entry.name === selectedTrashName;
            const src = convertFileSrc(entry.path) + `?v=${entry.mtimeMs}`;
            cells.push(
              <div
                key={entry.path}
                className="absolute p-1"
                style={{
                  width: CELL_W,
                  height: CELL_H,
                  left: cellLeft(i),
                  top: vRow.start,
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  const isOpenForThis = menu?.name === entry.name;
                  if (isOpenForThis) {
                    setMenu(null);
                    selectTrash(null);
                  } else {
                    setMenu({ x: e.clientX, y: e.clientY, name: entry.name });
                    selectTrash(entry.name);
                  }
                }}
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
          return cells;
        })}
      </div>

      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          onClose={() => {
            setMenu(null);
            selectTrash(null);
          }}
          items={[
            {
              label: "Undelete",
              onClick: () => void undeleteTrash(menu.name),
            },
          ]}
        />
      )}
    </div>
  );
}
