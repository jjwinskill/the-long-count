import type { RandomSource } from '../../engine/shuffle.ts';
import { feltEdge, placeSeat, type Layout } from '../layout.ts';
import { apart, fade, fill, glow, line, type Pen } from './canvas.ts';
import { tile, trace, type View } from './cloth.ts';
import { font, PRINT } from './fonts.ts';

/** The only seat anybody ever takes here. */
const CHAIR = 2;

/**
 * Earl's kitchen, seen from over the table: the linoleum, a checked oilcloth that hangs over the
 * edge, and what's always on it. The table has the shape of the others, so that nothing on it has to
 * move. In the scenes it has the same cloth, under the same lamp.
 */
export function drawKitchen(
  pen: Pen,
  layout: Layout,
  view: View,
  random: RandomSource,
  dot: number,
): void {
  drawLinoleum(pen, layout, view, random, dot);
  drawHem(pen, layout);
  drawOilcloth(pen, layout, random, dot);
  const { circle } = placeSeat(layout, CHAIR, [{ cards: 2, piles: 1 }]);
  drawCoffeeRing(pen, circle.x, circle.y, layout.seats[CHAIR]!.chip * 0.7, random);
  const unit = layout.height / 390;
  const [right, left] = [layout.seats[0]!.space, layout.seats[4]!.space];
  drawAshtray(pen, right.x - 6 * unit, right.y + 6 * unit, 25 * unit);
  drawCup(pen, left.x + 4 * unit, left.y - 6 * unit, 21 * unit);
  drawMatchbox(pen, layout);
}

/** Old tiles in two colors that used to be further apart. */
function drawLinoleum(
  pen: Pen,
  layout: Layout,
  view: View,
  random: RandomSource,
  dot: number,
): void {
  const unit = layout.height / 390;
  const size = 46 * unit;
  pen.fillStyle = '#2b1a14';
  pen.fillRect(view.x, view.y, view.w, view.h);
  for (let row = 0; row * size < view.h; row++) {
    for (let column = 0; column * size < view.w; column++) {
      const worn = random() * 0.05;
      pen.fillStyle = (row + column) % 2 ? '#4a3124' : '#2c2320';
      pen.fillRect(view.x + column * size, view.y + row * size, size, size);
      pen.fillStyle = `rgba(255, 220, 170, ${worn})`;
      pen.fillRect(view.x + column * size, view.y + row * size, size, size);
      line(pen, 'rgba(8, 4, 2, 0.55)', 0.8 * unit, () =>
        pen.rect(view.x + column * size, view.y + row * size, size, size),
      );
    }
  }
  pen.fillStyle = tile(pen, random, dot, { strokes: 7000, length: 1.6, light: 0.05, dark: 0.25 });
  pen.fillRect(view.x, view.y, view.w, view.h);
  // The lamp hangs over the table, and hardly any of it gets down here.
  pen.fillStyle = glow(pen, view.x + view.w / 2, layout.height * 0.5, layout.width * 0.7, [
    [0, 'rgba(10, 5, 3, 0.2)'],
    [0.6, 'rgba(10, 5, 3, 0.62)'],
    [1, 'rgba(10, 5, 3, 0.88)'],
  ]);
  pen.fillRect(view.x, view.y, view.w, view.h);
}

/** The cloth where it hangs down, in folds. It takes the place of the wooden rail. */
function drawHem(pen: Pen, layout: Layout): void {
  const { rail } = layout;
  const outer = feltEdge(layout, rail);
  const inner = feltEdge(layout);
  apart(pen, () => {
    pen.shadowColor = 'rgba(0, 0, 0, 0.9)';
    pen.shadowBlur = rail * 1.6 * pen.getTransform().a;
    pen.shadowOffsetY = rail * 0.5 * pen.getTransform().a;
    fill(pen, '#6d2a1c', () => trace(pen, outer));
  });
  apart(pen, () => {
    // Each fold is a strip from the edge of the table to the end of the cloth.
    for (let at = 0; at < outer.length - 1; at++) {
      const [a, b, c, d] = [inner[at]!, inner[at + 1]!, outer[at + 1]!, outer[at]!];
      const fold = 0.5 + 0.5 * Math.sin(at * 1.05);
      fill(pen, `rgba(18, 5, 3, ${(0.18 + fold * 0.5).toFixed(3)})`, () => {
        trace(pen, [a, b, c, d]);
        pen.closePath();
      });
    }
  });
  line(pen, 'rgba(255, 224, 178, 0.32)', rail * 0.07, () =>
    trace(pen, feltEdge(layout, rail * 0.78)),
  );
  line(pen, 'rgba(12, 4, 2, 0.65)', rail * 0.12, () => trace(pen, feltEdge(layout, rail * 0.02)));
  line(pen, 'rgba(255, 214, 160, 0.5)', rail * 0.06, () => trace(pen, feltEdge(layout, 0)));
}

