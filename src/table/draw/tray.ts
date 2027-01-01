import type { Rules } from '../../engine/rules.ts';
import { seededRandom } from '../../engine/shuffle.ts';
import type { Layout } from '../layout.ts';
import type { TableLook } from '../table-look.ts';
import { placePile, TOP_CARD } from '../tray.ts';
import { apart, blank, fade, fill, line, type Pen } from './canvas.ts';
import { drawBack } from './card.ts';

/** How much narrower the far side of the pile looks. */
const FARTHER = 0.86;

/**
 * The discard tray, seen from the players' side so that they can judge how high the pile is: a
 * holder of dark glass, the edges of the cards in it, and the one on top lying at a slant.
 */
export interface TrayPictures {
  /** The holder behind the cards, and what's in front of them. Both fill the tray's space. */
  behind: HTMLCanvasElement;
  before: HTMLCanvasElement;
  /** The edges of a full pile. The bottom of it is what's there now. */
  edges: HTMLCanvasElement;
  top: HTMLCanvasElement;
}

interface Holder {
  floor: string;
  back: readonly (readonly [at: number, color: string])[];
  ends: readonly (readonly [at: number, color: string])[];
  rim: string;
  lip: string;
}

/** What every casino has. */
const GLASS: Holder = {
  floor: 'rgba(14, 20, 18, 0.85)',
  back: [
    [0, 'rgba(150, 190, 185, 0.32)'],
    [0.08, 'rgba(30, 44, 40, 0.5)'],
    [0.35, 'rgba(120, 160, 150, 0.22)'],
    [0.5, 'rgba(24, 36, 32, 0.46)'],
    [0.92, 'rgba(24, 36, 32, 0.5)'],
    [1, 'rgba(150, 190, 185, 0.32)'],
  ],
  ends: [
    [0, 'rgba(190, 222, 214, 0.5)'],
    [1, 'rgba(120, 156, 148, 0.3)'],
  ],
  rim: 'rgba(222, 243, 236, 0.62)',
  lip: 'rgba(150, 190, 180, 0.45)',
};

/** Dark glass, or a cigar box without its lid. Lorraine has borrowed hers from a casino. */
const LOOKS: Readonly<Record<TableLook, Holder>> = {
  casino: GLASS,
  motel: GLASS,
  kitchen: {
    floor: '#1c0f08',
    back: [
      [0, '#6e4424'],
      [0.5, '#8a5a31'],
      [1, '#6e4424'],
    ],
    ends: [
      [0, '#a9733f'],
      [1, '#5d3819'],
    ],
    rim: 'rgba(247, 214, 158, 0.6)',
    lip: '#9a6636',
  },
};

/** Room around the tray's space for its shadow, in the layout's pixels. */
export const TRAY_MARGIN = 10;

