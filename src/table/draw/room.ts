import { seededRandom, type RandomSource } from '../../engine/shuffle.ts';
import type { Rules } from '../../engine/rules.ts';
import type { Point } from '../geometry.ts';
import { feltEdge, placeSeat, type Layout } from '../layout.ts';
import { inABox } from '../scene.ts';
import { apart, blank, fade, fill, glow, line, type Pen } from './canvas.ts';
import { font, PRINT } from './fonts.ts';
import { drawRack } from './rack.ts';
import { drawShoeBox } from './shoe.ts';

export interface Window {
  /** In the page's pixels. */
  width: number;
  height: number;
  /** How many of the screen's own dots there are to one of those. */
  sharpness: number;
}

/**
 * Everything that never moves: the floor, the wooden rail, the felt and what's printed on it. It's
 * one picture, drawn when the window opens or changes size.
 */
export function drawRoom(
  layout: Layout,
  rules: Rules,
  window: Window,
  { scale, x, y }: { scale: number; x: number; y: number },
): HTMLCanvasElement {
  const { width, height, sharpness } = window;
  const { picture, pen } = blank(width * sharpness, height * sharpness);
  pen.setTransform(scale * sharpness, 0, 0, scale * sharpness, x * sharpness, y * sharpness);
  // The window, in the layout's own pixels. It can be wider or taller than the layout.
  const view = { x: -x / scale, y: -y / scale, w: width / scale, h: height / scale };
  const dot = 1 / (scale * sharpness);
  const random = seededRandom(1964);

  drawFloor(pen, layout, view, random, dot);
  drawRail(pen, layout, random);
  drawFelt(pen, layout, random, dot);
  drawPrint(pen, layout, rules, random, dot);
  drawRack(pen, layout);
  if (inABox(rules.decks)) drawShoeBox(pen, layout);
  return picture;
}

function trace(pen: Pen, points: readonly Point[]): void {
  points.forEach(({ x, y }, index) => (index === 0 ? pen.moveTo(x, y) : pen.lineTo(x, y)));
}

interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A dark patterned carpet that the lamp barely reaches. */
function drawFloor(pen: Pen, layout: Layout, view: View, random: RandomSource, dot: number): void {
  const unit = layout.height / 390;
  const middle = view.x + view.w / 2;
  pen.fillStyle = glow(pen, middle, layout.height * 0.55, layout.width * 0.72, [
    [0, '#2a1512'],
    [0.6, '#1b0e0d'],
    [1, '#0b0706'],
  ]);
  pen.fillRect(view.x, view.y, view.w, view.h);
  const step = 15 * unit;
  apart(pen, () => {
    pen.globalAlpha = 0.5;
    for (let row = 0; row * step * 0.5 < view.h + step; row++) {
      for (let column = -1; column * step < view.w + step; column++) {
        const x = view.x + (column + (row % 2) / 2) * step;
        const y = view.y + row * step * 0.5;
        line(pen, 'rgba(150, 92, 46, 0.22)', 0.8 * unit, () => {
          pen.moveTo(x, y - step * 0.42);
          pen.lineTo(x + step * 0.42, y);
          pen.lineTo(x, y + step * 0.42);
          pen.lineTo(x - step * 0.42, y);
          pen.closePath();
        });
        fill(pen, 'rgba(160, 60, 44, 0.3)', () => pen.arc(x, y, step * 0.07, 0, Math.PI * 2));
      }
    }
  });
  pen.fillStyle = tile(pen, random, dot, { strokes: 9000, length: 1.8, light: 0.04, dark: 0.2 });
  pen.fillRect(view.x, view.y, view.w, view.h);
}

