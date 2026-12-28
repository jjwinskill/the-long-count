import type { Suit } from '../../engine/card.ts';
import { CARD_HEIGHT } from '../layout.ts';
import { apart, fill, line, type Pen } from './canvas.ts';

const RED = '#b5202a';
const GOLD = '#e2a82f';
const BLUE = '#23437f';
const BLACK = '#1a181c';
const SKIN = '#f7ead2';

type Court = 'J' | 'Q' | 'K';

/** Hearts and diamonds wear red over blue, and spades and clubs the other way around. */
function clothes(suit: Suit) {
  const red = suit === '♥' || suit === '♦';
  return red
    ? { robe: RED, sleeve: BLUE, hair: '#d8932a' }
    : { robe: BLUE, sleeve: RED, hair: '#3b2a22' };
}

/**
 * A jack, queen or king: one half figure, and the same one upside down. Drawn for this game, in
 * the manner of the old woodcuts, and cut away behind the two big corners.
 */
export function drawCourt(pen: Pen, court: Court, suit: Suit, w: number): void {
  const h = w * CARD_HEIGHT;
  const [left, top, right, bottom] = [w * 0.09, w * 0.08, w * 0.91, h - w * 0.08];
  const [across, down] = [w * 0.46, w * 0.7];
  const frame = () => {
    pen.moveTo(across, top);
    pen.lineTo(right, top);
    pen.lineTo(right, h - down);
    pen.lineTo(w - across, h - down);
    pen.lineTo(w - across, bottom);
    pen.lineTo(left, bottom);
    pen.lineTo(left, down);
    pen.lineTo(across, down);
    pen.closePath();
  };
  fill(pen, '#fbf3df', frame);
  apart(pen, () => {
    pen.beginPath();
    frame();
    pen.clip();
    for (const half of [0, 1]) {
      apart(pen, () => {
        if (half) {
          pen.translate(w, h);
          pen.rotate(Math.PI);
        }
        // Each half stays on its own side of a slanting line through the middle.
        pen.beginPath();
        pen.moveTo(-w, h / 2 + w * 0.42);
        pen.lineTo(w * 2, h / 2 - w * 0.42);
        pen.lineTo(w * 2, -w);
        pen.lineTo(-w, -w);
        pen.clip();
        pen.scale(w, w);
        drawFigure(pen, court, suit);
      });
    }
    // The sash where the two halves meet.
    apart(pen, () => {
      pen.translate(w / 2, h / 2);
      pen.rotate(Math.atan2(-0.84, 3));
      fill(pen, GOLD, () => pen.rect(-w, -w * 0.035, w * 2, w * 0.07));
      line(pen, BLACK, w * 0.012, () => pen.rect(-w, -w * 0.035, w * 2, w * 0.07));
      for (let x = -0.4; x <= 0.41; x += 0.1) {
        fill(pen, RED, () => pen.arc(x * w, 0, w * 0.017, 0, Math.PI * 2));
      }
    });
  });
  line(pen, '#2d4f86', w * 0.012, frame);
}