function drawOilcloth(pen: Pen, layout: Layout, random: RandomSource, dot: number): void {
  const { width, height } = layout;
  const check = height * 0.056;
  apart(pen, () => {
    pen.beginPath();
    trace(pen, feltEdge(layout));
    pen.clip();
    pen.fillStyle = '#b1593a';
    pen.fillRect(0, 0, width, height);
    // Threads one way, then the other. Where both are dark, so is the check.
    pen.fillStyle = 'rgba(86, 20, 16, 0.5)';
    const from = (width / 2) % (check * 2);
    for (let x = from - check * 2.5; x < width; x += check * 2) pen.fillRect(x, 0, check, height);
    for (let y = -check * 0.4; y < height; y += check * 2) pen.fillRect(0, y, width, check);
    pen.strokeStyle = 'rgba(255, 224, 178, 0.1)';
    pen.lineWidth = check * 0.05;
    pen.beginPath();
    for (let x = from - check * 1.5; x < width; x += check * 2) {
      pen.moveTo(x + check / 2, 0);
      pen.lineTo(x + check / 2, height);
    }
    for (let y = check * 1.1; y < height; y += check * 2) {
      pen.moveTo(0, y);
      pen.lineTo(width, y);
    }
    pen.stroke();
    // Two creases, from the drawer it's kept in on Sundays.
    for (const x of [0.29, 0.71]) {
      pen.fillStyle = fade(
        pen,
        [width * x - check, 0],
        [width * x + check, 0],
        [
          [0, 'rgba(255, 226, 186, 0)'],
          [0.46, 'rgba(255, 226, 186, 0.13)'],
          [0.5, 'rgba(20, 5, 3, 0.3)'],
          [1, 'rgba(20, 5, 3, 0)'],
        ],
      );
      pen.fillRect(width * x - check, 0, check * 2, height);
    }
    pen.fillStyle = tile(pen, random, dot, {
      strokes: 9000,
      length: 1.5,
      light: 0.06,
      dark: 0.12,
    });
    pen.fillRect(0, 0, width, height);
    // One bulb, low over the middle.
    apart(pen, () => {
      pen.translate(width / 2, height * (layout.name === 'phone' ? 0.44 : 0.4));
      pen.scale(1, (height / width) * 1.32);
      pen.fillStyle = glow(pen, 0, 0, width * 0.56, [
        [0, 'rgba(255, 214, 140, 0.2)'],
        [0.22, 'rgba(60, 22, 10, 0.14)'],
        [0.45, 'rgba(34, 11, 6, 0.42)'],
        [0.7, 'rgba(22, 7, 4, 0.68)'],
        [1, 'rgba(14, 4, 3, 0.86)'],
      ]);
      pen.fillRect(-width, -height * 3, width * 2, height * 6);
    });
  });
}

/** Where the matchsticks go. Somebody put a cup down here once, and nobody ever wiped it up. */
function drawCoffeeRing(pen: Pen, x: number, y: number, r: number, random: RandomSource): void {
  const parts = 40;
  for (let part = 0; part < parts; part++) {
    const [from, to] = [part, part + 1.3].map((at) => (at / parts) * Math.PI * 2);
    const wet = 0.4 + 0.32 * Math.sin(part * 0.5 + 1) + random() * 0.12;
    line(pen, `rgba(30, 10, 4, ${wet.toFixed(3)})`, r * (0.09 + wet * 0.08), () =>
      pen.arc(x, y, r, from!, to!),
    );
  }
  line(pen, 'rgba(30, 10, 4, 0.3)', r * 0.05, () => pen.arc(x, y, r * 0.88, 0.4, 3.4));
  for (const [dx, dy, size] of [
    [1.34, -0.2, 0.07],
    [1.2, 0.42, 0.045],
    [-1.28, 0.6, 0.05],
  ] as const) {
    fill(pen, 'rgba(30, 10, 4, 0.5)', () =>
      pen.arc(x + dx * r, y + dy * r, size * r, 0, Math.PI * 2),
    );
  }
}

export function castShadow(pen: Pen, r: number, draw: () => void): void {
  apart(pen, () => {
    const { a } = pen.getTransform();
    pen.shadowColor = 'rgba(0, 0, 0, 0.75)';
    pen.shadowBlur = r * 0.5 * a;
    pen.shadowOffsetY = r * 0.16 * a;
    draw();
  });
}

