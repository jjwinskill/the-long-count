import { CARD_HEIGHT, SHOE_BOX, type Layout } from '../layout.ts';
import { apart, blank, fade, fill, line, type Pen } from './canvas.ts';
import { drawBack } from './card.ts';

/** Where the lid ends and the front plate begins, and where the plate ends, in card widths. */
const LID = -0.42;
const LIP = 0.4;

/** The box that four and six decks are dealt from, with nothing at its mouth. */
export function drawShoeBox(pen: Pen, layout: Layout): void {
  inPlace(pen, layout, () => {
    const { w, above, below } = SHOE_BOX;
    const half = w / 2;
    apart(pen, () => {
      const dots = pen.getTransform();
      const scale = Math.hypot(dots.a, dots.b);
      pen.shadowColor = 'rgba(0, 0, 0, 0.8)';
      pen.shadowBlur = 0.35 * scale;
      pen.shadowOffsetX = 0.08 * scale;
      pen.shadowOffsetY = 0.1 * scale;
      fill(pen, '#1a100b', () => pen.roundRect(-half, -above, w, above + below, 0.09));
    });
    // The side walls are wood, lit along their tops.
    for (const side of [-1, 1]) {
      const outer = side * half;
      const inner = side * (half - 0.15);
      const wood = fade(
        pen,
        [outer, 0],
        [inner, 0],
        [
          [0, '#2a150a'],
          [0.35, '#7a4a28'],
          [0.6, '#5a331a'],
          [1, '#1e0f07'],
        ],
      );
      fill(pen, wood, () => {
        const x = Math.min(outer, inner);
        pen.roundRect(x, -above, 0.15, above + below, 0.06);
      });
    }
    // The lid, with a brass hinge where it lifts.
    const lid = fade(
      pen,
      [-half, -above],
      [half, LID],
      [
        [0, '#241711'],
        [0.5, '#3d2a20'],
        [1, '#1f130d'],
      ],
    );
    fill(pen, lid, () => pen.rect(-half + 0.15, -above, w - 0.3, LID + above));
    line(pen, 'rgba(226, 192, 115, 0.75)', 0.035, () => {
      pen.moveTo(-half + 0.17, LID);
      pen.lineTo(half - 0.17, LID);
    });
    // The floor in front of the plate, where the card slides out.
    fill(pen, '#0c0705', () => pen.rect(-half + 0.15, LID + 0.02, w - 0.3, below - LID - 0.06));
    drawPlate(pen);
  });
}

/** The sloping front plate, with a notch for the dealer's thumb. */
function drawPlate(pen: Pen): void {
  const half = SHOE_BOX.w / 2 - 0.15;
  const plate = fade(
    pen,
    [0, LID],
    [0, LIP],
    [
      [0, '#2b1a11'],
      [0.55, '#6b4427'],
      [0.9, '#8d6039'],
      [1, '#b98a55'],
    ],
  );
  fill(pen, plate, () => {
    pen.moveTo(-half, LID + 0.03);
    pen.lineTo(half, LID + 0.03);
    pen.lineTo(half, LIP);
    pen.lineTo(NOTCH, LIP);
    pen.lineTo(NOTCH, LIP - 0.22);
    pen.arc(0, LIP - 0.22, NOTCH, 0, Math.PI, true);
    pen.lineTo(-NOTCH, LIP);
    pen.lineTo(-half, LIP);
    pen.closePath();
  });
  line(pen, 'rgba(255, 224, 170, 0.5)', 0.02, () => {
    pen.moveTo(-half, LIP);
    pen.lineTo(-NOTCH, LIP);
    pen.moveTo(NOTCH, LIP);
    pen.lineTo(half, LIP);
  });
}

const NOTCH = 0.24;

/**
 * The next card, seen through the notch and under the lip. It's a picture of its own, because it's
 * gone while the cards are being shuffled. Returns where it goes, in the layout's pixels.
 */
export function drawShoeFront(layout: Layout, sharpness: number) {
  const { at, card } = layout.shoe;
  const size = card * 2.4;
  const { picture, pen } = blank(size * sharpness, size * sharpness);
  const [x, y] = [at.x - size / 2, at.y - size / 2];
  pen.scale(sharpness, sharpness);
  pen.translate(-x, -y);
  inPlace(pen, layout, () => {
    apart(pen, () => {
      pen.beginPath();
      pen.rect(-0.6, LIP, 1.2, 1);
      pen.rect(-NOTCH, LIP - 0.22, NOTCH * 2, 0.23);
      pen.moveTo(NOTCH, LIP - 0.22);
      pen.arc(0, LIP - 0.22, NOTCH, 0, Math.PI, true);
      pen.clip();
      pen.translate(-0.5, SHOE_BOX.below - 0.04 - CARD_HEIGHT);
      // Drawn big and shrunk, because a card has lines that are never thinner than a dot.
      pen.scale(0.01, 0.01);
      drawBack(pen, 100);
    });
    // The lip's shadow on the card.
    fill(
      pen,
      fade(
        pen,
        [0, LIP],
        [0, LIP + 0.12],
        [
          [0, 'rgba(0, 0, 0, 0.6)'],
          [1, 'rgba(0, 0, 0, 0)'],
        ],
      ),
      () => pen.rect(-0.5, LIP, 1, 0.12),
    );
  });
  return { picture, x, y, width: size, height: size };
}

/** Draws in card widths, from the shoe's place and turned like it. */
function inPlace(pen: Pen, { shoe }: Layout, draw: () => void): void {
  apart(pen, () => {
    pen.translate(shoe.at.x, shoe.at.y);
    pen.rotate((shoe.angle * Math.PI) / 180);
    pen.scale(shoe.card, shoe.card);
    draw();
  });
}
