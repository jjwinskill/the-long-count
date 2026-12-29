import { Rectangle, Texture } from 'pixi.js';
import { decksOf, type Card } from '../engine/card.ts';
import type { Rules } from '../engine/rules.ts';
import { CHIPS, type Chip } from './chips.ts';
import { blank, fade, fill, line, type Pen } from './draw/canvas.ts';
import { drawBack, drawFace } from './draw/card.ts';
import { CHIP_THICKNESS, drawChip } from './draw/chip.ts';
import { drawMatches } from './draw/match.ts';
import { drawCardShadow, drawChipShadow, drawPool } from './draw/soft.ts';
import { drawShoeFront } from './draw/shoe.ts';
import { drawTag } from './draw/tag.ts';
import { drawTray } from './draw/tray.ts';
import { CARD_HEIGHT, TAGS, type Layout, type TagPlace } from './layout.ts';
import type { TableLook } from './table-look.ts';

/** Every picture that can be on the table, drawn once for one window size. */
export interface Pictures {
  /** How many of the screen's dots there are to one of the layout's pixels. */
  sharpness: number;
  decks: Rules['decks'];
  /** Whether the bets are matchsticks, which nobody can lay down straight. */
  matches: boolean;
  face(card: Card): Texture;
  back: Texture;
  cutCard: Texture;
  chip(chip: Chip): Texture;
  /** What a card counts, to go on the card. */
  tag(value: -1 | 0 | 1, place: TagPlace): Texture;
  cardShadow: Texture;
  chipShadow: Texture;
  pool: Texture;
  /** The front of the shoe with a card in it, and where that goes. */
  shoeFront: { texture: Texture; x: number; y: number; width: number; height: number };
  tray: { behind: Texture; before: Texture; edges: Texture; top: Texture };
  destroy(): void;
}

export function drawPictures(
  layout: Layout,
  decks: Rules['decks'],
  look: TableLook,
  matches: boolean,
  sharpness: number,
): Pictures {
  const widest = Math.max(layout.dealer.card, ...layout.seats.map(({ card }) => card));
  const cardSize = Math.ceil(widest * sharpness);
  const faces = decksOf(1);
  const cards = sheet(
    [
      ...faces.map((card) => (pen: Pen) => drawFace(pen, card, cardSize)),
      (pen) => drawBack(pen, cardSize),
      (pen) => drawCutCard(pen, cardSize),
    ],
    cardSize,
    Math.ceil(cardSize * CARD_HEIGHT),
  );
  const chipSize = Math.ceil(Math.max(...layout.seats.map(({ chip }) => chip)) * sharpness);
  const chips = sheet(
    CHIPS.map((chip) => (pen: Pen) => drawPiece(pen, chip, chipSize, matches)),
    chipSize,
    Math.ceil(chipSize * (1 + CHIP_THICKNESS)),
  );
  const tags = new Map(
    (Object.keys(TAGS) as TagPlace[]).flatMap((place) =>
      ([-1, 0, 1] as const).map((value) => {
        const { w, h } = TAGS[place];
        const picture = drawTag(value, w * cardSize, h * cardSize);
        return [`${place} ${value}`, smooth(picture)] as const;
      }),
    ),
  );
  const tray = drawTray(layout, decks, look, sharpness);
  const front = drawShoeFront(layout, sharpness);
  const shoeFront = { ...front, texture: smooth(front.picture) };
  const byName = new Map(faces.map((card, index) => [nameOf(card), cards[index]!]));
  const singles = {
    cardShadow: smooth(drawCardShadow(14)),
    chipShadow: smooth(drawChipShadow()),
    pool: smooth(drawPool(look)),
  };
  const trayTextures = {
    behind: smooth(tray.behind),
    before: smooth(tray.before),
    edges: smooth(tray.edges),
    top: smooth(tray.top),
  };
  const sheets = [cards[0]!.source, chips[0]!.source];
  return {
    sharpness,
    decks,
    matches,
    face: (card) => byName.get(nameOf(card))!,
    back: cards[faces.length]!,
    cutCard: cards[faces.length + 1]!,
    chip: (chip) => chips[CHIPS.indexOf(chip)]!,
    tag: (value, place) => tags.get(`${place} ${value}`)!,
    ...singles,
    shoeFront,
    tray: trayTextures,
    destroy() {
      for (const texture of [...cards, ...chips]) texture.destroy(false);
      for (const source of sheets) source.destroy();
      for (const texture of [
        ...Object.values(singles),
        ...Object.values(trayTextures),
        ...tags.values(),
        shoeFront.texture,
      ]) {
        texture.destroy(true);
      }
    },
  };
}

/** A chip, or what stands for one where nobody has any. */
export function drawPiece(pen: Pen, chip: Chip, size: number, matches: boolean): void {
  if (matches) drawMatches(pen, chip, size);
  else drawChip(pen, chip, size);
}

function nameOf({ rank, suit }: Card): string {
  return `${rank}${suit}`;
}

/** Many small pictures on one big one, which is much quicker to draw from. */
function sheet(draws: readonly ((pen: Pen) => void)[], width: number, height: number): Texture[] {
  // Room between them, so that a smaller copy doesn't pick up its neighbor.
  const gap = 8;
  const across = Math.ceil(Math.sqrt((draws.length * (height + gap)) / (width + gap)));
  const down = Math.ceil(draws.length / across);
  const { picture, pen } = blank(across * (width + gap), down * (height + gap));
  const frames = draws.map((draw, index) => {
    const x = (index % across) * (width + gap) + gap / 2;
    const y = Math.floor(index / across) * (height + gap) + gap / 2;
    pen.save();
    pen.translate(x, y);
    draw(pen);
    pen.restore();
    return new Rectangle(x, y, width, height);
  });
  const { source } = smooth(picture);
  return frames.map((frame) => new Texture({ source, frame }));
}

/** A picture that still looks right when it's drawn smaller. */
function smooth(picture: HTMLCanvasElement): Texture {
  const texture = Texture.from(picture, true);
  texture.source.autoGenerateMipmaps = true;
  texture.source.scaleMode = 'linear';
  return texture;
}

/** The plastic card that says when to shuffle. */
function drawCutCard(pen: Pen, w: number): void {
  const h = w * CARD_HEIGHT;
  const plastic = fade(
    pen,
    [0, 0],
    [w, h],
    [
      [0, '#cfae3e'],
      [1, '#b8952a'],
    ],
  );
  fill(pen, plastic, () => pen.roundRect(0, 0, w, h, w * 0.075));
  line(pen, 'rgba(255, 240, 180, 0.35)', w * 0.02, () =>
    pen.roundRect(w * 0.01, w * 0.01, w * 0.98, h - w * 0.02, w * 0.07),
  );
}