/** Polished wood that follows the curve of the table, brightest where the lamp catches it. */
function drawRail(pen: Pen, layout: Layout, random: RandomSource): void {
  const { rail, width, height } = layout;
  const outer = feltEdge(layout, rail);
  apart(pen, () => {
    pen.shadowColor = 'rgba(0, 0, 0, 0.9)';
    pen.shadowBlur = rail * 2.4 * pen.getTransform().a;
    pen.shadowOffsetY = rail * 0.7 * pen.getTransform().a;
    fill(pen, '#2b140a', () => trace(pen, outer));
  });

  apart(pen, () => {
    pen.beginPath();
    trace(pen, outer);
    pen.clip();
    pen.lineJoin = 'round';
    // The grain: many thin lines side by side, each wandering a little from its place.
    const lines = Math.round(rail * 2.6);
    const woods = ['#7b4522', '#6a3717', '#54290f', '#8a5029', '#431f0b', '#734020', '#5e3114'];
    for (let index = 0; index <= lines; index++) {
      const out = (index / lines) * rail;
      const wander = 0.5 + random() * 1.6;
      const phase = random() * 7;
      const points = feltEdge(layout, 0, 90);
      const moved = feltEdge(layout, 1, 90);
      const path = points.map((point, at) => {
        const off = out + Math.sin(at * 0.11 + phase) * wander * (rail / 40);
        const one = moved[at]!;
        const clamped = Math.min(rail, Math.max(0, off));
        return {
          x: point.x + (one.x - point.x) * clamped,
          y: point.y + (one.y - point.y) * clamped,
        };
      });
      pen.globalAlpha = 0.35 + random() * 0.6;
      line(pen, woods[Math.floor(random() * woods.length)]!, (rail / lines) * 2.1, () =>
        trace(pen, path),
      );
    }
    // Short dark flecks along the grain, as in walnut.
    for (let fleck = 0; fleck < 900; fleck++) {
      const at = random() * 0.985;
      const out = random() * rail;
      const edge = fleckEdge(layout, out);
      const from = Math.floor(at * (edge.length - 2));
      const [a, b] = [edge[from]!, edge[from + 1]!];
      const start = random() * 0.6;
      const end = start + 0.12 + random() * 0.3;
      pen.globalAlpha = 0.12 + random() * 0.25;
      line(pen, '#1d0c04', rail * 0.018, () => {
        pen.moveTo(a.x + (b.x - a.x) * start, a.y + (b.y - a.y) * start);
        pen.lineTo(a.x + (b.x - a.x) * end, a.y + (b.y - a.y) * end);
      });
    }
  });

  // It's rounded, so it's dark along both sides and shines along the top.
  const shades = 26;
  for (let index = 0; index < shades; index++) {
    const at = (index + 0.5) / shades;
    const edge = feltEdge(layout, at * rail);
    const thick = (rail / shades) * 1.5;
    const side = Math.abs(at - 0.42) / 0.58;
    line(pen, `rgba(12, 4, 0, ${(side ** 2.2 * 0.78).toFixed(3)})`, thick, () => trace(pen, edge));
    const shine = Math.exp(-(((at - 0.36) / 0.13) ** 2));
    if (shine > 0.03) {
      const lit = glow(pen, width / 2, height * 0.42, width * 0.6, [
        [0, `rgba(255, 214, 158, ${(shine * 0.42).toFixed(3)})`],
        [0.62, `rgba(255, 196, 130, ${(shine * 0.3).toFixed(3)})`],
        [1, `rgba(255, 180, 110, ${(shine * 0.05).toFixed(3)})`],
      ]);
      line(pen, lit, thick, () => trace(pen, edge));
    }
  }
  // A narrow gleam where the lacquer is at its smoothest.
  const gleam = glow(pen, width / 2, height * 0.9, width * 0.34, [
    [0, 'rgba(255, 236, 205, 0.5)'],
    [1, 'rgba(255, 236, 205, 0)'],
  ]);
  line(pen, gleam, rail * 0.05, () => trace(pen, feltEdge(layout, rail * 0.33)));
}

const flecks = new WeakMap<Layout, Map<number, Point[]>>();

function fleckEdge(layout: Layout, out: number): Point[] {
  const places = flecks.get(layout) ?? new Map<number, Point[]>();
  flecks.set(layout, places);
  const near = Math.round((out / layout.rail) * 16);
  const edge = places.get(near) ?? feltEdge(layout, (near / 16) * layout.rail, 120);
  places.set(near, edge);
  return edge;
}