/** An ashtray with a history, and the cigarette that's been going since supper. */
export function drawAshtray(pen: Pen, x: number, y: number, r: number): void {
  const disk = (size: number) => () => pen.arc(x, y, r * size, 0, Math.PI * 2);
  castShadow(pen, r, () => fill(pen, '#6b2c1d', disk(1)));
  fill(
    pen,
    fade(
      pen,
      [x - r, y - r],
      [x + r, y + r],
      [
        [0, '#c76a3f'],
        [0.4, '#7d3522'],
        [1, '#33120c'],
      ],
    ),
    disk(1),
  );
  fill(pen, '#1a0c09', disk(0.7));
  fill(
    pen,
    glow(pen, x, y, r * 0.62, [
      [0, 'rgba(150, 138, 126, 0.75)'],
      [0.6, 'rgba(110, 98, 90, 0.4)'],
      [1, 'rgba(60, 50, 46, 0)'],
    ]),
    disk(0.62),
  );
  line(pen, 'rgba(255, 214, 160, 0.4)', r * 0.05, () =>
    pen.arc(x, y, r * 0.97, Math.PI * 1.05, Math.PI * 1.85),
  );
  apart(pen, () => {
    pen.translate(x - r * 0.16, y - r * 0.02);
    pen.rotate(-0.42);
    fill(pen, '#efe2c8', () => pen.rect(0, -r * 0.08, r * 1.24, r * 0.16));
    fill(pen, '#b9773a', () => pen.rect(r * 0.92, -r * 0.08, r * 0.32, r * 0.16));
    fill(pen, '#5d544e', () => pen.rect(-r * 0.2, -r * 0.08, r * 0.2, r * 0.16));
    fill(pen, '#ff7a3c', () => pen.rect(-r * 0.03, -r * 0.08, r * 0.06, r * 0.16));
  });
}

/** Coffee, black. It's been on the stove since this morning. */
function drawCup(pen: Pen, x: number, y: number, r: number): void {
  const disk = (size: number, color: string | CanvasGradient) =>
    fill(pen, color, () => pen.arc(x, y, r * size, 0, Math.PI * 2));
  castShadow(pen, r, () => disk(1.55, '#b9a98a'));
  disk(
    1.55,
    glow(pen, x + r * 0.5, y - r * 0.4, r * 2.2, [
      [0, '#c9b896'],
      [1, '#6d5c45'],
    ]),
  );
  line(pen, 'rgba(110, 32, 22, 0.8)', r * 0.07, () => pen.arc(x, y, r * 1.38, 0, Math.PI * 2));
  castShadow(pen, r * 0.8, () => {
    line(pen, '#b5a482', r * 0.24, () => pen.arc(x - r * 1.05, y + r * 0.42, r * 0.38, 0.6, 5.2));
    disk(1, '#cdbc9a');
  });
  disk(0.84, '#1b0d08');
  disk(
    0.84,
    glow(pen, x + r * 0.35, y - r * 0.35, r * 0.7, [
      [0, 'rgba(190, 116, 62, 0.55)'],
      [1, 'rgba(60, 26, 12, 0)'],
    ]),
  );
}

/** Kitchen matches, in the place of a casino's rack of chips. This is the bank. */
function drawMatchbox(pen: Pen, { rack }: Layout): void {
  const { x, y, w, h } = rack;
  const [left, wide, bottom] = [x + w * 0.16, w * 0.68, y + h];
  castShadow(pen, h * 0.5, () =>
    fill(pen, '#8f2f22', () => pen.roundRect(left, y - h, wide, h * 2, h * 0.06)),
  );
  fill(
    pen,
    fade(
      pen,
      [left, 0],
      [left + wide, 0],
      [
        [0, '#5f1c14'],
        [0.5, '#a63a29'],
        [1, '#5f1c14'],
      ],
    ),
    () => pen.roundRect(left, y - h, wide, h * 2, h * 0.06),
  );
  // The strip to strike them on.
  fill(pen, '#2a1a14', () => pen.rect(left, bottom - h * 0.2, wide, h * 0.2));
  line(pen, 'rgba(255, 224, 178, 0.75)', h * 0.035, () =>
    pen.rect(left + h * 0.12, y - h, wide - h * 0.24, h * 1.7),
  );
  pen.fillStyle = '#ffe3b0';
  // The dealer's side of the box is outside the window, so the words go where they can be seen.
  const top = Math.max(0, y);
  const seen = bottom - h * 0.28 - top;
  pen.font = font(PRINT, seen * 0.72);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText('KITCHEN MATCHES', left + wide / 2, top + seen / 2, wide * 0.86);
}
