import { useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useDatasetStore } from "../../store/useDatasetStore";
import ContextMenu from "../ui/ContextMenu";

const ROW_HEIGHT = 30;

/**
 * Virtualized person list. Renders only the list body — the panel chrome
 * (header, border, width) is provided by the enclosing <LeftSidebar>.
 */
export default function PersonList() {
  const personIds = useDatasetStore((s) => s.personIds);
  const viewedIds = useDatasetStore((s) => s.viewedIds);
  const selectedPersonId = useDatasetStore((s) => s.selectedPersonId);
  const selectPerson = useDatasetStore((s) => s.selectPerson);
  const deletePerson = useDatasetStore((s) => s.deletePerson);

  const parentRef = useRef<HTMLDivElement | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; id: string } | null>(
    null
  );

  const virtualizer = useVirtualizer({
    count: personIds.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
  });

  return (
    <div ref={parentRef} className="h-full overflow-auto">
      <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
        {virtualizer.getVirtualItems().map((vItem) => {
          const id = personIds[vItem.index];
          const isSelected = id === selectedPersonId;
          const isViewed = viewedIds.has(id);
          return (
            <div
              key={vItem.key}
              className={`absolute left-0 top-0 flex w-full cursor-pointer items-center gap-2 truncate px-3 text-sm ${
                isSelected
                  ? "bg-blue-50 font-medium text-blue-700"
                  : isViewed
                    ? "text-slate-800 hover:bg-slate-50"
                    : "text-slate-400 hover:bg-slate-50"
              }`}
              style={{
                height: vItem.size,
                transform: `translateY(${vItem.start}px)`,
              }}
              title={id}
              onClick={() => void selectPerson(id)}
              onContextMenu={(e) => {
                e.preventDefault();
                void selectPerson(id);
                setMenu((prev) =>
                  prev && prev.id === id
                    ? null
                    : { x: e.clientX, y: e.clientY, id }
                );
              }}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  isViewed ? "bg-green-500" : "bg-slate-300"
                }`}
              />
              <span className="truncate">{id}</span>
            </div>
          );
        })}
      </div>

      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          items={[
            {
              label: "Delete Person",
              danger: true,
              onClick: () => void deletePerson(menu.id),
            },
          ]}
        />
      )}
    </div>
  );
}
