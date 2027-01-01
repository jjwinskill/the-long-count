import type { RandomSource } from '../../engine/shuffle.ts';
import { feltEdge, type Layout } from '../layout.ts';
import { apart, fade, fill, glow, line, type Pen } from './canvas.ts';
import { tile, trace, type View } from './cloth.ts';
import { font, PRINT } from './fonts.ts';
import { castShadow, drawAshtray } from './kitchen.ts';

/**
 * Lorraine's motel room, seen from over the table: a carpet nobody wants to know more about, a
 * laminate top with a metal edge, her glass and her ashtray, and the key to the door. The sign
 * outside the window colors one side of it. Everything has the same place as on any other table.
 */
export function drawMotel(
  pen: Pen,
  layout: Layout,
  view: View,
  random: RandomSource,
  dot: number,
): void {
  drawCarpet(pen, layout, view, random, dot);
  drawEdge(pen, layout);
  drawTop(pen, layout, random, dot);
  const unit = layout.height / 390;
  const [right, left] = [layout.seats[0]!.space, layout.seats[4]!.space];
  drawAshtray(pen, right.x - 6 * unit, right.y + 6 * unit, 25 * unit);
  drawGlass(pen, left.x + 4 * unit, left.y - 6 * unit, 19 * unit);
  drawKey(pen, layout);
}

function drawCarpet(pen: Pen, layout: Layout, view: View, random: RandomSource, dot: number): void {
  const unit = layout.height / 390;
  pen.fillStyle = '#1c1426';
  pen.fillRect(view.x, view.y, view.w, view.h);
  const step = 22 * unit;
  for (let row = 0; row * step < view.h + step; row++) {
    for (let column = 0; column * step < view.w + step; column++) {
      const [x, y] = [view.x + (column + (row % 2) / 2) * step, view.y + row * step];
      line(pen, 'rgba(178, 84, 120, 0.16)', 1.1 * unit, () =>
        pen.arc(x, y, step * 0.36, 0, Math.PI * 2),
      );
    }
  }
  pen.fillStyle = tile(pen, random, dot, { strokes: 9000, length: 2, light: 0.05, dark: 0.3 });
  pen.fillRect(view.x, view.y, view.w, view.h);
  pen.fillStyle = glow(pen, view.x + view.w / 2, layout.height * 0.5, layout.width * 0.7, [
    [0, 'rgba(9, 6, 14, 0.2)'],
    [0.6, 'rgba(9, 6, 14, 0.6)'],
    [1, 'rgba(9, 6, 14, 0.86)'],
  ]);
  pen.fillRect(view.x, view.y, view.w, view.h);
}

/** Ribbed metal around the top, in the place of a wooden rail. */
function drawEdge(pen: Pen, layout: Layout): void {
  const { rail, width } = layout;
  apart(pen, () => {
    pen.shadowColor = 'rgba(0, 0, 0, 0.9)';
    pen.shadowBlur = rail * 1.6 * pen.getTransform().a;
    pen.shadowOffsetY = rail * 0.5 * pen.getTransform().a;
    const metal = fade(
      pen,
      [0, 0],
      [width, 0],
      [
        [0, '#6b5a66'],
        [0.5, '#a08f92'],
        [1, '#b56a7c'],
      ],
    );
    fill(pen, metal, () => trace(pen, feltEdge(layout, rail * 0.72)));
  });
  for (const at of [0.56, 0.38, 0.2]) {
    line(pen, 'rgba(18, 10, 18, 0.6)', rail * 0.08, () => trace(pen, feltEdge(layout, rail * at)));
    line(pen, 'rgba(255, 226, 220, 0.28)', rail * 0.03, () =>
      trace(pen, feltEdge(layout, rail * (at + 0.07))),
    );
  }
}

