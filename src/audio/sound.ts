import {
  PLACES,
  RECORDINGS,
  ROOMS,
  SOUNDS,
  TUNES,
  type Kind,
  type PlaceName,
  type Recording,
  type RoomName,
  type SoundName,
  type TuneName,
} from './recordings.ts';
import { keepVolumes, loudness, readVolumes, type Keeper, type Volumes } from './volumes.ts';

export interface SoundOptions {
  /** Only called once the player has tapped or pressed a key: browsers warn about it before that. */
  openContext: () => AudioContext;
  /** What's in one of the files, or a refusal when it can't be had. */
  fetchFile: (file: string) => Promise<ArrayBuffer>;
  /** Where the volumes are remembered. Null where storage is blocked. */
  keeper: Keeper | null;
  /** Never the source that the shoe comes from, or listening would change the cards. */
  random: () => number;
}

export interface How {
  /** A share of how loud it usually is. */
  volume?: number;
  /** From −1, on the left, to 1. */
  pan?: number;
}

/** Room loops have a little more at both ends than what goes around. In seconds. */
const LEAD = 0.1;
/** How long one place takes to give way to the next, in seconds. */
const CROSSING = 2.5;
/** The band waits for the player to settle in, and rests between tunes. In thousandths of one. */
export const BEFORE_A_TUNE = 3_000;
export const BETWEEN_TUNES = 50_000;
/** How long the settings let one kind of sound be heard after its volume changes. */
export const SAMPLE = 2_500;
/** The rooms wait this long for the small sounds. A file can also never come. */
export const PATIENCE = 6_000;
/** The same sound twice within this is a burst, and not two sounds. In seconds. */
const BURST = 0.06;
/** Chips while a volume is being moved don't come any quicker than this. */
const CHIPS_APART = 0.25;
/** Coming back from a pause takes a browser about 30 of these. What's due by then isn't late yet. */
export const SOON = 100;
/** As quick as something can stop without a click, in seconds. */
const AT_ONCE = 0.03;
/** Everything has faded by then, and the browser can stop working on it. */
const FADED = 250;

const KINDS: readonly Kind[] = ['table', 'room', 'music'];
const SMALL = RECORDINGS.filter((recording) => 'plays' in recording);

interface Voice {
  /** Fades out over so many seconds. */
  stop(seconds: number): void;
}

/** A room or a tune that's on, or on its way. */
interface On<Name> {
  name: Name;
  voice: Voice | null;
}

interface Band extends On<TuneName> {
  /** How many tunes it has played, for a place with more than one. */
  turn: number;
  /** It was time for the next one while everything was on hold. */
  due: boolean;
}

/**
 * Everything that can be heard. It knows nothing about cards: whoever has them says which sound to
 * play, and which place this is.
 *
 * Nothing here ever fails out loud. A sound that isn't there, or can't be played right now, is
 * left out. It's never played late.
 */
export class Sound {
  readonly #options: SoundOptions;
  readonly #listeners = new Set<() => void>();
  readonly #holds = new Set<string>();
  readonly #bytes = new Map<string, Promise<ArrayBuffer | null>>();
  readonly #buffers = new Map<string, AudioBuffer>();
  /** Which recording each sound used last, so that it's another one next time, and when. */
  readonly #last = new Map<SoundName, { file: string; at: number }>();
  /** What's nearly over: a card, a chip, or a room that's being left. None of it outlives a pause. */
  readonly #passing = new Set<Voice>();
  #volumes: Volumes;
  #context: AudioContext | null = null;
  /** This browser has no audio to give. */
  #hasNone = false;
  #main: GainNode | null = null;
  #gains: Record<Kind, GainNode> | null = null;
  /** The player has tapped or pressed something. */
  #woken = false;
  /** The first screen is up, so there's time for the recordings. */
  #asked = false;
  #small: Promise<unknown> | null = null;
  #sampling: Kind | null = null;
  #sampled: ReturnType<typeof setTimeout> | undefined;
  #nextChip: ReturnType<typeof setTimeout> | undefined;
  #sleeping: ReturnType<typeof setTimeout> | undefined;
  #place: PlaceName | null = null;
  #room: On<RoomName> | null = null;
  #tune: Band | null = null;
  #resting: ReturnType<typeof setTimeout> | undefined;

  constructor(options: SoundOptions) {
    this.#options = options;
    this.#volumes = readVolumes(options.keeper);
  }

  /** What the player has set. A new object with every change. */
  get volumes(): Volumes {
    return this.#volumes;
  }