function drawFelt(pen: Pen, layout: Layout, random: RandomSource, dot: number): void {
  const { width, height, rail } = layout;
  const edge = feltEdge(layout);
  const [x, y] = [width / 2, height * (layout.name === 'phone' ? 0.44 : 0.4)];
  apart(pen, () => {
    pen.beginPath();
    trace(pen, edge);
    pen.clip();
    apart(pen, () => {
      // The pool of light is as wide as the table, not round.
      pen.translate(x, y);
      pen.scale(1, (height / width) * 1.32);
      pen.fillStyle = glow(pen, 0, 0, width * 0.56, [
        [0, '#317e55'],
        [0.2, '#296e4a'],
        [0.42, '#1c5438'],
        [0.65, '#103823'],
        [0.85, '#092417'],
        [1, '#05160e'],
      ]);
      pen.fillRect(-width, -height * 3, width * 2, height * 6);
    });
    // The nap of the cloth, brushed in uneven patches.
    apart(pen, () => {
      for (let patch = 0; patch < 70; patch++) {
        const [px, py] = [random() * width, random() * height];
        const size = (0.05 + random() * 0.13) * width;
        const color = random() < 0.5 ? '255, 255, 210' : '0, 20, 8';
        pen.fillStyle = glow(pen, px, py, size, [
          [0, `rgba(${color}, 0.035)`],
          [1, `rgba(${color}, 0)`],
        ]);
        pen.fillRect(px - size, py - size, size * 2, size * 2);
      }
    });
    pen.fillStyle = tile(pen, random, dot, {
      strokes: 26000,
      length: 1.7,
      light: 0.075,
      dark: 0.17,
    });
    pen.fillRect(0, 0, width, height);
    // The lamp hangs over the middle, so the rail throws its shadow outward and only a thin dark
    // line is left where the cloth is tucked under the wood.
    for (let step = 1; step <= 16; step++) {
      line(pen, 'rgba(0, 8, 3, 0.055)', rail * 2.6 * (step / 16) ** 1.8, () => trace(pen, edge));
    }
  });
  const brass = fade(
    pen,
    [0, 0],
    [width, 0],
    [
      [0, '#4e3714'],
      [0.25, '#a37b34'],
      [0.5, '#e7c676'],
      [0.75, '#a37b34'],
      [1, '#4e3714'],
    ],
  );
  line(pen, '#120803', rail * 0.13, () => trace(pen, feltEdge(layout, rail * 0.03)));
  line(pen, brass, rail * 0.055, () => trace(pen, feltEdge(layout, rail * 0.045)));
}

/** What the table says about its rules, printed on the cloth like everything else on it. */
function drawPrint(
  pen: Pen,
  layout: Layout,
  rules: Rules,
  random: RandomSource,
  dot: number,
): void {
  const { print, width, height } = layout;
  const { a } = pen.getTransform();
  const { picture, pen: ink } = blank(width * a, height * a);
  ink.scale(a, a);
  const color = '#e8cd8c';
  const pays = rules.blackjackPays === '3-to-2' ? '3 TO 2' : '6 TO 5';
  curved(ink, `BLACKJACK PAYS ${pays}`, layout, print.y, print.size, color, print.size * 0.13);
  const soft = rules.dealerHitsSoft17
    ? 'Dealer must draw to 16 and hit soft 17'
    : 'Dealer must draw to 16 and stand on all 17s';
  curved(ink, soft, layout, print.smallY, print.small, color, print.small * 0.05);
  drawInsuranceLine(ink, layout, color);

  layout.seats.forEach((seat, index) => {
    const { circle } = placeSeat(layout, index, [{ cards: 2, piles: 1 }]);
    const radius = seat.chip * 0.66;
    line(ink, color, seat.chip * 0.055, () => ink.arc(circle.x, circle.y, radius, 0, Math.PI * 2));
    line(ink, color, seat.chip * 0.02, () =>
      ink.arc(circle.x, circle.y, radius * 0.88, 0, Math.PI * 2),
    );
  });

  // Years of cards have worn the ink away in places.
  apart(ink, () => {
    ink.globalCompositeOperation = 'destination-out';
    ink.fillStyle = tile(ink, random, dot, { strokes: 16000, length: 1.8, light: 0, dark: 0.45 });
    ink.fillRect(0, 0, width, height);
  });
  apart(pen, () => {
    pen.globalAlpha = 0.72;
    pen.drawImage(picture, 0, 0, width, height);
  });
}

