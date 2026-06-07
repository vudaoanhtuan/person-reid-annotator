import type { ReactNode } from "react";
import { Panel } from "react-resizable-panels";
import { useLayoutStore } from "../../store/useLayoutStore";
import SidebarHeader from "./SidebarHeader";

/** Collapsible, resizable left panel (e.g. the person list). */
export default function LeftSidebar({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: ReactNode;
}) {
  const setLeftPanel = useLayoutStore((s) => s.setLeftPanel);
  const toggleLeft = useLayoutStore((s) => s.toggleLeft);

  return (
    <Panel
      id="left"
      panelRef={setLeftPanel}
      collapsible
      collapsedSize={0}
      defaultSize="240px"
      minSize="160px"
      maxSize="480px"
    >
      <div className="flex h-full flex-col bg-white">
        <SidebarHeader
          title={title}
          count={count}
          side="left"
          onCollapse={toggleLeft}
        />
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </Panel>
  );
}
