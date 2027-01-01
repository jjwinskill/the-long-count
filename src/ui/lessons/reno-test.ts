import { RUNNING_COUNT_BETS } from '../../counting/bets.ts';
import { gradeBet } from '../../counting/grade.ts';
import { hiLoValue } from '../../counting/hi-lo.ts';
import { bestPlay } from '../../counting/strategy.ts';
import { act } from '../../engine/act.ts';
import type { Play } from '../../engine/events.ts';
import type { Cents } from '../../engine/money.ts';
import { shuffle, type RandomSource } from '../../engine/shuffle.ts';
import { cardsToShuffle, openTable, type Table } from '../../engine/table.ts';
import { stripFor } from '../../progress/count-check.ts';
import { PLAYER, PLAYS, type Stage } from '../game/sitting.ts';
import { whyNotText } from '../game/wording.ts';
import { listed } from '../levels/listed.ts';
import { signed } from '../../table/words.ts';
import { cardsOf, LessonTable, OTHER } from './lesson-table.ts';
import type { LessonLevel } from './lesson.ts';
import type { Deal } from './script.ts';
import {
  HANDS,
  isPassed,
  PASS_MARK,
  rightIn,
  scoresOf,
  SUBJECTS,
  type Answer,
} from './skip-test.ts';
import {
  BOTH,
  ONLY_CARDS,
  type Keys,
  type Score,
  type Teaching,
  type TeachingView,
} from './teaching.ts';

/**
 * The test for beginning in Reno, for somebody who has played Hot Springs and has no saved game any
 * more. It asks for everything that Hot Springs does: the same twelve hands by the chart as the test
 * before level 1, and then a few decks to count down and to bet on, with no help at all. The decks
 * are shuffled anew each time, so nobody gets through by remembering the last ones.
 */

/** As many hands as there are before the dealer shuffles, with one more player at the table. */
export const DECKS = 3;
export const HANDS_EACH = 3;
const TO_COUNT = DECKS * HANDS_EACH;
/** Level 5 takes 90% of the counts and 85% of the bets. One wrong of nine is just under and just over. */
export const MOST_WRONG = 1;

/** What a deck has to be good for, so that nobody passes by a habit. */
const LEAST_GOOD = 3;
const MOST_GOOD = 4;

/** A deck that's been dealt in advance: every hand of it, and the count after each. */
interface Dealt {
  hands: Deal[];
  counts: number[];
}

/**
 * Decks to count, as they come out of a shuffle. The ones that would let somebody through who doesn't
 * count are left out: the count is good before some hands and bad before others, it's hardly ever
 * zero, and before some shuffle it's high, so that whoever goes on counting is wrong.
 */
export function decksToCount(level: LessonLevel, random: RandomSource): Dealt[] {
  for (;;) {
    const decks = Array.from({ length: DECKS }, () => dealOut(level, random));
    // What the player has to bet by: nothing at first, and then what the hands before came to.
    const before = decks.flatMap(({ counts }) => [0, ...counts.slice(0, -1)]);
    const good = before.filter((count) => count > 0).length;
    const isBad = before.some((count) => count < 0);
    const zeros = decks.flatMap(({ counts }) => counts).filter((count) => count === 0).length;
    const isHighAtTheEnd = decks.slice(0, -1).some(({ counts }) => counts.at(-1)! > 1);
    if (good >= LEAST_GOOD && good <= MOST_GOOD && isBad && zeros < 2 && isHighAtTheEnd)
      return decks;
  }
}

/** One deck, played by the chart up to its last hand. Those with an ace for the dealer are left out. */
function dealOut(level: LessonLevel, random: RandomSource): Dealt {
  for (;;) {
    const { rules, smallestBet } = level;
    const table = openTable(rules, smallestBet);
    act(table, { type: 'shuffle', shoe: shuffle(cardsToShuffle(table), random) });
    for (const seat of [OTHER, PLAYER]) act(table, { type: 'sit', seat, cash: 100 * smallestBet });
    const hands: Deal[] = [];
    while (hands.length < HANDS_EACH && table.waitingFor !== 'shuffle') {
      const hand = playOut(table, smallestBet);
      if (!hand) break;
      hands.push(hand);
    }
    if (hands.length === HANDS_EACH) return { hands, counts: countsAfter(hands) };
  }
}

