/** Returns the inclusive list of indices between `a` and `b` (either order). */
export function rangeBetween(a: number, b: number): number[] {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const out: number[] = [];
  for (let i = lo; i <= hi; i++) out.push(i);
  return out;
}

/** Axis-aligned rectangle used for marquee (drag) selection. */
export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Builds a normalized rect from two points. */
export function rectFromPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): Rect {
  return {
    left: Math.min(x1, x2),
    top: Math.min(y1, y2),
    right: Math.max(x1, x2),
    bottom: Math.max(y1, y2),
  };
}

/** Returns true if two rectangles overlap. */
export function rectsIntersect(a: Rect, b: Rect): boolean {
  return (
    a.left < b.right &&
    a.right > b.left &&
    a.top < b.bottom &&
    a.bottom > b.top
  );
}