/** Two lines with words between them, curving across in front of the player's cards. */
function drawInsuranceLine(ink: Pen, layout: Layout, color: string): void {
  const { print, width } = layout;
  const size = print.small * 1.06;
  const y = print.smallY + print.small * 2.5;
  curved(ink, 'INSURANCE PAYS 2 TO 1', layout, y, size, color, size * 0.3);
  for (const off of [-size * 1.05, size * 0.75]) {
    line(ink, color, size * 0.075, () => {
      for (let step = 0; step <= 40; step++) {
        const x = width / 2 + (step / 20 - 1) * print.width * 0.56;
        const at = y + off + sagAt(layout, x);
        if (step === 0) ink.moveTo(x, at);
        else ink.lineTo(x, at);
      }
    });
  }
}

/** How far the printed lines hang down at a place across: most in the middle. */
function sagAt({ print, width }: Layout, x: number): number {
  const across = (x - width / 2) / (print.width / 2);
  return -print.sag * across * across;
}

/** Text along that same curve, letter by letter. */
function curved(
  pen: Pen,
  text: string,
  layout: Layout,
  y: number,
  size: number,
  color: string,
  gap: number,
): void {
  apart(pen, () => {
    pen.font = font(PRINT, size);
    pen.fillStyle = color;
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';
    const letters = [...text].map((letter) => ({ letter, w: pen.measureText(letter).width + gap }));
    let x = (layout.width - letters.reduce((sum, { w }) => sum + w, 0)) / 2;
    for (const { letter, w } of letters) {
      const at = x + w / 2;
      const slope = sagAt(layout, at + 1) - sagAt(layout, at - 1);
      apart(pen, () => {
        pen.translate(at, y + sagAt(layout, at));
        pen.rotate(Math.atan2(slope, 2));
        pen.fillText(letter, 0, 0);
      });
      x += w;
    }
  });
}

interface Weave {
  strokes: number;
  length: number;
  light: number;
  dark: number;
}

/** A small square of cloth fibers that repeats without a seam. */
function tile(
  pen: Pen,
  random: RandomSource,
  dot: number,
  { strokes, length, light, dark }: Weave,
): CanvasPattern {
  const size = 420;
  const { picture, pen: cloth } = blank(size, size);
  cloth.lineCap = 'round';
  for (let index = 0; index < strokes; index++) {
    const [x, y] = [random() * size, random() * size];
    const angle = random() * Math.PI * 2;
    const reach = length * (0.5 + random());
    const bright = random() < 0.5;
    const alpha = random() * (bright ? light : dark);
    if (alpha < 0.004) continue;
    cloth.strokeStyle = bright ? `rgba(235, 255, 225, ${alpha})` : `rgba(0, 12, 4, ${alpha})`;
    cloth.lineWidth = 0.6 + random() * 0.6;
    cloth.beginPath();
    // Drawn again on the other side wherever it crosses an edge.
    for (const across of x < 8 ? [0, size] : x > size - 8 ? [0, -size] : [0]) {
      for (const down of y < 8 ? [0, size] : y > size - 8 ? [0, -size] : [0]) {
        cloth.moveTo(x + across, y + down);
        cloth.lineTo(x + across + Math.cos(angle) * reach, y + down + Math.sin(angle) * reach);
      }
    }
    cloth.stroke();
  }
  const pattern = pen.createPattern(picture, 'repeat');
  if (!pattern) throw new Error('This browser cannot repeat a picture.');
  // One dot of the pattern is one dot of the screen, so that it stays fine on every screen.
  pattern.setTransform(new DOMMatrix().scale(dot));
  return pattern;
}
