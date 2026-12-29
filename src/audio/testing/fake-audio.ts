import { Sound } from '../sound.ts';
import type { Keeper } from '../volumes.ts';

/** One recording that was asked to play. */
export interface Played {
  file: string;
  /** On the context's own clock, in seconds. */
  at: number;
  rate: number;
  loop: { start: number; end: number } | null;
  /** When it was told to stop, or null. */
  stopped: number | null;
  /** How loud it's heading to be. */
  volume: () => number;
  /** The loudest its own volume has been. */
  loudest: () => number;
  /** Which side it's on, from −1 for all the way left to 1 for all the way right. */
  side: () => number;
  end: () => void;
}

/** A volume, or anything else that can be moved over time. Where it's heading is what counts here. */
class FakeParam {
  value = 1;
  /** The loudest it has been on the way. */
  loudest = 0;
  #set: { at: number; value: number }[] = [];
  /** Like a browser, it's back at 1 when everything that was set has been taken away. */
  cancelScheduledValues(from: number): void {
    const before = this.#set.length;
    this.#set = this.#set.filter(({ at }) => at < from);
    if (before > 0 && this.#set.length === 0) this.#head(1);
  }
  setValueAtTime(value: number, at: number): void {
    this.#set.push({ at, value });
    this.#head(value);
  }
  setTargetAtTime(value: number, at: number): void {
    this.setValueAtTime(value, at);
  }
  #head(value: number): void {
    this.value = value;
    this.loudest = Math.max(this.loudest, value);
  }
}

/** The parts of the browser's audio that the game uses, with a clock that a test moves by hand. */
export class FakeAudio {
  readonly played: Played[] = [];
  /** The files that were fetched, in order. */
  readonly fetched: string[] = [];
  /** What has been kept in the browser's storage. */
  readonly kept = new Map<string, string>();
  /** Files that can't be had, or that aren't sound. */
  readonly missing = new Set<string>();
  readonly broken = new Set<string>();
  /** Files that take their time, until `arrive` says that one is here. */
  readonly slow = new Set<string>();
  readonly #coming = new Map<string, () => void>();
  opened = 0;
  /** The browser has no audio at all. */
  none = false;
  state: 'suspended' | 'running' = 'suspended';
  /** It takes a moment to come back, until `start` says that it's there. */
  slowToStart = false;
  readonly #starting: (() => void)[] = [];
  now = 0;
  readonly #gains: { gain: FakeParam; to: unknown }[] = [];
  readonly #names = new WeakMap<object, string>();

  /** The game's sound on top of this. Chance has a fixed seed, so it's always the same. */
  sound(keeper: Keeper | null = this.keeper): Sound {
    let seed = 1964;
    return new Sound({
      openContext: () => {
        this.opened += 1;
        if (this.none) throw new DOMException('No audio device', 'NotSupportedError');
        return this.#context() as unknown as AudioContext;
      },
      fetchFile: (file) => {
        this.fetched.push(file);
        if (this.missing.has(file)) return Promise.reject(new TypeError('Failed to fetch'));
        const bytes = new ArrayBuffer(8);
        this.#names.set(bytes, file);
        // The copy that's handed to the browser is still the same file.
        bytes.slice = () => bytes;
        if (!this.slow.has(file)) return Promise.resolve(bytes);
        return new Promise((resolve) => this.#coming.set(file, () => resolve(bytes)));
      },
      keeper,
      random: () => {
        seed = (seed * 16_807) % 2_147_483_647;
        return seed / 2_147_483_647;
      },
    });
  }

  readonly keeper: Keeper = {
    getItem: (key) => this.kept.get(key) ?? null,
    setItem: (key, value) => void this.kept.set(key, value),
  };

  /** A slow file is here now. */
  arrive(file: string): void {
    this.#coming.get(file)!();
  }

  /** The browser is ready to play again. */
  start(): void {
    this.state = 'running';
    for (const there of this.#starting.splice(0)) there();
  }

  /** The files that were played so far, in order. */
  get files(): string[] {
    return this.played.map(({ file }) => file);
  }

  /** What's going around or playing now, and hasn't been told to stop. */
  get on(): string[] {
    return this.played.filter(({ stopped }) => stopped === null).map(({ file }) => file);
  }

  #context() {
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- The object below has its own.
    const audio = this;
    const connect = (node: { to: unknown }) => (to: object) => {
      node.to = to;
      return to;
    };
    return {
      destination: { destination: true },
      get state() {
        return audio.state;
      },
      get currentTime() {
        return audio.now;
      },
      resume: () => {
        if (audio.slowToStart) return new Promise<void>((there) => audio.#starting.push(there));
        audio.state = 'running';
        return Promise.resolve();
      },
      suspend: () => {
        audio.state = 'suspended';
        return Promise.resolve();
      },
      createGain: () => {
        const node = { gain: new FakeParam(), to: null as unknown, connect: (to: object) => to };
        node.connect = connect(node);
        audio.#gains.push(node);
        return node;
      },
      createStereoPanner: () => {
        const node = { pan: new FakeParam(), to: null as unknown, connect: (to: object) => to };
        node.connect = connect(node);
        return node;
      },
      decodeAudioData: (bytes: ArrayBuffer) => {
        const file = audio.#names.get(bytes)!;
        if (audio.broken.has(file)) return Promise.reject(new Error('Unable to decode audio data'));
        const buffer = { duration: 100 };
        audio.#names.set(buffer, file);
        return Promise.resolve(buffer);
      },
      createBufferSource: () => audio.#source(),
    };
  }

  #source() {
    const source = {
      buffer: {},
      playbackRate: new FakeParam(),
      loop: false,
      loopStart: 0,
      loopEnd: 0,
      onended: null as (() => void) | null,
      to: null as unknown,
      connect: (to: object) => {
        source.to = to;
        return to;
      },
      start: (at: number) => {
        const { loop, loopStart, loopEnd } = source;
        played.file = this.#names.get(source.buffer)!;
        played.at = at;
        played.rate = source.playbackRate.value;
        played.loop = loop ? { start: loopStart, end: loopEnd } : null;
        this.played.push(played);
      },
      stop: (at: number) => {
        played.stopped = at;
      },
    };
    const played: Played = {
      file: '',
      at: 0,
      rate: 1,
      loop: null,
      stopped: null,
      // Every volume it goes through on its way out.
      volume: () => {
        let volume = 1;
        type Node = { gain?: FakeParam; to?: unknown };
        for (let node = source.to as Node | null; node; node = node.to as Node | null) {
          volume *= node.gain?.value ?? 1;
        }
        return volume;
      },
      loudest: () => (source.to as { gain: FakeParam }).gain.loudest,
      side: () => {
        type Node = { pan?: FakeParam; to?: unknown };
        for (let node = source.to as Node | null; node; node = node.to as Node | null) {
          if (node.pan) return node.pan.value;
        }
        return 0;
      },
      end: () => source.onended?.(),
    };
    return source;
  }
}

/** Lets everything that's waiting for a file go on. */
export async function settled(): Promise<void> {
  for (let turn = 0; turn < 60; turn++) await Promise.resolve();
}
