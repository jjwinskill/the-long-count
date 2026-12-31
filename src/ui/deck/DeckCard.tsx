import { useLayoutEffect, useRef } from 'react';
import type { Card } from '../../engine/card.ts';
import { drawBack, drawFace } from '../../table/draw/card.ts';
import { CARD_HEIGHT } from '../../table/layout.ts';

/** Across, in dots. Enough for the sharpest phone, and for a big window. */
const DOTS = 420;

/** A card as it lies on the table, or its back. The fonts have to be there already. */
export function DeckCard({ card }: { card: Card | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const pen = canvas.current!.getContext('2d');
    if (!pen) return;
    pen.clearRect(0, 0, DOTS, DOTS * CARD_HEIGHT);
    if (card) drawFace(pen, card, DOTS);
    else drawBack(pen, DOTS);
  }, [card]);
  return <canvas ref={canvas} width={DOTS} height={DOTS * CARD_HEIGHT} aria-hidden="true" />;
}