/** The pattern that was on every table in 1955: little boomerangs, pointing nowhere. */
function drawTop(pen: Pen, layout: Layout, random: RandomSource, dot: number): void {
  const { width, height } = layout;
  const unit = height / 390;
  apart(pen, () => {
    pen.beginPath();
    trace(pen, feltEdge(layout));
    pen.clip();
    pen.fillStyle = '#5b4658';
    pen.fillRect(0, 0, width, height);
    const step = 34 * unit;
    const colors = [
      'rgba(122, 190, 186, 0.3)',
      'rgba(236, 200, 176, 0.26)',
      'rgba(24, 14, 26, 0.42)',
    ];
    for (let row = 0; row * step < height + step; row++) {
      for (let column = 0; column * step < width + step; column++) {
        const x = (column + random() * 0.7) * step;
        const y = (row + random() * 0.7) * step;
        const turn = random() * Math.PI * 2;
        const long = step * 0.24;
        apart(pen, () => {
          pen.translate(x, y);
          pen.rotate(turn);
          pen.lineCap = 'round';
          pen.lineJoin = 'round';
          line(pen, colors[Math.floor(random() * colors.length)]!, 2.1 * unit, () => {
            pen.moveTo(-long, long * 0.55);
            pen.quadraticCurveTo(0, -long * 0.9, long, long * 0.55);
          });
        });
      }
    }
    pen.fillStyle = tile(pen, random, dot, { strokes: 5000, length: 1.4, light: 0.05, dark: 0.1 });
    pen.fillRect(0, 0, width, height);
    // The lamp on the dresser.
    apart(pen, () => {
      pen.translate(width / 2, height * (layout.name === 'phone' ? 0.44 : 0.4));
      pen.scale(1, (height / width) * 1.32);
      pen.fillStyle = glow(pen, 0, 0, width * 0.56, [
        [0, 'rgba(255, 205, 150, 0.16)'],
        [0.22, 'rgba(50, 22, 34, 0.2)'],
        [0.45, 'rgba(28, 12, 26, 0.5)'],
        [0.7, 'rgba(18, 8, 20, 0.74)'],
        [1, 'rgba(12, 5, 14, 0.88)'],
      ]);
      pen.fillRect(-width, -height * 3, width * 2, height * 6);
    });
    // And the sign outside.
    pen.fillStyle = glow(pen, width * 1.02, height * 0.2, width * 0.42, [
      [0, 'rgba(255, 79, 109, 0.34)'],
      [0.5, 'rgba(196, 58, 92, 0.16)'],
      [1, 'rgba(107, 37, 80, 0)'],
    ]);
    pen.fillRect(0, 0, width, height);
  });
}

/** Whiskey, from above. There's only ever one glass. */
function drawGlass(pen: Pen, x: number, y: number, r: number): void {
  const disk = (size: number) => () => pen.arc(x, y, r * size, 0, Math.PI * 2);
  castShadow(pen, r, () => fill(pen, 'rgba(214, 190, 190, 0.5)', disk(1)));
  fill(pen, 'rgba(40, 22, 30, 0.85)', disk(0.9));
  fill(
    pen,
    glow(pen, x - r * 0.2, y + r * 0.2, r, [
      [0, '#d98a3c'],
      [0.6, '#9a4f20'],
      [1, '#54260f'],
    ]),
    disk(0.8),
  );
  // Two pieces of ice.
  for (const [dx, dy, turn] of [
    [-0.24, -0.16, 0.5],
    [0.26, 0.2, -0.3],
  ] as const) {
    apart(pen, () => {
      pen.translate(x + dx * r, y + dy * r);
      pen.rotate(turn);
      fill(pen, 'rgba(255, 236, 214, 0.42)', () =>
        pen.roundRect(-r * 0.26, -r * 0.24, r * 0.52, r * 0.48, r * 0.08),
      );
    });
  }
  line(pen, 'rgba(255, 238, 228, 0.6)', r * 0.07, () => pen.arc(x, y, r * 0.95, 3.5, 5.3));
}

/** The key to the room on its tag, where a casino has its chips and Earl has his matches. */
function drawKey(pen: Pen, { rack }: Layout): void {
  const { x, y, w, h } = rack;
  const top = Math.max(0, y);
  const bottom = y + h;
  const seen = bottom - top;
  const [left, wide] = [x + w * 0.22, w * 0.42];
  castShadow(pen, seen * 0.5, () =>
    fill(pen, '#7a2440', () => pen.roundRect(left, y - h, wide, h * 2, h * 0.16)),
  );
  line(pen, 'rgba(255, 220, 200, 0.6)', seen * 0.05, () =>
    pen.roundRect(left + seen * 0.12, y - h, wide - seen * 0.24, h * 2 - seen * 0.14, h * 0.12),
  );
  pen.fillStyle = '#ffe3cf';
  pen.font = font(PRINT, seen * 0.6);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText('ROOM 9', left + wide / 2, top + seen * 0.44, wide * 0.8);
  // The ring, and the key beside it.
  const middle = top + seen * 0.46;
  const end = left + wide;
  line(pen, '#c9a24e', seen * 0.08, () =>
    pen.arc(end + seen * 0.2, middle, seen * 0.24, 0, Math.PI * 2),
  );
  castShadow(pen, seen * 0.3, () =>
    fill(pen, '#d8b468', () => {
      pen.rect(end + seen * 0.42, middle - seen * 0.07, seen * 1.5, seen * 0.14);
      pen.rect(end + seen * 1.5, middle, seen * 0.12, seen * 0.26);
      pen.rect(end + seen * 1.74, middle, seen * 0.12, seen * 0.2);
    }),
  );
}
