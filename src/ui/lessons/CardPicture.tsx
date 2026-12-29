import { useLayoutEffect, useRef } from 'react';
import type { Rank } from '../../engine/card.ts';
import { drawFace } from '../../table/draw/card.ts';
import { loadFonts } from '../../table/draw/fonts.ts';
import { CARD_HEIGHT } from '../../table/layout.ts';

/** Big enough for the sharpest phone. */
const DOTS = 240;

/** The same card that would lie on the table, for a button that puts it there. */
export function CardPicture({ rank }: { rank: Rank }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const pen = canvas.current!.getContext('2d');
    let gone = false;
    const draw = () => {
      if (gone || !pen) return;
      pen.clearRect(0, 0, DOTS, DOTS * CARD_HEIGHT);
      drawFace(pen, { rank, suit: '♥' }, DOTS);
    };
    draw();
    // The table has fetched it already, unless this is here first.
    void loadFonts().then(draw);
    return () => {
      gone = true;
    };
  }, [rank]);
  return (
    <canvas
      ref={canvas}
      className="card-picture"
      width={DOTS}
      height={DOTS * CARD_HEIGHT}
      aria-hidden="true"
    />
  );
}