/** The next hand, with everybody playing by the chart. Null if the dealer would offer insurance. */
function playOut(table: Table, bet: Cents): Deal | null {
  const from = table.next;
  for (const seat of [OTHER, PLAYER]) act(table, { type: 'bet', seat, bet });
  act(table, { type: 'deal' });
  if (table.waitingFor === 'insurance') return null;
  const plays: Play[] = [];
  while (table.step !== 'bets') {
    if (table.waitingFor === 'shuffle') return null;
    const { seat } = table.turn!;
    const play = bestPlay(table, null);
    if (seat === PLAYER) plays.push(play);
    act(table, { type: play, seat });
  }
  const [first, second, shows, third, fourth, faceDown, ...next] = table.shoe
    .slice(from, table.next)
    .map(({ rank }) => rank);
  return {
    sameDeck: true,
    other: `${first} ${third}`,
    hand: `${second} ${fourth}`,
    dealer: `${shows} ${faceDown}`,
    ...(next.length > 0 && { next: next.join(' ') }),
    plays,
  };
}

/** The running count after each of them. By then the dealer has turned everything over. */
function countsAfter(hands: readonly Deal[]): number[] {
  let count = 0;
  return hands.map((hand) => {
    count += cardsOf(hand).reduce((sum, rank) => sum + hiLoValue(rank), 0);
    return count;
  });
}

/**
 * What Earl says over each of the twelve. The same as before level 1, but for the ones that say how
 * many are left: here there's more to come.
 */
const OTHERWISE: Readonly<Record<number, string>> = {
  6: 'Mm-hm. Go on.',
  9: 'Two more of these.',
  10: 'Don’t slow down now.',
  11: 'Last one by the chart.',
};
export const SAYS: readonly string[] = HANDS.map(({ say }, at) => OTHERWISE[at] ?? say);

/** Nobody's taught anything here, so it says what to look at again. */
function onTheHands(answers: readonly Answer[]): string {
  const right = rightIn(answers);
  const count = `${right} out of ${HANDS.length}.`;
  if (right === 0) return `${count} You sure it was my table?`;
  const missed = scoresOf(answers).filter(({ right, of }) => right < of);
  const what = listed(missed.map(({ subject }) => SUBJECTS[subject].called));
  return `${count} Brush up on ${what}, and come back.`;
}

export interface RenoTestOptions {
  /** The level whose table it's at, with its bets: the last one in Hot Springs. */
  level: LessonLevel;
  random: RandomSource;
  /** They've passed, at the moment of the last answer. Whatever happens now, nobody takes that away. */
  onPassed: () => void;
  /** And they've read so, and want to go on. */
  onPass: () => void;
  onFail: () => void;
}

/** The most that can be bet on a hand, in smallest bets. */
const MOST = 100;
/** Enough to lose that nine times, doubled and split. What's bet is judged, and not what comes of it. */
const PLENTY = 100 * MOST;

export class RenoTest implements Teaching {
  readonly #options: RenoTestOptions;
  readonly #stage: Stage;
  readonly #table: LessonTable;
  readonly #listeners = new Set<() => void>();
  readonly #decks: readonly Dealt[];
  readonly #answers: Answer[] = [];
  /** Which counts and which bets were right, in the order they were asked for. */
  readonly #counts: boolean[] = [];
  readonly #bets: boolean[] = [];
  #asks: 'play' | 'nothing' | 'bet' | 'count' | 'over' = 'play';
  #words = SAYS[0]!;
  #ready = false;
  #view: TeachingView;

