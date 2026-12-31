import { newCount, type Count } from '../counting/count.ts';
import { hiLoValue } from '../counting/hi-lo.ts';
import { decksOf, type Card } from '../engine/card.ts';
import { shuffle, type RandomSource } from '../engine/shuffle.ts';
import { answerCheck, type Checks, type Verdict } from './count-check.ts';

/**
 * A deck against the clock: somebody turns over one deck at their own speed and keeps the count.
 *
 * A whole deck comes to zero, so with one card left there are only three counts it can be, and a
 * guess is right too often. So the count is asked for twice: once somewhere in the middle, where
 * nobody knows when, and once before the last card. The clock stands still for both.
 */

/** Every card but the last. That one stays face down, because the count says what it has to be. */
export const TO_TURN = 51;

/** Between these two, counted in cards that have been turned, is where the deck stops once. */
const STOPS_FROM = 24;
const STOPS_TO = 44;
/** The count there is anything from minus this to plus this, each as likely as any other. */
const WIDEST = 6;

/** A deck in the order it's turned over, and after how many cards it stops. */
export interface DeckToCount {
  cards: readonly Card[];
  stopsAfter: number;
}

/**
 * Shuffles until the deck fits what was picked beforehand: where it stops, the count there, and what
 * the last card counts. Those three have nothing to do with each other. So knowing one of them, or
 * always giving the likeliest answer, is right about 1 time in 13 at the stop and 1 in 3 at the end.
 */
export function deckToCount(random: RandomSource): DeckToCount {
  const upTo = (most: number) => Math.floor(random() * (most + 1));
  const stopsAfter = STOPS_FROM + upTo(STOPS_TO - STOPS_FROM);
  const there = upTo(2 * WIDEST) - WIDEST;
  const last = upTo(2) - 1;
  for (;;) {
    const cards = shuffle(decksOf(1), random);
    if (countOf(cards.slice(TO_TURN)) !== last) continue;
    if (countOf(cards.slice(0, stopsAfter)) === there) return { cards, stopsAfter };
  }
}

const countOf = (cards: readonly Card[]) =>
  cards.reduce((sum, { rank }) => sum + hiLoValue(rank), 0);

/** One go at a deck. Plain data, and only the functions below change it. */
export interface DeckRun {
  deck: DeckToCount;
  /** The right count of every card that's been turned. */
  count: Count;
  /** How long the clock has run up to the last time it stopped, in thousandths of a second. */
  spent: number;
  /** When it was started again, or null while it stands still. */
  since: number | null;
  asks: 'at the stop' | 'at the end' | null;
  checks: Checks;
  /** What came of the two answers, as far as they've been given. */
  verdicts: Verdict[];
}

export function newRun(deck: DeckToCount): DeckRun {
  return {
    deck,
    count: { ...newCount(), cardsLeft: deck.cards.length },
    spent: 0,
    since: null,
    asks: null,
    checks: { handsToGo: 1, settled: 0, askedAt: 0 },
    verdicts: [],
  };
}

/** The card that's face up on top, or null before the first one. */
export function topCard({ count }: DeckRun): Card | null {
  return count.seen.at(-1) ?? null;
}

/**
 * Turns over one more card, unless the count is being asked for. `now` is any clock that only goes
 * forward, in thousandths of a second. The first card starts it, and so does the first one after the
 * stop. Says whether there was a card to turn.
 */
export function turnOver(run: DeckRun, now: number): boolean {
  const { deck, count } = run;
  if (run.asks !== null || count.seen.length >= TO_TURN) return false;
  run.since ??= now;
  const card = deck.cards[count.seen.length]!;
  count.seen.push(card);
  count.running += hiLoValue(card.rank);
  count.cardsLeft -= 1;
  const turned = count.seen.length;
  if (turned === deck.stopsAfter) run.asks = 'at the stop';
  else if (turned === TO_TURN) run.asks = 'at the end';
  if (run.asks !== null) {
    run.spent += now - run.since;
    run.since = null;
  }
  return true;
}

/** The count, as the player has it. Whatever it is, the deck goes on from the right one. */
export function giveCount(run: DeckRun, answer: number): void {
  if (run.asks === null) return;
  const { count, checks } = run;
  const { cardsLeft: left } = count;
  const verdict = answerCheck(checks, 'running count', answer, {
    count,
    cards: { inShoe: left, notInTray: left },
    shuffleDue: false,
    judging: { marks: 'whole', within: 0 },
  });
  run.verdicts.push(verdict);
  run.asks = null;
}

/** How a deck went, once both answers are given. */
export interface DeckResult {
  /** In tenths of a second. That's how it's shown, so that's how two of them are compared. */
  tenths: number;
  /** Whether both counts were right. Only then can it be a best time. */
  right: boolean;
  /** The one that was never turned. */
  last: Card;
}

export function resultOf({ deck, spent, verdicts }: DeckRun): DeckResult | null {
  if (verdicts.length < 2) return null;
  return {
    tenths: Math.round(spent / 100),
    right: verdicts.every(({ grade }) => grade.right),
    last: deck.cards[TO_TURN]!,
  };
}
