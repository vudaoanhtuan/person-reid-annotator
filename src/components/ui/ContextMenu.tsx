import { useEffect, useRef } from "react";
import {
  useFloating,
  flip,
  shift,
  offset,
  autoUpdate,
} from "@floating-ui/react";

export interface ContextMenuItem {
  label: string;
  onClick: () => void;
  danger?: boolean;
}

interface Props {
  /** Viewport coordinates where the menu should appear. */
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}

/**
 * A small right-click menu anchored to a virtual element at (x, y).
 * Closes on outside click or after an item is chosen.
 */
export default function ContextMenu({ x, y, items, onClose }: Props) {
  const { refs, floatingStyles } = useFloating({
    placement: "right-start",
    middleware: [offset(2), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  // Anchor the floating element to a zero-size virtual rect at the cursor.
  useEffect(() => {
    refs.setReference({
      getBoundingClientRect: () => ({
        x,
        y,
        top: y,
        left: x,
        right: x,
        bottom: y,
        width: 0,
        height: 0,
      }),
    });
  }, [x, y, refs]);

  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2) return; // right-clicks are handled by the consumer's onContextMenu
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [onClose]);

  return (
    <div
      ref={(node) => {
        refs.setFloating(node);
        menuRef.current = node;
      }}
      style={floatingStyles}
      className="z-50 min-w-[160px] overflow-hidden rounded-md border border-slate-200 bg-white py-1 shadow-lg"
    >
      {items.map((item) => (
        <button
          key={item.label}
          onClick={() => {
            item.onClick();
            onClose();
          }}
          className={`block w-full px-3 py-1.5 text-left text-sm hover:bg-slate-100 ${
            item.danger ? "text-red-600" : "text-slate-700"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
