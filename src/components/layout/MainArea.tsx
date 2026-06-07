import type { ReactNode } from "react";
import { Panel } from "react-resizable-panels";

/** The non-collapsible center panel (toolbar + image grid). */
export default function MainArea({ children }: { children: ReactNode }) {
  return (
    <Panel id="center" minSize="320px">
      <div className="flex h-full min-w-0 flex-col">{children}</div>
    </Panel>
  );
}