export function drawTray(
  layout: Layout,
  decks: Rules['decks'],
  look: TableLook,
  sharpness: number,
): TrayPictures {
  const { floor, back, rim, ends, lip } = LOOKS[look];
  const { tray } = layout;
  const { bottom, card, full } = placePile(tray, decks, 0);
  const layer = (draw: (pen: Pen) => void) => {
    const size = [tray.w + TRAY_MARGIN * 2, tray.h + TRAY_MARGIN * 2] as const;
    const { picture, pen } = blank(size[0] * sharpness, size[1] * sharpness);
    pen.scale(sharpness, sharpness);
    pen.translate(TRAY_MARGIN + tray.w / 2, TRAY_MARGIN + bottom - tray.y);
    draw(pen);
    return picture;
  };
  const wall = full + card * TOP_CARD * 0.72;
  const [near, far] = [card * 0.56, card * 0.5];
  const deep = card * TOP_CARD;

  const behind = layer((pen) => {
    apart(pen, () => {
      pen.shadowColor = 'rgba(0, 0, 0, 0.8)';
      pen.shadowBlur = card * 0.16 * sharpness;
      pen.shadowOffsetY = card * 0.05 * sharpness;
      fill(pen, 'rgba(8, 14, 12, 0.9)', () =>
        pen.roundRect(-near, -card * 0.03, near * 2, card * 0.09, 2),
      );
    });
    // The floor of the holder, then the glass at the back.
    fill(pen, floor, () => {
      pen.moveTo(-near, 0);
      pen.lineTo(near, 0);
      pen.lineTo(far, -deep);
      pen.lineTo(-far, -deep);
      pen.closePath();
    });
    const glass = fade(pen, [-far, 0], [far, 0], back);
    fill(pen, glass, () => pen.roundRect(-far, -deep - wall, far * 2, wall, [3, 3, 0, 0]));
    line(pen, rim, card * 0.014, () => {
      pen.roundRect(-far, -deep - wall, far * 2, wall, [3, 3, 0, 0]);
    });
  });

  const before = layer((pen) => {
    // The two side walls, seen on edge, and the lip at the front.
    for (const side of [-1, 1]) {
      const wallGlass = fade(pen, [0, -wall - deep], [0, 0], ends);
      fill(pen, wallGlass, () => {
        pen.moveTo(side * far, -deep - wall);
        pen.lineTo(side * near, -wall * 0.86);
        pen.lineTo(side * near, 0);
        pen.lineTo(side * far, -deep);
        pen.closePath();
      });
      line(pen, rim, card * 0.014, () => {
        pen.moveTo(side * far, -deep - wall);
        pen.lineTo(side * near, -wall * 0.86);
        pen.lineTo(side * near, 0);
      });
    }
    fill(pen, lip, () => pen.rect(-near, -card * 0.012, near * 2, card * 0.055));
    line(pen, rim, card * 0.012, () => {
      pen.moveTo(-near, -card * 0.012);
      pen.lineTo(near, -card * 0.012);
    });
  });

  return {
    behind,
    before,
    edges: drawEdges(card, full, sharpness),
    top: drawTop(card, sharpness),
  };
}

/** The edges of all those cards. Nobody squares them up perfectly. */
function drawEdges(card: number, full: number, sharpness: number): HTMLCanvasElement {
  const [w, h] = [Math.ceil(card * sharpness), Math.ceil(full * sharpness) + 2];
  const { picture, pen } = blank(w, h);
  const random = seededRandom(52);
  const papers = ['#f3ead6', '#e2d6bb', '#cfc1a2', '#f7f0df', '#b8a98a', '#e9dec7'];
  // One line for each row of dots. The cards are thinner than that on most screens.
  for (let row = 0; row < h; row++) {
    const left = random() * card * 0.022 * sharpness;
    const right = random() * card * 0.022 * sharpness;
    pen.fillStyle = papers[Math.floor(random() * papers.length)]!;
    pen.fillRect(left, row, w - left - right, 1);
    if (random() < 0.3) {
      pen.fillStyle = 'rgba(60, 40, 20, 0.45)';
      pen.fillRect(left, row, w - left - right, 1);
    }
  }
  pen.fillStyle = fade(
    pen,
    [0, 0],
    [w, 0],
    [
      [0, 'rgba(30, 16, 6, 0.55)'],
      [0.14, 'rgba(30, 16, 6, 0.08)'],
      [0.7, 'rgba(30, 16, 6, 0.05)'],
      [1, 'rgba(30, 16, 6, 0.6)'],
    ],
  );
  pen.globalCompositeOperation = 'source-atop';
  pen.fillRect(0, 0, w, h);
  return picture;
}

/** The back of the top card, narrower at the far side. */
function drawTop(card: number, sharpness: number): HTMLCanvasElement {
  const w = card * sharpness;
  const { picture: flat, pen: back } = blank(w, w * 1.4);
  drawBack(back, w);
  const { picture, pen } = blank(w, w * TOP_CARD);
  const rows = picture.height;
  for (let row = 0; row < rows; row++) {
    const at = (row + 0.5) / rows;
    const wide = w * (FARTHER + (1 - FARTHER) * at);
    pen.drawImage(flat, 0, at * flat.height - 1, flat.width, 2, (w - wide) / 2, row, wide, 1.6);
  }
  pen.globalCompositeOperation = 'source-atop';
  pen.fillStyle = fade(
    pen,
    [0, 0],
    [0, rows],
    [
      [0, 'rgba(10, 2, 2, 0.42)'],
      [1, 'rgba(255, 230, 190, 0.1)'],
    ],
  );
  pen.fillRect(0, 0, w, rows);
  return picture;
}
