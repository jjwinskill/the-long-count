import type { Cents } from '../../src/engine/money.ts';
import { share, type Measured } from './statistics.ts';
import type {
  Climb,
  ClimbsOptions,
  GradedOptions,
  Moves,
  MovesOptions,
  Options,
  Result,
  Rounds,
  RoundsOptions,
  TaskName,
  Tries,
  TriesOptions,
} from './tasks.ts';
import type { ReportCard } from '../../src/progress/report-card.ts';
import type { VisitOptions, Visits } from './visit.ts';
import type { WeighedPlays, WeighOptions } from './weigh.ts';

/** One question, answered by playing it out. */
export interface Study {
  name: string;
  /** Its own place among the seeds, so no two studies are dealt the same cards. Never change it. */
  seed: number;
  /** Markdown, ready for docs/research/simulation-results.md. */
  run: (bench: Bench) => Promise<string>;
}

/** A small run is for the pipeline. It shows that everything still works, not what's true. */
export type Size = 'full' | 'small';

/** Whoever does the work: a `Crew`, or something that stands in for one in a test. */
export interface Workers {
  run: <Name extends TaskName>(name: Name, options: Options<Name>[]) => Promise<Result<Name>[]>;
}

/** Every run is cut into this many pieces, on any computer, or the seeds would change. */
const CHUNKS = 200;
/** Leaves room for this many tries before one study reaches the seeds of the next. */
export const SEEDS_EACH = 1_000_000;

/** What a study works with: a crew, a size, and seeds of its own. */
export class Bench {
  readonly #crew: Workers;
  readonly #seed: number;
  readonly size: Size;

  constructor(crew: Workers, study: number, size: Size) {
    this.#crew = crew;
    this.#seed = study * SEEDS_EACH;
    this.size = size;
  }

  /** How many to play, in a full run and in a small one. */
  many(full: number, small: number): number {
    return this.size === 'full' ? full : small;
  }

  /** Rounds without end money. The same study always deals the same shoes, whoever plays them. */
  rounds(options: Omit<RoundsOptions, 'seed'>): Promise<Rounds[]> {
    const rounds = options.rounds / CHUNKS;
    return this.#crew.run(
      'playRounds',
      Array.from({ length: CHUNKS }, (_, chunk) => ({
        ...options,
        rounds,
        seed: this.#seed + chunk,
      })),
    );
  }

  /** The same, one small bet after another, for what each count is worth. */
  moves(options: Omit<MovesOptions, 'seed'>): Promise<Moves[]> {
    const rounds = options.rounds / CHUNKS;
    return this.#crew.run(
      'playMoves',
      Array.from({ length: CHUNKS }, (_, chunk) => ({
        ...options,
        rounds,
        seed: this.#seed + chunk,
      })),
    );
  }

  /** What each count-based play is worth at each count. */
  weigh(options: Omit<WeighOptions, 'seed'>): Promise<WeighedPlays[]> {
    const rounds = options.rounds / CHUNKS;
    return this.#crew.run(
      'weighPlays',
      Array.from({ length: CHUNKS }, (_, chunk) => ({
        ...options,
        rounds,
        seed: this.#seed + chunk,
      })),
    );
  }

  async tries(options: Omit<TriesOptions, 'seed'>): Promise<Tries> {
    const parts = await this.#crew.run('playTries', this.#cut(options));
    return {
      cash: parts.flatMap(({ cash }) => cash),
      rounds: parts.flatMap(({ rounds }) => rounds),
      passed: parts.flatMap(({ passed }) => passed),
    };
  }

  async graded(options: Omit<GradedOptions, 'seed'>): Promise<ReportCard[]> {
    return (await this.#crew.run('playGraded', this.#cut(options))).flat();
  }

  async chances(options: Omit<GradedOptions, 'seed'>): Promise<number[]> {
    return (await this.#crew.run('sayChances', this.#cut(options))).flat();
  }

  async climbs(options: Omit<ClimbsOptions, 'seed'>): Promise<Climb[]> {
    return (await this.#crew.run('playClimbs', this.#cut(options))).flat();
  }

  /** Visits with a pit boss, in pieces that are each added up. */
  visits({ visits, ...options }: Omit<VisitOptions, 'seed'>): Promise<Visits[]> {
    const pieces = this.#cut({ ...options, tries: visits });
    return this.#crew.run(
      'playVisits',
      pieces.map(({ tries, ...piece }) => ({ ...piece, visits: tries })),
    );
  }

  /** The same tries in pieces, each with the seeds it would have had in one go. */
  #cut<Options extends { tries: number }>(options: Options): (Options & { seed: number })[] {
    const pieces = Math.min(CHUNKS, options.tries);
    return Array.from({ length: pieces }, (_, piece) => {
      const from = Math.floor((piece * options.tries) / pieces);
      const to = Math.floor(((piece + 1) * options.tries) / pieces);
      return { ...options, tries: to - from, seed: this.#seed + from };
    });
  }
}

/** A Markdown table. */
export function table(headings: string[], rows: string[][]): string {
  return [headings, headings.map(() => '---'), ...rows]
    .map((cells) => `| ${cells.join(' | ')} |`)
    .join('\n');
}

/** Such as "0.061 ± 0.006". */
export function show({ value, margin }: Measured, digits: number, times = 1): string {
  return `${number(value * times, digits)} ± ${number(margin * times, digits)}`;
}

/** Such as "+0.061 ± 0.006", for a difference. */
export function showGain(measured: Measured, digits: number, times = 1): string {
  return (measured.value > 0 ? '+' : '') + show(measured, digits, times);
}

export function percent(measured: Measured, digits = 1): string {
  return `${show(measured, digits, 100)}%`;
}

/** How often something happened. "0.0 ± 0.0%" would claim too much, so that becomes "2 in 20,000". */
export function chance(times: number, tries: number, digits = 1): string {
  const rounded = number((100 * times) / tries, digits);
  if (rounded === number(0, digits) || rounded === number(100, digits)) {
    return `${number(times)} in ${number(tries)}`;
  }
  return percent(share(times, tries), digits);
}

export function money(cents: Cents): string {
  return `$${number(cents / 100, 0)}`;
}

export function number(value: number, digits = 0): string {
  const text = value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  // Never "-0.0".
  return /[1-9]/.test(text) ? text : text.replace('-', '');
}
