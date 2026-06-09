import type { ReactNode } from "react";
import { Panel } from "react-resizable-panels";
import { useLayoutStore } from "../../store/useLayoutStore";
import SidebarHeader from "./SidebarHeader";

/** Collapsible, resizable right panel (e.g. the trash). */
export default function RightSidebar({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: ReactNode;
}) {
  const setRightPanel = useLayoutStore((s) => s.setRightPanel);
  const toggleRight = useLayoutStore((s) => s.toggleRight);

  return (
    <Panel
      id="right"
      panelRef={setRightPanel}
      collapsible
      collapsedSize={0}
      defaultSize="110px"
      minSize="110px"
      maxSize="480px"
    >
      <div className="flex h-full flex-col bg-white">
        <SidebarHeader
          title={title}
          count={count}
          side="right"
          onCollapse={toggleRight}
        />
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </Panel>
  );
}
