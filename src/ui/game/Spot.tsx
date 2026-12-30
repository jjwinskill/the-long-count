import type { CSSProperties, ReactNode } from 'react';
import type { Area } from '../../table/geometry.ts';
import type { Placement } from '../../table/table-screen.ts';

/** A narrow phone has room below the table, and buttons there may be this much taller, in pixels. */
const MOST_BELOW = 60;

/**
 * How far down things have to begin on a phone, in pixels, so that buttons that are big enough for a
 * thumb don't lie on each other. In a small window the places for them are closer together than that,
 * and there's room below the table. Down the right side it's the two buttons of the menu, the advice,
 * two plays and the corner, and down the left the three aids and then the levers.
 */
export const NO_HIGHER = { advice: 92, column: 138, corner: 230, levers: 140 } as const;

/** Puts something on one of the parts of the table that are kept free, or on any other part. */
export function Spot({
  placement: { layout, scale, x, y },
  area,
  look,
  noHigher = 0,
  children,
}: {
  placement: Placement;
  area: Area;
  look: string;
  /** It begins at least this many pixels down. */
  noHigher?: number;
  children: ReactNode;
}) {
  const top = Math.max(noHigher, y + area.y * scale);
  const place: CSSProperties = {
    left: x + area.x * scale,
    top,
    width: area.w * scale,
    height: area.h * scale,
  };
  if (layout.name === 'phone' && area.y + area.h >= layout.height) {
    place.height = `min(100% - ${top}px, ${area.h * scale + MOST_BELOW}px)`;
  }
  return (
    <div className={`spot ${look}`} style={place}>
      {children}
    </div>
  );
}
