import { useCallback, useEffect, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useDatasetStore } from "../../store/useDatasetStore";
import { cellDims, useLayoutStore } from "../../store/useLayoutStore";
import { rectFromPoints, rectsIntersect, type Rect } from "../../lib/selection";
import ImageCell from "./ImageCell";

const GAP = 8;
const PAD = 10;

interface DragState {
  startX: number;
  startY: number;
  curX: number;
  curY: number;
  additive: boolean;
  baseSelection: Set<string>;
}

export default function ImageGrid() {
  const images = useDatasetStore((s) => s.images);
  const selectedImageNames = useDatasetStore((s) => s.selectedImageNames);
  const selectedPersonId = useDatasetStore((s) => s.selectedPersonId);
  const loadingImages = useDatasetStore((s) => s.loadingImages);
  const clickImage = useDatasetStore((s) => s.clickImage);
  const setSelection = useDatasetStore((s) => s.setSelection);
  const cellStep = useLayoutStore((s) => s.cellStep);
  const { w: CELL_W, h: CELL_H } = cellDims(cellStep);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const roRef = useRef<ResizeObserver | null>(null);
  const [width, setWidth] = useState(0);
  const dragRef = useRef<DragState | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);

  // Track container width to compute columns. A callback ref is used (instead of
  // a mount effect) so the ResizeObserver attaches whenever the scroll element
  // actually mounts — the element only exists once a person with images is
  // selected, which happens after initial mount.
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
  const rowCount = Math.ceil(images.length / columns);

  const rowVirtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => CELL_H + GAP,
    overscan: 4,
  });

  // Cell size changes per session (zoom). estimateSize closes over CELL_H but
  // cached row measurements won't update on their own — force a remeasure so
  // row positions and the total height recompute.
  useEffect(() => {
    rowVirtualizer.measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [CELL_H]);

  // Position of an image (by flat index) in content coordinates.
  const cellLeft = (index: number) => PAD + (index % columns) * (CELL_W + GAP);
  const cellTop = (index: number) => Math.floor(index / columns) * (CELL_H + GAP);

  // ---- Drag (marquee) selection ----
  const toContentCoords = (clientX: number, clientY: number) => {
    const el = scrollRef.current!;
    const rect = el.getBoundingClientRect();
    return {
      x: clientX - rect.left + el.scrollLeft,
      y: clientY - rect.top + el.scrollTop,
    };
  };

  const onBackgroundMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const { x, y } = toContentCoords(e.clientX, e.clientY);
    // A blank-area click never clears the selection; a marquee drag only adds
    // to whatever is already selected.
    const state: DragState = {
      startX: x,
      startY: y,
      curX: x,
      curY: y,
      additive: true,
      baseSelection: new Set(selectedImageNames),
    };
    dragRef.current = state;
    setDrag(state);
  };

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const state = dragRef.current;
      if (!state) return;
      const { x, y } = toContentCoords(e.clientX, e.clientY);
      const next = { ...state, curX: x, curY: y };
      dragRef.current = next;
      setDrag(next);

      const marquee: Rect = rectFromPoints(
        state.startX,
        state.startY,
        x,
        y
      );
      const selected = new Set(state.baseSelection);
      for (let i = 0; i < images.length; i++) {
        const left = cellLeft(i);
        const top = cellTop(i);
        const cellRect: Rect = {
          left,
          top,
          right: left + CELL_W,
          bottom: top + CELL_H,
        };
        if (rectsIntersect(marquee, cellRect)) {
          selected.add(images[i].name);
        }
      }
      setSelection([...selected]);
    };
    const onUp = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      setDrag(null);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images, columns]);

  if (!selectedPersonId) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
        Select a person to view their images.
      </div>
    );
  }

  if (loadingImages) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
        Loading…
      </div>
    );
  }

  if (images.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
        No images for this person.
      </div>
    );
  }

  const marqueeRect = drag
    ? rectFromPoints(drag.startX, drag.startY, drag.curX, drag.curY)
    : null;

  return (
    <div
      ref={setScrollEl}
      className="relative flex-1 overflow-auto pt-2"
      onMouseDown={onBackgroundMouseDown}
    >
      <div
        style={{
          height: rowVirtualizer.getTotalSize(),
          position: "relative",
          width: "100%",
        }}
      >
        {rowVirtualizer.getVirtualItems().map((vRow) => {
          const start = vRow.index * columns;
          const end = Math.min(start + columns, images.length);
          const cells = [];
          for (let i = start; i < end; i++) {
            const entry = images[i];
            cells.push(
              <ImageCell
                key={entry.name}
                entry={entry}
                selected={selectedImageNames.has(entry.name)}
                width={CELL_W}
                height={CELL_H}
                left={cellLeft(i)}
                top={vRow.start}
                onMouseDown={(e) => {
                  // A click on a cell selects it; don't start a marquee.
                  e.stopPropagation();
                  if (e.button !== 0) return;
                  clickImage(i, { shift: e.shiftKey, meta: e.metaKey || e.ctrlKey });
                }}
              />
            );
          }
          return cells;
        })}

        {marqueeRect && (
          <div
            className="pointer-events-none absolute border border-blue-400 bg-blue-400/15"
            style={{
              left: marqueeRect.left,
              top: marqueeRect.top,
              width: marqueeRect.right - marqueeRect.left,
              height: marqueeRect.bottom - marqueeRect.top,
            }}
          />
        )}
      </div>
    </div>
  );
}
