import { Container, Rectangle, Sprite, Texture } from 'pixi.js';
import { hiLoValue } from '../counting/hi-lo.ts';
import { chipsFor } from './chips.ts';
import { CHIP_THICKNESS } from './draw/chip.ts';
import { drawLabel, LABEL_MARGIN } from './draw/label.ts';
import { CARD_SHADOW, CHIP_SHADOW } from './draw/soft.ts';
import { TRAY_MARGIN } from './draw/tray.ts';
import { turn } from './geometry.ts';
import { CARD_HEIGHT, TAGS, type Layout } from './layout.ts';
import { brightness, lampColor } from './light.ts';
import type { Pictures } from './pictures.ts';
import type { Look, Thing } from './scene.ts';
import { placePile, TOP_CARD } from './tray.ts';

/** Draws one thing on the table, for as long as it's there. */
export interface Node {
  readonly container: Container;
  update(thing: Thing): void;
}

/** What every node needs to draw itself. */
export interface Kit {
  layout: Layout;
  pictures: Pictures;
}

export function nodeFor({ type }: Look, kit: Kit): Node {
  switch (type) {
    case 'card':
      return new CardNode(kit);
    case 'chips':
      return new PileNode(kit);
    case 'label':
      return new LabelNode(kit);
    case 'tray':
      return new TrayNode(kit);
    case 'deck':
    case 'packet':
      return new DeckNode(kit);
    case 'next-card':
      return new NextCardNode(kit);
    case 'cut-card':
      return new CutCardNode(kit);
    case 'light':
      return new LightNode(kit);
  }
}

/** The color to multiply a picture by, so that it's lit like the felt it's lying on. */
function lit({ layout }: Kit, { x, y, dim }: Thing): number {
  const [red, green, blue] = lampColor(brightness(layout, x, y) * (1 - dim));
  return (red << 16) | (green << 8) | blue;
}

/** Where a shadow falls: away from the lamp, and farther the higher its thing is off the table. */
function castShadow({ layout }: Kit, { x, y, size, lift }: Thing): { x: number; y: number } {
  const across = x - layout.width / 2;
  const down = y - layout.height * 0.36;
  const away = Math.max(1, Math.hypot(across, down));
  const long = size * (0.035 + lift * 0.26);
  return { x: (across / away) * long, y: (down / away) * long + size * 0.015 };
}

class CardNode implements Node {
  readonly container = new Container();
  readonly #shadow: Sprite;
  readonly #front: Sprite;
  readonly #tag = new Sprite({ anchor: 0.5, visible: false });
  readonly #kit: Kit;

