import { Container, Sprite, Texture, type Renderer } from 'pixi.js';
import type { TableEvent } from '../engine/events.ts';
import type { TableView } from '../engine/look.ts';
import type { Rules } from '../engine/rules.ts';
import type { Money } from '../progress/levels.ts';
import { between, type Change } from './between.ts';
import { loadFonts } from './draw/fonts.ts';
import { drawRoom } from './draw/room.ts';
import { fit, layoutFor, type Layout } from './layout.ts';
import { nodeFor, type Node } from './nodes.ts';
import type { Pace } from './pace.ts';
import { drawPictures, type Pictures } from './pictures.ts';
import { Playback, type Listener } from './playback.ts';
import { openRenderer } from './renderers/open.ts';
import { sceneOf, type Scene, type Thing } from './scene.ts';
import { nothingShown, show, shownFrom, type Shown } from './shown.ts';
import { lookFor, type Home, type TableLook } from './table-look.ts';

export interface TableScreenOptions {
  rules: Rules;
  pace: Pace;
  /** Null follows the computer's own setting, and changes when that does. */
  reduceMotion?: boolean | null;
  /** What's played for. Matchsticks are for a kitchen table. Dollars if left out. */
  money?: Money | undefined;
  /** Somebody's own table, whatever is played for. */
  home?: Home | null;
}

/** Where the layout is on the page: multiply by `scale`, then add `x` and `y`. */
export interface Placement {
  layout: Layout;
  scale: number;
  x: number;
  y: number;
}

/** More dots than this can't be seen, and cost a phone battery. */
const SHARPEST = 3;

/** After a pause this long, such as a hidden tab, the dealer carries on instead of rushing. */
const LONGEST_STEP = 250;

/**
 * The table on the page. Give it the engine's events and it plays them back at its own pace. It
 * decides nothing: everything it shows comes from those events.
 */
export class TableScreen {
  readonly #host: HTMLElement;
  readonly #renderer: Renderer;
  readonly #rules: Rules;
  readonly #money: Money | undefined;
  readonly #look: TableLook;
  readonly #playback: Playback;
  readonly #stage = new Container();
  readonly #room = new Sprite();
  readonly #things = new Container({ sortableChildren: true });
  readonly #nodes = new Map<string, Node>();
  readonly #laidOut = new Set<() => void>();
  readonly #placed = new Set<(placement: Placement) => void>();
  readonly #cleanups: (() => void)[] = [];
  readonly #system = matchMedia('(prefers-reduced-motion: reduce)');
  #shown: Shown = nothingShown();
  #scene: Scene = new Map();
  #change: Change | null = null;
  /** What was on the screen before the event that's moving now. */
  #shownBefore: Shown = this.#shown;
  #pictures: Pictures | null = null;
  #placement: Placement = { layout: layoutFor(1, 1), scale: 1, x: 0, y: 0 };
  #reduceMotion: boolean | null;
  #cardValues = false;
  #paused = false;
  /** The window everything was last drawn for. */
  #size = '';
  #frame = 0;
  #last = 0;
  #stale = true;

  /** Adds a table to an element, filling it. Throws `NotFetched` when that's for want of a connection. */
  static async open(host: HTMLElement, options: TableScreenOptions): Promise<TableScreen> {
    const [renderer] = await Promise.all([
      openRenderer({
        backgroundColor: '#0b0706',
        resolution: sharpness(),
        autoDensity: true,
        antialias: false,
        powerPreference: 'high-performance',
        // Only pictures are drawn here. The rest of PixiJS would add its own touch and keyboard
        // handling to the page, which the controls on top of the table do better.
        skipExtensionImports: true,
      }),
      loadFonts(),
    ]);
    return new TableScreen(host, renderer, options);
  }