  /** Returns a function that stops listening. */
  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  /** Changes some of the volumes, or mutes everything, at once and for next time. */
  set(change: Partial<Volumes>): void {
    const next = { ...this.#volumes, ...change };
    keepVolumes(this.#options.keeper, next);
    this.#take(next);
  }

  /** Somebody else has changed what's remembered, such as the same game in another tab. */
  readAgain(): void {
    this.#take(readVolumes(this.#options.keeper));
  }

  #take(volumes: Volumes): void {
    const unmuted = this.#volumes.muted && !volumes.muted;
    this.#volumes = volumes;
    this.#settle();
    // Nothing was fetched for the places that went by in the meantime.
    if (unmuted) void this.#arrive();
    for (const listener of [...this.#listeners]) listener();
  }

  /**
   * The player has tapped or pressed something, which is when a browser first allows sound. It has
   * to be called while that's being handled, and every time, because a phone call stops the sound
   * until the next one.
   */
  wake(): void {
    this.#woken = true;
    this.#settle();
  }

  /** The first screen is up. From now on the recordings may be fetched, the small ones first. */
  load(): void {
    this.#asked = true;
    this.#settle();
  }

  /** Quiets everything for as long as somebody has a reason to, such as a paused table. */
  hold(reason: string, on: boolean): void {
    if (on === this.#holds.has(reason)) return;
    if (on) this.#holds.add(reason);
    else this.#holds.delete(reason);
    this.#settle();
  }

  /** Plays one of a sound's recordings. Returns a function that cuts it short. */
  play(name: SoundName, { volume = 1, pan = 0 }: How = {}): () => void {
    const ready = SMALL.filter(({ plays, file }) => plays === name && this.#buffers.has(file));
    if (!this.#isHeard || this.#volumes.table === 0 || ready.length === 0) return nothing;
    if (this.#context?.state !== 'running') return this.#playSoon(name, { volume, pan });
    const at = this.#context.currentTime;
    const last = this.#last.get(name);
    if (last && at - last.at < BURST) return nothing;
    const others = ready.filter(({ file }) => file !== last?.file);
    const { file } = pick(others.length > 0 ? others : ready, this.#options.random);
    this.#last.set(name, { file, at });
    const { random } = this.#options;
    const voice = this.#start(this.#buffers.get(file)!, 'table', {
      // A touch faster or slower, and louder or softer, so that no two are quite the same.
      rate: 0.96 + random() * 0.08,
      volume: SOUNDS[name].volume * volume * (0.85 + random() * 0.15),
      pan,
    });
    this.#passing.add(voice);
    return () => voice.stop(0.04);
  }

  /** Everything has just come back, and the browser needs a moment. If it needs longer, it's too late. */
  #playSoon(name: SoundName, how: How): () => void {
    const due = Date.now();
    let cut = false;
    let stop = (): void => void (cut = true);
    const play = () => {
      if (cut || this.#context?.state !== 'running' || Date.now() - due > SOON) return;
      stop = this.play(name, how);
    };
    void this.#context?.resume().then(play, nothing);
    return () => stop();
  }

  /** Crosses over to another place's room and music. Null, or a black screen, is silence. */
  goTo(place: PlaceName | null): void {
    this.#place = place;
    void this.#arrive();
  }

  /**
   * Lets one kind be heard for a moment while everything is on hold, for setting its volume. Null
   * ends that at once.
   */
  sample(kind: Kind | null): void {
    clearTimeout(this.#sampled);
    clearTimeout(this.#nextChip);
    if (kind) this.#sampled = setTimeout(() => this.sample(null), SAMPLE);
    this.#sampling = kind;
    this.#settle();
    if (kind) void this.#giveASample(kind);
  }

  /** There may be nothing of this kind on right now, so it gets something. */
  async #giveASample(kind: Kind): Promise<void> {
    if (!this.#isHeard || !this.#context) return;
    await Promise.all([this.#small, this.#context.resume().catch(nothing)]);
    if (this.#sampling !== kind) return;
    if (kind === 'music' && this.#tune && !this.#tune.voice) void this.#playTune(this.#tune);
    if (kind !== 'table') return;
    // The last one has to come, however quick the player is: it's how loud they left it.
    const last = this.#last.get('chip lands')?.at ?? -CHIPS_APART;
    const wait = last + CHIPS_APART - this.#context.currentTime;
    const chip = () => void this.play('chip lands');
    clearTimeout(this.#nextChip);
    if (wait > 0) this.#nextChip = setTimeout(chip, wait * 1000);
    else chip();
  }

  /**
   * Plays one recording by itself, for judging it: as loud as it is, or as it is in the game.
   * `beforeTheJoin` starts a room so many seconds before it goes around again. Returns a function
   * that stops it, or null if it couldn't be had.
   */
  async listenTo(
    recording: Recording,
    { inTheGame = false, beforeTheJoin }: { inTheGame?: boolean; beforeTheJoin?: number } = {},
    ended: () => void = nothing,
  ): Promise<(() => void) | null> {
    this.#open();
    if (!this.#context) return null;
    void this.#context.resume().catch(nothing);
    const buffer = await this.#buffer(recording.file);
    if (!buffer) return null;
    const kind = kindOf(recording);
    const voice = this.#start(
      buffer,
      kind,
      {
        volume: inTheGame ? volumeOf(recording) : 1 / loudness(this.#volumes[kind]),
        loop: 'loop' in recording ? recording.loop : undefined,
        from: 'loop' in recording && beforeTheJoin ? recording.loop - beforeTheJoin : 0,
      },
      ended,
    );
    return () => voice.stop(0.1);
  }

  get #isHeard(): boolean {
    if (this.#volumes.muted || this.#holds.has(HIDDEN)) return false;
    return this.#holds.size === 0 || this.#sampling !== null;
  }

  /** Brings everything in line with what has been set, asked for and put on hold. */
  #settle(): void {
    const heard = this.#isHeard;
    // Somebody who has muted the game doesn't have to download any of it.
    if (this.#asked && !this.#volumes.muted) {
      for (const { file } of SMALL) void this.#fetch(file);
      if (this.#woken && !this.#holds.has(HIDDEN)) this.#open();
    }
    const context = this.#context;
    if (!context) return;
    clearTimeout(this.#sleeping);
    const now = context.currentTime;
    const { muted } = this.#volumes;
    ramp(this.#main!.gain, heard ? 1 : 0, now, muted ? 0.01 : 0.08);
    const held = this.#holds.size > 0;
    for (const kind of KINDS) {
      const quiet = held && kind !== this.#sampling;
      ramp(this.#gains![kind].gain, quiet ? 0 : loudness(this.#volumes[kind]), now, 0.05);
    }
    if (heard) {
      void context.resume().catch(nothing);
      if (this.#tune?.due) this.#tuneAfter(BEFORE_A_TUNE);
    } else {
      for (const voice of [...this.#passing]) voice.stop(AT_ONCE);
      this.#passing.clear();
      // Stopped and not only silent, so that a tune carries on from the same note.
      this.#sleeping = setTimeout(() => void context.suspend().catch(nothing), FADED);
    }
  }

  #open(): void {
    if (this.#context) {
      this.#loadSmall();
      return;
    }
    if (this.#hasNone) return;
    let context: AudioContext;
    try {
      context = this.#options.openContext();
    } catch {
      // A browser without any audio, or a computer with none to offer. Asking again won't help.
      this.#hasNone = true;
      return;
    }
    this.#context = context;
    this.#main = context.createGain();
    this.#main.connect(context.destination);
    const gain = () => {
      const node = context.createGain();
      node.connect(this.#main!);
      return node;
    };
    this.#gains = { table: gain(), room: gain(), music: gain() };
    for (const kind of KINDS) this.#gains[kind].gain.value = loudness(this.#volumes[kind]);
    this.#loadSmall();
  }

  #loadSmall(): void {
    if (!this.#asked || this.#small) return;
    const all = Promise.all(SMALL.map(({ file }) => this.#buffer(file)));
    this.#small = Promise.race([all, new Promise((late) => setTimeout(late, PATIENCE))]);
    void this.#small.then(() => this.#arrive());
  }

  /** The room and the music for where we are now. They wait for the small sounds. */
  async #arrive(): Promise<void> {
    if (!this.#small) return;
    await this.#small;
    const { room, tune } = this.#place ? PLACES[this.#place] : SILENCE;
    // Somebody who has muted it doesn't download the places they go through.
    const { muted } = this.#volumes;
    if (tune !== (this.#tune?.name ?? null)) {
      clearTimeout(this.#resting);
      this.#tune?.voice?.stop(CROSSING);
      this.#tune = tune && !muted ? { name: tune, voice: null, turn: 0, due: false } : null;
      if (this.#tune) this.#tuneAfter(BEFORE_A_TUNE);
    }
    if (room !== (this.#room?.name ?? null)) {
      this.#room?.voice?.stop(CROSSING);
      const next: On<RoomName> | null = room && !muted ? { name: room, voice: null } : null;
      this.#room = next;
      const recording = RECORDINGS.find((one) => 'room' in one && one.room === next?.name);
      const buffer = recording && (await this.#buffer(recording.file));
      // By now it may be somewhere else again.
      if (next && buffer && this.#room === next && 'loop' in recording) {
        const { volume } = ROOMS[next.name];
        next.voice = this.#start(buffer, 'room', { volume, loop: recording.loop, fade: CROSSING });
      }
    }
  }

  #tuneAfter(wait: number): void {
    const next = this.#tune!;
    next.due = false;
    clearTimeout(this.#resting);
    this.#resting = setTimeout(() => {
      // While everything is on hold the band waits as well.
      if (this.#isHeard && this.#context!.state === 'running') void this.#playTune(next);
      else next.due = true;
    }, wait);
  }

  async #playTune(on: Band): Promise<void> {
    clearTimeout(this.#resting);
    const all = RECORDINGS.filter((one) => 'tune' in one && one.tune === on.name);
    const recording = all[on.turn % all.length];
    if (!recording) return;
    on.turn += 1;
    const buffer = await this.#buffer(recording.file);
    if (!buffer || this.#tune !== on || on.voice) return;
    on.voice = this.#start(buffer, 'music', { volume: TUNES[on.name].volume }, () => {
      on.voice = null;
      if (this.#tune === on) this.#tuneAfter(BETWEEN_TUNES);
    });
  }

  #start(
    buffer: AudioBuffer,
    kind: Kind,
    sound: {
      volume: number;
      rate?: number;
      pan?: number;
      loop?: number | undefined;
      from?: number;
      /** How long it takes to come up, in seconds. */
      fade?: number;
    },
    ended?: () => void,
  ): Voice {
    const { volume, rate = 1, pan = 0, loop, from = 0, fade = 0 } = sound;
    const context = this.#context!;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const gain = context.createGain();
    const at = context.currentTime;
    gain.gain.setValueAtTime(fade > 0 ? 0 : volume, at);
    // It can be cut short halfway up, and then it goes down from there.
    if (fade > 0) gain.gain.setTargetAtTime(volume, at, fade / 3);
    source.connect(gain);
    if (pan === 0) gain.connect(this.#gains![kind]);
    else {
      const panner = context.createStereoPanner();
      panner.pan.value = pan;
      gain.connect(panner).connect(this.#gains![kind]);
    }
    if (loop !== undefined) {
      source.loop = true;
      source.loopStart = LEAD;
      source.loopEnd = Math.min(LEAD + loop, buffer.duration);
    }
    let over = false;
    source.onended = () => {
      over = true;
      this.#passing.delete(voice);
      ended?.();
    };
    source.start(at, loop === undefined ? 0 : LEAD + from);
    const voice: Voice = {
      stop: (seconds) => {
        if (over) return;
        const now = context.currentTime;
        // Nobody can hear it go while everything is quiet, and it mustn't come back to do so.
        const heard = this.#isHeard && context.state === 'running';
        const left = heard ? seconds : AT_ONCE;
        ramp(gain.gain, 0, now, left / 4);
        source.stop(now + left);
        if (heard) this.#passing.add(voice);
      },
    };
    return voice;
  }

  async #buffer(file: string): Promise<AudioBuffer | null> {
    const ready = this.#buffers.get(file);
    if (ready) return ready;
    const bytes = await this.#fetch(file);
    if (!bytes) return null;
    try {
      // A copy, because the browser takes what it's given for good.
      const buffer = await this.#context!.decodeAudioData(bytes.slice(0));
      this.#buffers.set(file, buffer);
      return buffer;
    } catch {
      return null;
    }
  }

  #fetch(file: string): Promise<ArrayBuffer | null> {
    let bytes = this.#bytes.get(file);
    if (!bytes) {
      bytes = this.#options.fetchFile(file).catch(() => null);
      this.#bytes.set(file, bytes);
    }
    return bytes;
  }
}

/** The reason for a hold that nothing gets around: somebody is looking at something else. */
export const HIDDEN = 'hidden';

const SILENCE = { room: null, tune: null };

function nothing(): void {}

function pick<T>(all: readonly T[], random: () => number): T {
  return all[Math.floor(random() * all.length)]!;
}

/**
 * Heads for a value from wherever it is now, so that nothing ever clicks. What was set at this very
 * moment has to stay: a browser that forgets it goes back to full volume first.
 */
function ramp(value: AudioParam, to: number, now: number, seconds: number): void {
  value.cancelScheduledValues(now + 0.001);
  value.setTargetAtTime(to, now, seconds);
}

export function kindOf(recording: Recording): Kind {
  return 'plays' in recording ? 'table' : 'room' in recording ? 'room' : 'music';
}

function volumeOf(recording: Recording): number {
  if ('plays' in recording) return SOUNDS[recording.plays].volume;
  return 'room' in recording ? ROOMS[recording.room].volume : TUNES[recording.tune].volume;
}
