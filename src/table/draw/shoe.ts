import { CARD_HEIGHT, type Layout } from '../layout.ts';
import { apart, fade, fill, line, type Pen } from './canvas.ts';
import { drawBack } from './card.ts';

/** The box that four and six decks are dealt from, with the next card showing at its mouth. */
export function drawShoeBox(pen: Pen, { shoe }: Layout): void {
  const { at, angle, card } = shoe;
  apart(pen, () => {
    pen.translate(at.x, at.y);
    pen.rotate((angle * Math.PI) / 180);
    const wide = card * 1.28;
    const [top, bottom] = [-card * 1.75, card * 0.62];
    apart(pen, () => {
      pen.shadowColor = 'rgba(0, 0, 0, 0.75)';
      pen.shadowBlur = card * 0.4 * pen.getTransform().a;
      pen.shadowOffsetX = -card * 0.05;
      pen.shadowOffsetY = card * 0.1;
      fill(pen, '#15100e', () => pen.roundRect(-wide / 2, top, wide, bottom - top, card * 0.07));
    });
    // The next card, half out from under the lip.
    apart(pen, () => {
      pen.translate(-card / 2, bottom - card * CARD_HEIGHT * 0.78);
      drawBack(pen, card);
    });
    const lid = fade(
      pen,
      [-wide / 2, 0],
      [wide / 2, 0],
      [
        [0, '#120d0b'],
        [0.12, '#3b2c26'],
        [0.5, '#2a1f1b'],
        [0.86, '#382a24'],
        [1, '#0f0a09'],
      ],
    );
    fill(pen, lid, () => {
      pen.roundRect(-wide / 2, top, wide, bottom - top - card * 0.62, card * 0.07);
    });
    line(pen, 'rgba(226, 192, 115, 0.55)', card * 0.02, () =>
      pen.roundRect(
        -wide / 2 + card * 0.09,
        top + card * 0.09,
        wide - card * 0.18,
        bottom - top - card * 0.8,
        card * 0.05,
      ),
    );
    // The two cheeks that keep the cards straight.
    for (const side of [-1, 1]) {
      fill(pen, '#1d1512', () =>
        pen.rect(side > 0 ? wide / 2 - card * 0.1 : -wide / 2, top, card * 0.1, bottom - top),
      );
      line(pen, 'rgba(255, 220, 170, 0.18)', card * 0.012, () => {
        const x = (side * wide) / 2 - side * card * 0.1;
        pen.moveTo(x, top + card * 0.05);
        pen.lineTo(x, bottom - card * 0.03);
      });
    }
    const lip = bottom - card * 0.62;
    line(pen, 'rgba(255, 226, 180, 0.35)', card * 0.02, () => {
      pen.moveTo(-wide / 2 + card * 0.06, lip);
      pen.lineTo(wide / 2 - card * 0.06, lip);
    });
  });
}