/** Half a figure, in card widths. The head is to the right, clear of the corner. */
function drawFigure(pen: Pen, court: Court, suit: Suit): void {
  const { robe, sleeve, hair } = clothes(suit);
  const ink = (width: number, path: () => void) => line(pen, BLACK, width, path);
  const shape = (color: string, path: () => void, edge = 0.012) => {
    fill(pen, color, path);
    ink(edge, path);
  };
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  const x = 0.67;

  // Behind the shoulder: a sword, a flower or a staff.
  if (court === 'K') {
    shape('#dfe3e8', () => {
      pen.moveTo(0.815, 0.16);
      pen.lineTo(0.84, 0.2);
      pen.lineTo(0.84, 0.72);
      pen.lineTo(0.79, 0.72);
      pen.lineTo(0.79, 0.2);
      pen.closePath();
    });
  } else if (court === 'J') {
    shape(GOLD, () => pen.rect(0.805, 0.14, 0.024, 0.6));
    shape('#dfe3e8', () => {
      pen.moveTo(0.817, 0.12);
      pen.quadraticCurveTo(0.87, 0.22, 0.83, 0.32);
      pen.quadraticCurveTo(0.76, 0.24, 0.817, 0.12);
    });
  }

  // The robe, from the shoulders down.
  shape(robe, () => {
    pen.moveTo(0.13, 0.98);
    pen.bezierCurveTo(0.2, 0.74, 0.4, 0.68, 0.54, 0.6);
    pen.lineTo(0.76, 0.6);
    pen.bezierCurveTo(0.84, 0.64, 0.88, 0.7, 0.9, 0.8);
    pen.lineTo(0.9, 1.3);
    pen.lineTo(0.13, 1.3);
    pen.closePath();
  });
  // Its pattern: gold bands with dots between them.
  apart(pen, () => {
    pen.beginPath();
    pen.moveTo(0.13, 0.98);
    pen.bezierCurveTo(0.2, 0.74, 0.4, 0.68, 0.54, 0.6);
    pen.lineTo(0.76, 0.6);
    pen.bezierCurveTo(0.84, 0.64, 0.88, 0.7, 0.9, 0.8);
    pen.lineTo(0.9, 1.3);
    pen.lineTo(0.13, 1.3);
    pen.clip();
    for (let band = 0; band < 6; band++) {
      const from = 0.12 + band * 0.12;
      line(pen, GOLD, 0.02, () => {
        pen.moveTo(from, 1.1);
        pen.quadraticCurveTo(from + 0.16, 0.82, from + 0.2, 0.55);
      });
      for (let dot = 0; dot < 4; dot++) {
        fill(pen, SKIN, () => pen.arc(from + 0.13 + dot * 0.018, 0.92 - dot * 0.09, 0.013, 0, 7));
      }
    }
  });
  // The front of the robe, with a sleeve and a hand.
  shape(sleeve, () => {
    pen.moveTo(0.56, 0.6);
    pen.lineTo(0.73, 0.6);
    pen.lineTo(0.7, 0.98);
    pen.lineTo(0.5, 0.98);
    pen.closePath();
  });
  for (let button = 0; button < 3; button++) {
    fill(pen, GOLD, () => pen.arc(0.625 - button * 0.008, 0.68 + button * 0.055, 0.014, 0, 7));
  }
  shape(GOLD, () => {
    pen.moveTo(0.53, 0.585);
    pen.quadraticCurveTo(0.645, 0.7, 0.765, 0.585);
    pen.lineTo(0.75, 0.63);
    pen.quadraticCurveTo(0.645, 0.735, 0.545, 0.63);
    pen.closePath();
  });
  shape(SKIN, () => pen.ellipse(court === 'Q' ? 0.5 : 0.8, 0.76, 0.04, 0.032, -0.5, 0, 7), 0.01);
  if (court === 'Q') {
    line(pen, '#2f6b3a', 0.014, () => {
      pen.moveTo(0.5, 0.75);
      pen.quadraticCurveTo(0.48, 0.66, 0.49, 0.58);
    });
    for (let petal = 0; petal < 5; petal++) {
      const turn = (petal / 5) * Math.PI * 2;
      const at = [0.49 + Math.cos(turn) * 0.028, 0.555 + Math.sin(turn) * 0.028] as const;
      shape(RED, () => pen.arc(...at, 0.021, 0, 7), 0.007);
    }
    fill(pen, GOLD, () => pen.arc(0.49, 0.555, 0.016, 0, 7));
  }

  // The head: hair, neck, face.
  const long = court === 'Q' ? 0.62 : 0.53;
  shape(hair, () => {
    pen.moveTo(x - 0.1, 0.32);
    pen.bezierCurveTo(x - 0.19, 0.4, x - 0.13, 0.5, x - 0.15, long);
    pen.quadraticCurveTo(x - 0.1, long + 0.03, x - 0.05, long - 0.03);
    pen.lineTo(x + 0.05, long - 0.03);
    pen.quadraticCurveTo(x + 0.1, long + 0.03, x + 0.15, long);
    pen.bezierCurveTo(x + 0.13, 0.5, x + 0.19, 0.4, x + 0.1, 0.32);
    pen.closePath();
  });
  shape(SKIN, () => pen.rect(x - 0.045, 0.5, 0.09, 0.11), 0.01);
  shape(SKIN, () => {
    pen.moveTo(x - 0.088, 0.34);
    pen.bezierCurveTo(x - 0.098, 0.46, x - 0.06, 0.555, x, 0.56);
    pen.bezierCurveTo(x + 0.06, 0.555, x + 0.098, 0.46, x + 0.088, 0.34);
    pen.closePath();
  });
  if (court === 'K') {
    shape(hair, () => {
      pen.moveTo(x - 0.088, 0.44);
      pen.bezierCurveTo(x - 0.08, 0.58, x - 0.04, 0.62, x, 0.63);
      pen.bezierCurveTo(x + 0.04, 0.62, x + 0.08, 0.58, x + 0.088, 0.44);
      pen.bezierCurveTo(x + 0.05, 0.5, x + 0.03, 0.475, x, 0.485);
      pen.bezierCurveTo(x - 0.03, 0.475, x - 0.05, 0.5, x - 0.088, 0.44);
    });
  }
  for (const side of [-1, 1]) {
    fill(pen, BLACK, () => pen.ellipse(x + side * 0.038, 0.405, 0.014, 0.01, 0, 0, 7));
    ink(0.009, () => {
      pen.moveTo(x + side * 0.018, 0.382);
      pen.quadraticCurveTo(x + side * 0.04, 0.37, x + side * 0.06, 0.384);
    });
  }
  ink(0.008, () => {
    pen.moveTo(x + 0.004, 0.405);
    pen.lineTo(x - 0.012, 0.458);
    pen.lineTo(x + 0.008, 0.46);
  });
  fill(pen, RED, () => pen.ellipse(x, 0.502, 0.022, 0.009, 0, 0, 7));

  drawHat(pen, court, x, shape, robe);
}

