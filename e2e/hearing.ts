import type { Page } from '@playwright/test';

/** What the browser tests that listen to the game share. Nobody has to hear it: they look at what was asked to play. */

/** What the browser was asked to play. */
export interface Ears {
  /** `answered` is whether a right count was on the screen at that moment. */
  heard: { file: string; loop: boolean; stopped: boolean; answered: boolean }[];
  contexts: AudioContext[];
}

/**
 * Runs in the page before anything else, and writes down everything that's asked of the browser's
 * own audio. It knows a recording by the address it came from, so it needs nothing from the game.
 */
export function listen(): void {
  const ears: Ears = { heard: [], contexts: [] };
  Object.assign(window, { ears });
  const names = new WeakMap<object, string>();
  const pass = (from: object, to: object) => {
    const name = names.get(from);
    if (name) names.set(to, name);
  };
  /* eslint-disable @typescript-eslint/unbound-method -- They're called on what they belong to. */
  const { arrayBuffer } = Response.prototype;
  Response.prototype.arrayBuffer = async function () {
    const bytes = await arrayBuffer.call(this);
    names.set(bytes, /([^/]+)\.mp3$/.exec(this.url)?.[1] ?? this.url);
    return bytes;
  };
  const { slice } = ArrayBuffer.prototype;
  ArrayBuffer.prototype.slice = function (...part) {
    const copy = slice.apply(this, part);
    pass(this, copy);
    return copy;
  };
  const Real = window.AudioContext;
  const { decodeAudioData } = BaseAudioContext.prototype;
  BaseAudioContext.prototype.decodeAudioData = async function (bytes) {
    const name = names.get(bytes) ?? '';
    const buffer = await decodeAudioData.call(this, bytes);
    names.set(buffer, name);
    return buffer;
  };
  const { start } = AudioBufferSourceNode.prototype;
  const { stop } = AudioScheduledSourceNode.prototype;
  /* eslint-enable @typescript-eslint/unbound-method */
  AudioBufferSourceNode.prototype.start = function (...when) {
    const one = {
      file: names.get(this.buffer!)!,
      loop: this.loop,
      stopped: false,
      answered: document.querySelector('.check-right') !== null,
    };
    ears.heard.push(one);
    this.stop = (...at) => {
      one.stopped = true;
      stop.apply(this, at);
    };
    start.apply(this, when);
  };
  window.AudioContext = class extends Real {
    constructor(options?: AudioContextOptions) {
      super(options);
      ears.contexts.push(this);
    }
  };
}

export const ears = <T>(page: Page, look: (ears: Ears) => T): Promise<T> =>
  page.evaluate(`(${String(look)})(window.ears)`);
/** The files that were played so far, in order. */
export const heard = (page: Page) => ears(page, ({ heard }) => heard.map(({ file }) => file));
/** The same without the room and the music, and without which of its recordings each was. */
export const atTheTable = async (page: Page) =>
  (await heard(page))
    .filter((file) => !/^(room|music)/.test(file))
    .map((file) => file.replace(/-\d+$/, ''));