  constructor(stage: Stage, options: RenoTestOptions) {
    this.#options = options;
    this.#stage = stage;
    this.#table = new LessonTable(options.level, stage, PLENTY);
    this.#decks = decksToCount(options.level, options.random);
    this.#view = this.#look();
    stage.listen({ caughtUp: () => this.#landed() });
    this.#table.deal(HANDS[0]!);
  }

  get view(): TeachingView {
    return this.#view;
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  play(play: Play): void {
    if (this.#asks !== 'play' || this.#isInsurance || this.#table.whyNot(play)) return;
    this.#answer(play);
  }

  insure(take: boolean): void {
    if (this.#asks === 'play' && this.#isInsurance) this.#answer(take ? 'insure' : 'no insurance');
  }

  addChip(chip: Cents): void {
    if (!this.#ready || this.#asks !== 'bet') return;
    this.#changeBet(Math.max(this.#options.level.smallestBet, this.#table.bets + chip));
  }

  clearBet(): void {
    if (this.#ready && this.#asks === 'bet') this.#changeBet(0);
  }

  bet(): void {
    const { bets, table, running } = this.#table;
    if (!this.#ready || this.#asks !== 'bet' || bets === 0) return;
    const now = { running, marks: 'whole' } as const;
    this.#bets.push(gradeBet(table, PLAYER, bets, now, RUNNING_COUNT_BETS).right);
    this.#asks = 'count';
    this.#words = COUNT;
    this.#ready = false;
    // The cards are gone before the question is asked, or they could be added up then.
    this.#table.dealAndClear(this.#hand!);
    this.#publish();
  }

  count(answer: number): void {
    if (!this.#ready || this.#asks !== 'count') return;
    const { running } = this.#table;
    const isRight = answer === running;
    this.#counts.push(isRight);
    if (this.#counts.length === TO_COUNT) {
      this.#end();
      return;
    }
    const isNew = this.#counts.length % HANDS_EACH === 0;
    // The right number when it's wrong, as at a table. Or one slip would cost every answer after it.
    this.#askForBet(isRight ? AFTER_RIGHT(isNew) : AFTER_WRONG(running, isNew));
  }

  next(): void {
    if (this.#asks === 'nothing') this.#askForBet(FIRST_BET);
    else if (this.#asks === 'over') {
      if (this.#hasPassed) this.#options.onPass();
      else this.#options.onFail();
    }
  }

  /** Nobody is asked for these here. */
  pick(): void {}
  call(): void {}

  /** Nobody watches here. */
  pull(): void {}

  hurry(): void {
    this.#stage.skip();
  }

  /** Whether every part of it was good enough. Before it's over there's no telling. */
  get #hasPassed(): boolean {
    const isEnough = (all: readonly boolean[]) =>
      all.length === TO_COUNT && all.filter((right) => !right).length <= MOST_WRONG;
    return isPassed(this.#answers) && isEnough(this.#counts) && isEnough(this.#bets);
  }

  get #isInsurance(): boolean {
    return HANDS[this.#answers.length]?.right === 'no insurance';
  }

  /** The one to bet on and to count, once the twelve are done. */
  get #hand(): Deal | undefined {
    const at = this.#counts.length;
    return this.#decks[Math.floor(at / HANDS_EACH)]?.hands[at % HANDS_EACH];
  }

  #answer(answer: Answer): void {
    if (!this.#ready) return;
    this.#answers.push(answer);
    const next = HANDS[this.#answers.length];
    if (next) {
      this.#words = SAYS[this.#answers.length]!;
      this.#ready = false;
      this.#table.deal(next);
      this.#publish();
    } else if (isPassed(this.#answers)) {
      this.#asks = 'nothing';
      this.#words = NOW_COUNT;
      this.#publish();
    } else this.#end();
  }

  #askForBet(words: string): void {
    const at = this.#counts.length;
    const { hands } = this.#decks[Math.floor(at / HANDS_EACH)]!;
    this.#asks = 'bet';
    this.#words = words;
    // Whatever moves now is on its way until it has landed.
    if (at === 0) this.#table.open(hands);
    else if (at % HANDS_EACH === 0) this.#table.shuffle(hands);
    this.#ready = at === 0 || !(at % HANDS_EACH === 0 || this.#table.clear());
    this.#publish();
  }

  #end(): void {
    this.#asks = 'over';
    this.#words = this.#verdict;
    this.#publish();
    if (this.#hasPassed) this.#options.onPassed();
  }

  /** What Earl makes of it, in two sentences. */
  get #verdict(): string {
    if (this.#hasPassed) return PASSED;
    if (!isPassed(this.#answers)) return onTheHands(this.#answers);
    const short = [['count', this.#counts] as const, ['bets', this.#bets] as const].filter(
      ([, all]) => all.filter((right) => !right).length > MOST_WRONG,
    );
    if (short.length > 1)
      return 'Your count slipped, and your bets with it. Reno won’t wait for either.';
    const [name, all] = short[0]!;
    const right = all.filter(Boolean).length;
    const was = name === 'count' ? 'count was' : 'bets were';
    return `Your ${was} right ${right} times out of ${TO_COUNT}. Reno takes ${TO_COUNT - MOST_WRONG}.`;
  }

  /** How each part went. Whoever didn't get past the hands sees which of those were wrong. */
  get #scores(): Score[] {
    if (!isPassed(this.#answers)) return scoresOf(this.#answers);
    const part = (name: string, all: readonly boolean[]): Score => {
      const right = all.filter(Boolean).length;
      return { name, right, of: all.length, enough: all.length - right <= MOST_WRONG };
    };
    const right = rightIn(this.#answers);
    return [
      { name: 'Hands', right, of: HANDS.length, enough: right >= PASS_MARK },
      part('Counts', this.#counts),
      part('Bets', this.#bets),
    ];
  }

  get #most(): Cents {
    return MOST * this.#options.level.smallestBet;
  }

  #changeBet(bet: Cents): void {
    this.#table.bet(Math.min(bet, this.#most));
    this.#publish();
  }

  #landed(): void {
    if (this.#ready) return;
    this.#ready = true;
    this.#publish();
  }

  get #keys(): Keys {
    switch (this.#asks) {
      case 'nothing':
        return { type: 'next', name: 'Go on' };
      case 'over':
        return { type: 'next', name: this.#hasPassed ? 'On to Reno' : 'Go on' };
      case 'bet':
        return { type: 'bet', bet: this.#table.bets, most: this.#most };
      case 'count':
        return {
          type: 'count',
          question: 'running count',
          strip: stripFor('running count', this.#options.level.rules.decks),
        };
      case 'play': {
        if (this.#isInsurance) return { type: 'insurance', whyNot: BOTH };
        const all = PLAYS.map((play) => {
          const refusal = this.#table.whyNot(play);
          return [play, refusal && whyNotText(refusal)];
        });
        return { type: 'play', whyNot: Object.fromEntries(all) as Record<Play, string | null> };
      }
    }
  }

  #publish(): void {
    this.#view = this.#look();
    for (const listener of [...this.#listeners]) listener();
  }

  #look(): TeachingView {
    const isTold = this.#asks === 'nothing' || this.#asks === 'over';
    return {
      who: 'earl',
      title: 'Reno or not',
      part: null,
      at: this.#answers.length + this.#counts.length,
      of: HANDS.length + TO_COUNT,
      words: this.#words,
      sign: null,
      keys: this.#keys,
      ready: this.#ready || isTold,
      cardValues: false,
      // It's what they're asked for.
      running: null,
      ...ONLY_CARDS,
      score: this.#asks === 'over' ? this.#scores : null,
    };
  }
}

const NOW_COUNT = 'Good. Now I’ll play your hands, and you bet and keep the count.';
const FIRST_BET = 'New deck, and the bets are Hot Springs bets. What’s yours?';
const COUNT = 'What’s the count now?';
const AFTER_RIGHT = (isNew: boolean) =>
  isNew ? 'That’s it, and now I’ve shuffled. Your bet?' : 'That’s it. Your bet?';
const AFTER_WRONG = (was: number, isNew: boolean) =>
  isNew
    ? `It was ${signed(was)}, but now I’ve shuffled. Your bet?`
    : `It’s ${signed(was)}, so go on from there. Your bet?`;
const PASSED = 'That’s my table you learned at, all right. Pack a bag.';
