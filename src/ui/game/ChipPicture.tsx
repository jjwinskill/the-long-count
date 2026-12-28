import { useLayoutEffect, useRef } from 'react';
import { CHIPS } from '../../table/chips.ts';
import { CHIP_THICKNESS, drawChip } from '../../table/draw/chip.ts';
import type { Cents } from '../../engine/money.ts';

/** Big enough for the sharpest phone. */
const DOTS = 192;

/** The same chip that lies on the table, for the buttons that put it there. */
export function ChipPicture({ chip }: { chip: Cents }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const pen = canvas.current!.getContext('2d');
    const known = CHIPS.find((one) => one === chip);
    if (!pen || !known) return;
    pen.clearRect(0, 0, DOTS, DOTS * 2);
    drawChip(pen, known, DOTS);
  }, [chip]);
  return (
    <canvas
      ref={canvas}
      className="chip"
      width={DOTS}
      height={Math.ceil(DOTS * (1 + CHIP_THICKNESS))}
      aria-hidden="true"
    />
  );
}