  private constructor(host: HTMLElement, renderer: Renderer, options: TableScreenOptions) {
    this.#host = host;
    this.#renderer = renderer;
    this.#rules = options.rules;
    this.#money = options.money;
    this.#look = lookFor(options.money, options.home);
    this.#reduceMotion = options.reduceMotion ?? null;
    this.#playback = new Playback(options.pace);
    this.#playback.listen({
      started: (event) => this.#start(event),
      shown: () => this.#finish(),
    });
    this.#stage.addChild(this.#room, this.#things);
    const { canvas } = renderer;
    canvas.style.display = 'block';
    // What's drawn is also written out beside it, for people who can't see it.
    canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);

    let waiting = 0;
    const resized = new ResizeObserver(() => {
      clearTimeout(waiting);
      // Drawing everything again takes a moment, so wait until the window stops changing.
      waiting = window.setTimeout(() => this.#fit(), this.#pictures ? 80 : 0);
    });
    resized.observe(host);
    const settingChanged = () => this.#wake();
    this.#system.addEventListener('change', settingChanged);
    this.#cleanups.push(
      () => clearTimeout(waiting),
      () => resized.disconnect(),
      () => this.#system.removeEventListener('change', settingChanged),
    );
    this.#fit();
  }

  /** Adds what just happened to what's still to be shown. */
  play(events: readonly TableEvent[]): void {
    this.#playback.add(events);
    this.#wake();
  }

  /** Shows a table as it is now, with nothing moving, as after loading a saved game. */
  showNow(view: TableView): void {
    this.#playback.skip();
    this.#shown = shownFrom(view);
    this.#scene = this.#sceneOf(this.#shown);
    this.#wake();
    for (const listener of this.#laidOut) listener();
  }

  /** Hears when something is on the table that never moved there. */
  onShowNow(listener: () => void): void {
    this.#laidOut.add(listener);
  }

  /**
   * Hears about each event as it starts to move and as it lands on the screen, and when everything
   * has been shown. Returns a function that stops listening.
   */
  listen(listener: Listener): () => void {
    return this.#playback.listen(listener);
  }

  /** What's on the screen now, which is behind the table while things are moving. */
  get shown(): Readonly<Shown> {
    return this.#shown;
  }

  get isCaughtUp(): boolean {
    return this.#playback.isCaughtUp;
  }

  get isWaitingForTap(): boolean {
    return this.#playback.isWaitingForTap;
  }

  get pace(): Pace {
    return this.#playback.pace;
  }

  /** Takes over at once, even while something is moving. */
  setPace(pace: Pace): void {
    this.#playback.pace = pace;
    this.#wake();
  }

  /** At the slowest pace, deals the next card. At any pace, a card in the air lands at once. */
  tap(): void {
    if (this.#paused) return;
    this.#playback.tap();
    this.#wake();
  }

  /** Shows everything that has happened, at once. */
  skip(): void {
    this.#playback.skip();
    this.#wake();
  }

  /** Whether things fade instead of moving, whoever decided that. */
  get reduceMotion(): boolean {
    return this.#reduceMotion ?? this.#system.matches;
  }

  /** Null goes back to the computer's own setting. */
  setReduceMotion(reduce: boolean | null): void {
    this.#reduceMotion = reduce;
    this.#wake();
  }

  /** Writes on every card what it counts. */
  setCardValues(show: boolean): void {
    if (show === this.#cardValues) return;
    this.#cardValues = show;
    this.#redo();
  }

  /** Holds everything where it is, for when the player can't see the table. */
  setPaused(paused: boolean): void {
    this.#paused = paused;
    this.#wake();
  }

  get placement(): Placement {
    return this.#placement;
  }

  /** Hears where the layout is, now and whenever that changes. For placing the controls. */
  onPlaced(listener: (placement: Placement) => void): () => void {
    this.#placed.add(listener);
    listener(this.#placement);
    return () => this.#placed.delete(listener);
  }

  /** Takes the table off the page. */
  destroy(): void {
    cancelAnimationFrame(this.#frame);
    this.#frame = -1;
    for (const cleanup of this.#cleanups) cleanup();
    this.#clear();
    this.#room.texture.destroy(true);
    this.#pictures?.destroy();
    this.#stage.destroy({ children: true });
    this.#renderer.destroy({ removeView: true });
  }

  #start(event: TableEvent): void {
    const before = this.#scene;
    this.#shownBefore = structuredClone(this.#shown);
    show(this.#shown, event);
    this.#scene = this.#sceneOf(this.#shown);
    this.#change = { before, after: this.#scene, event };
  }

  #finish(): void {
    this.#change = null;
    this.#stale = true;
  }

  #sceneOf(shown: Shown): Scene {
    const { layout } = this.#placement;
    return sceneOf(shown, layout, this.#rules.decks, this.#cardValues, this.#money);
  }

  /** Lays everything out again. Whatever is moving carries on from the same moment. */
  #redo(): void {
    this.#scene = this.#sceneOf(this.#shown);
    if (this.#change) {
      const before = this.#sceneOf(this.#shownBefore);
      this.#change = { ...this.#change, before, after: this.#scene };
    }
    this.#wake();
  }

  /** Draws everything again for the size the window has now. */
  #fit(): void {
    const width = this.#host.clientWidth;
    const height = this.#host.clientHeight;
    if (width === 0 || height === 0) return;
    const size = `${width} ${height} ${sharpness()}`;
    if (size === this.#size) return;
    this.#size = size;
    const window = { width, height, sharpness: sharpness() };
    const layout = layoutFor(width, height);
    this.#placement = { layout, ...fit(layout, window) };
    const { scale, x, y } = this.#placement;

    this.#renderer.resolution = window.sharpness;
    this.#renderer.resize(width, height);
    this.#clear();
    this.#pictures?.destroy();
    this.#pictures = drawPictures(
      layout,
      this.#rules.decks,
      this.#look,
      this.#money === 'matchsticks',
      scale * window.sharpness,
    );
    if (this.#room.texture !== Texture.EMPTY) this.#room.texture.destroy(true);
    this.#room.texture = Texture.from(
      drawRoom(layout, this.#rules, this.#look, window, this.#placement),
      true,
    );
    this.#room.setSize(width, height);
    this.#things.position.set(x, y);
    this.#things.scale.set(scale);

    this.#redo();
    for (const listener of this.#placed) listener(this.#placement);
  }

  #clear(): void {
    for (const { container } of this.#nodes.values()) container.destroy({ children: true });
    this.#nodes.clear();
  }

  /** Keeps drawing for as long as something can change, and no longer. */
  #wake(): void {
    this.#stale = true;
    if (this.#frame !== 0) return;
    this.#last = 0;
    this.#frame = requestAnimationFrame((now) => this.#tick(now));
  }

  #tick(now: number): void {
    const passed = this.#last === 0 ? 0 : Math.min(LONGEST_STEP, now - this.#last);
    this.#last = now;
    // Asked for first, so that a listener that throws can't stop the table.
    this.#frame = requestAnimationFrame((next) => this.#tick(next));
    if (!this.#paused) this.#playback.advance(passed);
    this.#draw();
    if (this.#paused || this.#playback.isIdle || this.#playback.isWaitingForTap) {
      cancelAnimationFrame(this.#frame);
      this.#frame = 0;
    }
  }

  #draw(): void {
    const { moving } = this.#playback;
    if (!moving && !this.#stale) return;
    this.#stale = false;
    const { layout } = this.#placement;
    const stage = { layout, decks: this.#rules.decks, reduceMotion: this.reduceMotion };
    const things =
      moving && this.#change
        ? between(this.#change, moving.part, stage)
        : [...this.#scene.values()];
    this.#place(things);
    this.#renderer.render(this.#stage);
  }

  #place(things: readonly Thing[]): void {
    const pictures = this.#pictures;
    if (!pictures) return;
    const gone = new Set(this.#nodes.keys());
    for (const thing of things) {
      gone.delete(thing.key);
      let node = this.#nodes.get(thing.key);
      if (!node) {
        node = nodeFor(thing.look, { layout: this.#placement.layout, pictures });
        this.#nodes.set(thing.key, node);
        this.#things.addChild(node.container);
      }
      const { container } = node;
      container.position.set(thing.x, thing.y);
      if (container.zIndex !== thing.z) container.zIndex = thing.z;
      node.update(thing);
    }
    for (const key of gone) {
      this.#nodes.get(key)!.container.destroy({ children: true });
      this.#nodes.delete(key);
    }
  }
}

function sharpness(): number {
  return Math.min(SHARPEST, window.devicePixelRatio || 1);
}