function drawHat(
  pen: Pen,
  court: Court,
  x: number,
  shape: (color: string, path: () => void, edge?: number) => void,
  robe: string,
): void {
  if (court === 'J') {
    shape(robe, () => {
      pen.moveTo(x - 0.13, 0.335);
      pen.bezierCurveTo(x - 0.15, 0.22, x - 0.02, 0.2, x + 0.05, 0.22);
      pen.bezierCurveTo(x + 0.13, 0.23, x + 0.14, 0.28, x + 0.13, 0.335);
      pen.closePath();
    });
    shape(GOLD, () => pen.roundRect(x - 0.135, 0.315, 0.27, 0.035, 0.015));
    shape('#f3ead6', () => {
      pen.moveTo(x + 0.05, 0.31);
      pen.quadraticCurveTo(x + 0.06, 0.18, x - 0.03, 0.14);
      pen.quadraticCurveTo(x + 0.13, 0.14, x + 0.09, 0.31);
    });
    return;
  }
  const [tall, points] = court === 'K' ? [0.15, 5] : [0.105, 3];
  const [low, wide] = [0.335, court === 'K' ? 0.125 : 0.112];
  shape(robe, () => pen.ellipse(x, low - 0.03, wide * 0.92, tall * 0.62, 0, 0, 7));
  shape(GOLD, () => {
    pen.moveTo(x - wide * 0.86, low);
    pen.lineTo(x - wide * 1.12, low - tall);
    for (let point = 0; point < points - 1; point++) {
      const step = (wide * 2.24) / (points - 1);
      pen.lineTo(x - wide * 1.12 + step * (point + 0.5), low - tall * 0.42);
      pen.lineTo(x - wide * 1.12 + step * (point + 1), low - tall);
    }
    pen.lineTo(x + wide * 0.86, low);
    pen.closePath();
  });
  shape(GOLD, () => pen.roundRect(x - wide * 0.95, low - 0.022, wide * 1.9, 0.036, 0.012));
  for (let point = 0; point < points; point++) {
    const step = (wide * 2.24) / (points - 1);
    shape('#f7ead2', () => pen.arc(x - wide * 1.12 + step * point, low - tall, 0.015, 0, 7), 0.008);
  }
  for (const gem of [-0.5, 0, 0.5]) {
    fill(pen, RED, () => pen.arc(x + gem * wide, low - 0.004, 0.011, 0, 7));
  }
}
