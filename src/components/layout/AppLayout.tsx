import type { ReactNode } from "react";
import { Group, useDefaultLayout } from "react-resizable-panels";

/**
 * VSCode-like resizable shell. Children are the resizable panels and the
 * splitters between them (rendered in order); `statusBar` is pinned below the
 * resizable area. Pane sizes + collapsed state persist to localStorage.
 */
export default function AppLayout({
  children,
  statusBar,
}: {
  children: ReactNode;
  statusBar?: ReactNode;
}) {
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({
    id: "reid-main-layout",
    panelIds: ["left", "center", "right"],
    storage: localStorage,
  });

  return (
    <div className="flex h-full w-full flex-col bg-slate-50">
      <Group
        orientation="horizontal"
        className="min-h-0 flex-1"
        // A larger hit target makes the 1px splitter line easy to grab.
        resizeTargetMinimumSize={{ fine: 10, coarse: 18 }}
        defaultLayout={defaultLayout}
        onLayoutChanged={onLayoutChanged}
      >
        {children}
      </Group>
      {statusBar}
    </div>
  );
}
