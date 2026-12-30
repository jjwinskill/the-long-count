import { countPlayNow } from '../../src/counting/strategy.ts';
import { cardsLeft, trueCount } from '../../src/counting/true-count.ts';
import { points, type Card } from '../../src/engine/card.ts';
import { isSoft, total } from '../../src/engine/hand.ts';
import { seededRandom, type RandomSource } from '../../src/engine/shuffle.ts';
import { whoseTurn } from '../../src/engine/why-not.ts';
import { ENDLESS, SimulatedGame, type Setting, type Watch } from './game.ts';
import { FLAT, PERFECT } from './player.ts';

/**
 * What a count-based play is really worth at each count, at any table. Whenever one of those hands
 * comes up, the cards that nobody has seen are shuffled again and again, and the hand is played out
 * both ways with each order. It has rules of its own for that, and nothing of the game's, so it can
 * say whether the game's numbers are right.
 */
export interface WeighOptions {
  setting: Setting;
  rounds: number;
  seed: number;
  /** How often the unseen cards are shuffled for each hand. */
  orders: number;
}

/** One play at one true count: how often it came up, and what the count's play won over the chart's. */
export interface Weighed {
  hands: number;
  gained: number;
}

/** By the play, such as `16 against 10` or `insurance`, and then by the true count. */
export type WeighedPlays = Record<string, Record<number, Weighed>>;

/** Counts further out than this are put together with it. */
export const FURTHEST = 8;

export const INSURANCE = 'insurance';

export function weighPlays({ setting, rounds, seed, orders }: WeighOptions): WeighedPlays {
  const skill = { ...PERFECT, plays: 'chart', bets: FLAT } as const;
  const game = new SimulatedGame(setting, skill, ENDLESS, seed);
  const random = seededRandom(-1 - seed);
  const plays: WeighedPlays = {};
  const add = (play: string, count: number, gained: number) => {
    const near = Math.max(-FURTHEST, Math.min(FURTHEST, count));
    const at = ((plays[play] ??= {})[near] ??= { hands: 0, gained: 0 });
    at.hands += 1;
    at.gained += gained;
  };
  const countNow = () => trueCount(game.running, cardsLeft(game.table).inShoe);
  const watch: Watch = {
    insurance: () => {
      const cards = unseen(game);
      const tens = cards.filter((card) => points(card) === 10).length;
      // It costs one and wins two. The dealer's card is as likely to be any of these.
      add(INSURANCE, countNow(), (3 * tens) / cards.length - 1);
    },
    play: () => {
      const play = countPlayNow(game.table);
      if (!play) return;
      const { hand } = whoseTurn(game.table);
      const dealer = game.table.dealer.cards[0]!;
      const cards = unseen(game);
      let gained = 0;
      for (let order = 0; order < orders; order++) {
        gained += standOverHit(hand.cards, dealer, cards, setting.rules.dealerHitsSoft17, random);
      }
      add(`${play.total} against ${play.against}`, countNow(), gained / orders);
    },
  };
  for (let round = 0; round < rounds; round++) game.playRound(watch);
  return plays;
}

/** What's still in the shoe, and the dealer's face-down card, which could be any of them. */
function unseen({ table }: SimulatedGame): Card[] {
  const cards = table.shoe.slice(table.next);
  if (table.dealer.faceDown) cards.push(table.dealer.faceDown);
  return cards;
}

/** With one order of the unseen cards: what standing wins, less what hitting wins. */
function standOverHit(
  hand: readonly Card[],
  dealer: Card,
  cards: Card[],
  hitsSoft17: boolean,
  random: RandomSource,
): number {
  const next = (at: number): Card => {
    const pick = at + Math.floor(random() * (cards.length - at));
    [cards[at], cards[pick]] = [cards[pick]!, cards[at]!];
    return cards[at];
  };
  // The dealer has looked, so there's no blackjack under there.
  let faceDown = next(0);
  while (points(dealer) + points(faceDown) === 21) faceDown = next(0);
  const drawn: Card[] = [];
  /** The cards after that, always in the same order, whoever takes them. */
  const card = (at: number): Card => (drawn[at] ??= next(at + 1));
  const settle = (mine: readonly Card[], taken: number): number => {
    const sum = total(mine);
    if (sum > 21) return -1;
    const theirs = [dealer, faceDown];
    for (let at = taken; ; at++) {
      const has = total(theirs);
      if (has > 17 || (has === 17 && !(hitsSoft17 && isSoft(theirs)))) {
        return has > 21 || sum > has ? 1 : sum === has ? 0 : -1;
      }
      theirs.push(card(at));
    }
  };
  const more = [...hand];
  let taken = 0;
  do more.push(card(taken++));
  while (hitsAgain(more, points(dealer)));
  return settle(hand, 0) - settle(more, taken);
}

/** By basic strategy, for a hand that has just been hit. Every chart agrees on these. */
function hitsAgain(cards: readonly Card[], dealer: number): boolean {
  const sum = total(cards);
  if (sum > 21) return false;
  if (isSoft(cards)) return sum < 18 || (sum === 18 && dealer >= 9);
  if (dealer >= 7) return sum < 17;
  return sum < 12 || (sum === 12 && dealer <= 3);
}
