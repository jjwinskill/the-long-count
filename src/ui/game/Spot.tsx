import type { CSSProperties, ReactNode } from 'react';
import type { Area } from '../../table/geometry.ts';
import type { Placement } from '../../table/table-screen.ts';

/** A narrow phone has room below the table, and buttons there may be this much taller, in pixels. */
const MOST_BELOW = 60;

/** Puts something on one of the parts of the table that are kept free, or on any other part. */
export function Spot({
  placement: { layout, scale, x, y },
  area,
  look,
  children,
}: {
  placement: Placement;
  area: Area;
  look: string;
  children: ReactNode;
}) {
  const place: CSSProperties = {
    left: x + area.x * scale,
    top: y + area.y * scale,
    width: area.w * scale,
    height: area.h * scale,
  };
  if (layout.name === 'phone' && area.y + area.h >= layout.height) {
    place.height = `min(100% - ${y + area.y * scale}px, ${area.h * scale + MOST_BELOW}px)`;
  }
  return (
    <div className={`spot ${look}`} style={place}>
      {children}
    </div>
  );
}
