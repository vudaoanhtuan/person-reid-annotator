import { Separator } from "react-resizable-panels";

/**
 * The single divider line between panels. The visible line is flush (1px, no
 * gap — sidebars have no border of their own). A wider, raised transparent zone
 * extends over both neighbouring panels so hovering anywhere near the line
 * reliably highlights it (without this, the panel rendered after the separator
 * paints over its edge and swallows the hover). On hover/drag a 2px line shows.
 */
export default function Splitter() {
  return (
    <Separator className="group relative z-10 w-px shrink-0 cursor-col-resize bg-slate-200 outline-none">
      {/* Transparent hover/grab zone, wider than the 1px line but adding no
          layout width (absolute), so the panels stay flush. */}
      <span className="absolute inset-y-0 -inset-x-1" />
      {/* 2px highlight, shown on hover / active drag / keyboard focus. */}
      <span className="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-blue-500 opacity-0 transition-opacity group-hover:opacity-100 group-active:opacity-100 group-focus-visible:opacity-100" />
    </Separator>
  );
}