  constructor(kit: Kit) {
    this.#kit = kit;
    this.#shadow = new Sprite({ texture: kit.pictures.cardShadow, anchor: 0.5 });
    this.#front = new Sprite({ texture: kit.pictures.back, anchor: 0.5 });
    this.container.addChild(this.#shadow, this.#front, this.#tag);
  }

  update(thing: Thing): void {
    const { look, size, lift, faceUp, angle, alpha } = thing;
    if (look.type !== 'card') return;
    const { pictures } = this.#kit;
    // Turning over, it's seen on its edge halfway, and then from the other side.
    const width = size * (1 + lift * 0.09) * Math.abs(Math.cos(Math.PI * faceUp));
    const height = size * (1 + lift * 0.09) * CARD_HEIGHT;
    const front = this.#front;
    front.texture = faceUp > 0.5 && look.card ? pictures.face(look.card) : pictures.back;
    front.setSize(width, height);
    front.angle = angle;
    front.alpha = alpha;
    front.tint = lit(this.#kit, thing);
    const shadow = this.#shadow;
    const { x, y } = castShadow(this.#kit, thing);
    shadow.position.set(x, y);
    shadow.setSize(width * CARD_SHADOW * (1 + lift * 0.1), height * CARD_SHADOW * (1 + lift * 0.1));
    shadow.angle = angle;
    shadow.alpha = alpha * (0.72 - lift * 0.36);
    this.#showTag(thing, look);
  }

  #showTag({ size, angle, alpha }: Thing, { card, tag }: Extract<Look, { type: 'card' }>): void {
    const sprite = this.#tag;
    sprite.visible = card !== null && tag !== null;
    if (!card || !tag) return;
    const { x, y, w, h } = TAGS[tag];
    const from = { x: x + w / 2 - 0.5, y: y + h / 2 - CARD_HEIGHT / 2 };
    const at = turn(from, angle);
    sprite.texture = this.#kit.pictures.tag(hiLoValue(card.rank), tag);
    sprite.setSize(w * size, h * size);
    sprite.position.set(at.x * size, at.y * size);
    sprite.angle = angle;
    sprite.alpha = alpha;
  }
}

/** Matchsticks don't stack. They lie the way they fell, and so do their boxes. */
function droppedAt(index: number): number {
  return [-24, 17, -3, 38, -41, 8, 27, -14][index % 8]!;
}

class PileNode implements Node {
  readonly container = new Container();
  readonly #shadow: Sprite;
  readonly #chips = new Container();
  readonly #kit: Kit;
  #amount = -1;

  constructor(kit: Kit) {
    this.#kit = kit;
    this.#shadow = new Sprite({ texture: kit.pictures.chipShadow, anchor: 0.5 });
    this.container.addChild(this.#shadow, this.#chips);
  }

  update(thing: Thing): void {
    const { look, size, lift, alpha } = thing;
    if (look.type !== 'chips') return;
    if (look.amount !== this.#amount) {
      this.#amount = look.amount;
      this.#chips.removeChildren().forEach((chip) => chip.destroy());
      for (const chip of chipsFor(look.amount)) {
        const texture = this.#kit.pictures.chip(chip);
        const anchor = { x: 0.5, y: 0.5 / (1 + CHIP_THICKNESS) };
        this.#chips.addChild(new Sprite({ texture, anchor }));
      }
    }
    const chips = this.#chips.children;
    const step = Math.min(
      size * CHIP_THICKNESS,
      (look.height - size * (1 + CHIP_THICKNESS)) / Math.max(1, chips.length - 1),
    );
    const tint = lit(this.#kit, thing);
    chips.forEach((chip, index) => {
      // Nobody stacks chips perfectly straight.
      const off = (((index * 7) % 5) - 2) * size * 0.008;
      chip.angle = this.#kit.pictures.look === 'kitchen' ? droppedAt(index) : 0;
      chip.setSize(size, size * (1 + CHIP_THICKNESS));
      chip.position.set(off, -index * step - size * (CHIP_THICKNESS / 2 + lift * 0.35));
      chip.tint = tint;
    });
    this.#chips.alpha = alpha;
    const shadow = this.#shadow;
    const { x, y } = castShadow(this.#kit, thing);
    const tall = 1 + Math.min(0.5, (chips.length * step) / size) * 0.5;
    shadow.setSize(size * CHIP_SHADOW * tall);
    shadow.position.set(x * (1 + tall), y * (1 + tall) + size * CHIP_THICKNESS * 0.5);
    shadow.alpha = alpha * (0.8 - lift * 0.4);
  }
}

class LabelNode implements Node {
  readonly container = new Container();
  readonly #sprite = new Sprite({ anchor: 0.5 });
  readonly #kit: Kit;
  #texture: Texture | null = null;
  #drawn = '';

  constructor(kit: Kit) {
    this.#kit = kit;
    this.container.addChild(this.#sprite);
    this.container.once('destroyed', () => this.#texture?.destroy(true));
  }

  update({ look, angle, alpha }: Thing): void {
    if (look.type !== 'label') return;
    const { text, tone, w, h } = look;
    const drawing = `${tone} ${text} ${w} ${h}`;
    if (drawing !== this.#drawn) {
      this.#drawn = drawing;
      const old = this.#texture;
      this.#texture = Texture.from(drawLabel(text, tone, look, this.#kit.pictures.sharpness), true);
      this.#sprite.texture = this.#texture;
      old?.destroy(true);
      this.#sprite.setSize(w + LABEL_MARGIN * 2, h + LABEL_MARGIN * 2);
    }
    this.#sprite.angle = angle;
    this.#sprite.alpha = alpha;
  }
}

class TrayNode implements Node {
  readonly container = new Container();
  readonly #edges: Sprite;
  readonly #top: Sprite;
  readonly #pile: Texture;
  readonly #kit: Kit;

  constructor(kit: Kit) {
    this.#kit = kit;
    const { layout, pictures } = kit;
    const { tray } = pictures;
    const size = {
      width: layout.tray.w + TRAY_MARGIN * 2,
      height: layout.tray.h + TRAY_MARGIN * 2,
    };
    const behind = new Sprite({ texture: tray.behind, x: -TRAY_MARGIN, y: -TRAY_MARGIN, ...size });
    const before = new Sprite({ texture: tray.before, x: -TRAY_MARGIN, y: -TRAY_MARGIN, ...size });
    // The bottom of a full pile's picture, as much of it as there are cards.
    this.#pile = new Texture({ source: tray.edges.source, dynamic: true });
    this.#edges = new Sprite({ texture: this.#pile, anchor: { x: 0.5, y: 1 } });
    this.#top = new Sprite({ texture: tray.top, anchor: { x: 0.5, y: 1 } });
    this.container.addChild(behind, this.#edges, this.#top, before);
  }

  update({ look, alpha }: Thing): void {
    if (look.type !== 'tray') return;
    const { layout, pictures } = this.#kit;
    const { x, bottom, card, height, full } = placePile(layout.tray, pictures.decks, look.cards);
    const [across, down] = [x - layout.tray.x, bottom - layout.tray.y];
    const some = look.cards > 0;
    this.container.alpha = alpha;
    this.#edges.visible = some;
    this.#top.visible = some;
    if (!some) return;
    const { width, height: whole } = pictures.tray.edges;
    const part = Math.max(0.5, (height / full) * whole);
    this.#pile.frame.copyFrom(new Rectangle(0, whole - part, width, part));
    this.#pile.orig.copyFrom(new Rectangle(0, 0, width, part));
    this.#pile.updateUvs();
    this.#pile.update();
    this.#edges.position.set(across, down);
    this.#edges.setSize(card, height);
    this.#top.position.set(across, down - height + 0.3);
    this.#top.setSize(card, card * TOP_CARD);
  }
}

/**
 * Cards lying on each other. They're seen from a little in front, like the chips, so more of them
 * stand higher.
 */
class DeckNode implements Node {
  readonly container = new Container();
  readonly #kit: Kit;
  #layers = 0;

  constructor(kit: Kit) {
    this.#kit = kit;
    this.container.addChild(new Sprite({ texture: kit.pictures.cardShadow, anchor: 0.5 }));
  }

  update(thing: Thing): void {
    const { look, size, angle, alpha } = thing;
    if (look.type !== 'deck' && look.type !== 'packet') return;
    const layers = 1 + Math.ceil(look.cards / CARDS_IN_A_LAYER);
    if (layers !== this.#layers) {
      this.#layers = layers;
      for (const card of this.container.children.slice(1)) card.destroy();
      for (let layer = 0; layer < layers; layer++) {
        this.container.addChild(new Sprite({ texture: this.#kit.pictures.back, anchor: 0.5 }));
      }
    }
    const tint = lit(this.#kit, thing);
    const shaded = lit(this.#kit, { ...thing, dim: 0.25 });
    const { x, y } = castShadow(this.#kit, thing);
    const tall = layers * LAYER;
    this.container.alpha = alpha;
    this.container.children.forEach((child, index) => {
      child.angle = angle;
      if (index === 0) {
        child.setSize(size * CARD_SHADOW, size * CARD_HEIGHT * CARD_SHADOW);
        child.position.set(x * (1 + tall * 9), y * (1 + tall * 9));
        child.alpha = 0.8;
        return;
      }
      child.setSize(size, size * CARD_HEIGHT);
      child.position.set(0, -(index - 1) * size * LAYER);
      // Every other one a little darker, so that the edges look like many cards and not one block.
      child.tint = index % 2 === 0 || index === layers ? tint : shaded;
    });
  }
}

const CARDS_IN_A_LAYER = 6;
/** How much each layer adds to the height, in card widths. */
const LAYER = 0.0135;

class NextCardNode implements Node {
  readonly container = new Container();

  constructor({ layout, pictures }: Kit) {
    // It's drawn turned already, together with the front of the box it's in.
    const { texture, x, y, width, height } = pictures.shoeFront;
    const sprite = new Sprite({ texture, x: x - layout.shoe.at.x, y: y - layout.shoe.at.y });
    sprite.setSize(width, height);
    this.container.addChild(sprite);
  }

  update({ alpha }: Thing): void {
    this.container.alpha = alpha;
  }
}

class CutCardNode implements Node {
  readonly container = new Container();
  readonly #shadow: Sprite;
  readonly #card: Sprite;
  readonly #kit: Kit;

  constructor(kit: Kit) {
    this.#kit = kit;
    this.#shadow = new Sprite({ texture: kit.pictures.cardShadow, anchor: 0.5 });
    this.#card = new Sprite({ texture: kit.pictures.cutCard, anchor: 0.5 });
    this.container.addChild(this.#shadow, this.#card);
  }

  update(thing: Thing): void {
    const { size, angle, alpha } = thing;
    this.#card.setSize(size, size * CARD_HEIGHT);
    this.#card.angle = angle;
    this.#card.tint = lit(this.#kit, thing);
    this.#shadow.setSize(size * CARD_SHADOW, size * CARD_HEIGHT * CARD_SHADOW);
    this.#shadow.angle = angle;
    const { x, y } = castShadow(this.#kit, thing);
    this.#shadow.position.set(x, y);
    this.#shadow.alpha = 0.7;
    this.container.alpha = alpha;
  }
}

class LightNode implements Node {
  readonly container = new Container();
  readonly #pool: Sprite;

  constructor({ pictures }: Kit) {
    // Light on green cloth is green. A warmer color here would look like mist over it.
    this.#pool = new Sprite({ texture: pictures.pool, anchor: 0.5, blendMode: 'add' });
    this.container.addChild(this.#pool);
  }

  update({ look, size, alpha }: Thing): void {
    if (look.type !== 'light') return;
    const spread = Math.min(size, look.h) * 1.1;
    this.#pool.setSize(size + spread, look.h + spread);
    this.#pool.alpha = alpha * 0.62;
  }
}
