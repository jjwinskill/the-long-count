import { meaning, publishedChart, standsOnSoft18 } from '../../../counting/testing/published.ts';
import type { Card, Rank } from '../../../engine/card.ts';
import type { Play, TableEvent } from '../../../engine/events.ts';
import type { Rules } from '../../../engine/rules.ts';
import type { Aid } from '../../../progress/aids.ts';
import type { Question } from '../../../progress/count-check.ts';

/**
 * Somebody who watches a table in Free Play and works everything out again: every dollar, every
 * count, and what was right. It only knows the cards that were shown, the rules of the table, the
 * published charts, and the numbers written down here. It uses nothing of the game's own for any of
 * it, so a mistake there can't hide here. Money is in cents.
 */

const PLAYER = 2;
const worth = (rank: Rank) => (rank === 'A' ? 11 : 'JQK'.includes(rank) ? 10 : Number(rank));
const countOf = (rank: Rank) => ('23456'.includes(rank) ? 1 : '789'.includes(rank) ? 0 : -1);

function add(ranks: readonly Rank[]): { sum: number; soft: boolean } {
  const low = ranks.reduce((sum, rank) => sum + (rank === 'A' ? 1 : worth(rank)), 0);
  const soft = ranks.includes('A') && low + 10 <= 21;
  return { sum: soft ? low + 10 : low, soft };
}

/**
 * Stand on this from this true count on. With one deck, and with two, waiting until the other is
 * right too. The last is for a dealer who stands on all 17s.
 */
const BY_THE_COUNT = [
  { sum: 16, against: 10, from: 0, withOne: 1, withTwo: 0, whoStands: 0 },
  { sum: 15, against: 10, from: 4, withOne: 4, withTwo: 4, whoStands: 4 },
  { sum: 12, against: 3, from: 2, withOne: 3, withTwo: 2, whoStands: 2 },
  { sum: 12, against: 2, from: 3, withOne: 5, withTwo: 4, whoStands: 5 },
];
/** The one chart that the game teaches. */
const TAUGHT = { decks: 4, dealerHitsSoft17: true } as const;
const INSURANCE = { from: 3, withOneDeck: 2 };

interface OwnHand {
  ranks: Rank[];
  bet: number;
  split: boolean;
  doubled: boolean;
}

export class Referee {
  readonly rules: Rules;
  readonly smallestBet: number;
  cash: number;
  running = 0;
  /** Cards in the shoe and in the discard tray. */
  shoe: number;
  tray = 1;
  hands: OwnHand[] = [];
  dealer: Rank[] = [];
  #insurance = 0;
  #splits = 0;
  /** Cards on the table since this round began, for when the shoe runs out in the middle of it. */
  #out = 0;
  #hand = 0;
  /** What didn't fit, in words. */
  readonly problems: string[] = [];
  /** Everything they've sat down with here, and taken since. */
  brought: number;
  /** A shuffle comes before the next hand. */
  shuffleDue = false;

  constructor(rules: Rules, smallestBet: number, cash: number) {
    this.rules = rules;
    this.smallestBet = smallestBet;
    this.cash = cash;
    this.brought = cash;
    // One card is burned.
    this.shoe = 52 * rules.decks - 1;
  }

  /** Something was shown at the table. */
  hear(event: TableEvent): void {
    if ('card' in event) this.#see(event.card);
    switch (event.type) {
      case 'shuffled': {
        // In the middle of a round only what's been cleared away is shuffled, and the rest stays out.
        this.shoe = event.cards;
        this.tray = 0;
        if (event.faceUp.length !== this.#out) this.#say('lost cards in a shuffle');
        this.running = event.faceUp.reduce((sum, { rank }) => sum + countOf(rank), 0);
        this.shuffleDue = false;
        break;
      }
      case 'burned':
        this.shoe -= 1;
        this.tray += 1;
        break;
      case 'cut-card-out':
      case 'shuffle-called':
        this.shuffleDue = true;
        break;
      case 'bet-placed': {
        if (event.seat !== PLAYER) break;
        this.cash += (this.hands[0]?.bet ?? 0) - event.bet;
        this.hands = event.bet > 0 ? [newHand(event.bet)] : [];
        this.#compare('the bet', event.cash);
        break;
      }
      case 'round-started':
        this.isPlaying = true;
        this.dealer = [];
        this.#insurance = 0;
        this.#splits = 0;
        this.#out = 0;
        break;
      case 'card-dealt':
        this.shoe -= 1;
        if (event.seat === PLAYER) this.hands[event.hand]!.ranks.push(event.card.rank);
        break;
      case 'dealer-dealt':
        this.shoe -= 1;
        this.dealer.push(event.card.rank);
        break;
      case 'dealer-dealt-face-down':
        this.shoe -= 1;
        break;
      case 'dealer-turned-over':
        this.dealer.push(event.card.rank);
        break;
      case 'turn-started':
        this.#hand = event.hand;
        break;
      case 'insurance-answered':
        if (event.seat !== PLAYER) break;
        this.#insurance = event.insurance;
        if (![0, this.hands[0]!.bet / 2].includes(event.insurance)) this.#say('wrong insurance');
        this.cash -= event.insurance;
        this.#compare('insurance', event.cash);
        break;
      case 'insurance-settled': {
        if (event.seat !== PLAYER) break;
        const pays = this.dealer.length === 2 && add(this.dealer).sum === 21;
        this.#expect('insurance', event.net, pays ? 2 * this.#insurance : -this.#insurance);
        if (pays) this.cash += 3 * this.#insurance;
        this.#compare('settling insurance', event.cash);
        break;
      }
      case 'played':
        if (event.seat === PLAYER) this.#played(event.hand, event.play, event.cash);
        break;
      case 'settled':
        if (event.seat === PLAYER) this.#settled(event.hand, event.net, event.cash);
        break;
      case 'round-over':
        this.tray += this.#out;
        this.isPlaying = false;
        this.hands = [];
        this.#out = 0;
        this.#expect('the tray', event.discards, this.tray);
        break;
      case 'cash-changed':
        if (event.seat !== PLAYER) break;
        this.cash += event.change;
        if (event.change > 0) this.brought += event.change;
        this.#compare('a tip or new chips', event.cash);
        break;
      default:
    }
  }

  #see({ rank }: Card): void {
    this.running += countOf(rank);
    this.#out += 1;
  }

  #played(at: number, play: Play, cash: number): void {
    const hand = this.hands[at]!;
    if (play === 'double') {
      this.cash -= hand.bet;
      hand.bet *= 2;
      hand.doubled = true;
    } else if (play === 'split') {
      this.cash -= hand.bet;
      const [one, other] = hand.ranks as [Rank, Rank];
      if (worth(one) !== worth(other)) this.#say('split two different cards');
      const next = { ...newHand(hand.bet), ranks: [other], split: true };
      this.hands.splice(at, 1, { ...newHand(hand.bet), ranks: [one], split: true }, next);
      this.#splits += 1;
      if (this.#splits > 3) this.#say('more than four hands');
    }
    this.#compare(play, cash);
  }

  #settled(at: number, net: number, cash: number): void {
    const { ranks, bet, split } = this.hands[at]!;
    const mine = add(ranks).sum;
    const theirs = add(this.dealer).sum;
    const natural = !split && ranks.length === 2 && mine === 21;
    const house = this.dealer.length === 2 && theirs === 21;
    let won: number;
    if (mine > 21) won = -bet;
    else if (natural)
      won = house ? 0 : this.rules.blackjackPays === '3-to-2' ? 1.5 * bet : 1.2 * bet;
    else if (house) won = -bet;
    else won = theirs > 21 || mine > theirs ? bet : mine === theirs ? 0 : -bet;
    this.#expect('a hand', net, Math.round(won));
    this.cash += bet + Math.round(won);
    this.#compare('settling', cash);
    // It's been taken off the table, and only counts as cards from here on.
    this.hands[at]!.bet = 0;
  }

  #compare(what: string, cash: number): void {
    this.#expect(`the cash after ${what}`, cash, this.cash);
  }

  #expect(what: string, was: number, should: number): void {
    if (was !== should) this.#say(`${what}: ${was}, and it should be ${should}`);
  }

  #say(problem: string): void {
    this.problems.push(problem);
  }

  // What's right

  /** All the numbers of decks left that somebody could fairly see. */
  get decksLeft(): number[] {
    const inShoe = this.shoe;
    // By the tray, the cards on the table look as if they were still in the shoe.
    const byTray = Math.max(inShoe, 52 * this.rules.decks - this.tray);
    const [low, high] = [Math.max(26, inShoe), Math.max(26, byTray)];
    const all: number[] = [];
    for (let halves = 1; halves <= 2 * this.rules.decks + 2; halves++) {
      const cards = 26 * halves;
      const off = cards < low ? low - cards : cards > high ? cards - high : 0;
      // Nearer than halfway to the next one, or an eighth of a deck past that.
      if (off <= 13 + 6.5) all.push(halves / 2);
    }
    return all;
  }

  /** All the true counts that follow from those, and from the exact number of cards. */
  get trueCounts(): number[] {
    const decks = [...this.decksLeft, Math.max(26, this.shoe) / 52];
    const counts = decks.map((one) => Math.floor((this.running * 52) / (one * 52) + 1e-9));
    const [low, high] = [Math.min(...counts), Math.max(...counts)];
    return Array.from({ length: high - low + 1 }, (_, at) => low + at);
  }

  rightAnswers(question: Question): number[] {
    if (question === 'running count') return [this.running];
    return question === 'decks left' ? this.decksLeft : this.trueCounts;
  }

  isRightBet(bet: number, most: number): boolean {
    const [running, trues] = this.shuffleDue ? [0, [0]] : [this.running, this.trueCounts];
    const { decks, blackjackPays } = this.rules;
    const later = blackjackPays === '6-to-5';
    const counts = decks === 1 ? [running] : trues;
    const from = decks === 1 ? (later ? 3 : 1) : later ? 5 : 2;
    const raises = Math.max(this.smallestBet, Math.min(2 * this.smallestBet, most));
    return (
      (counts.some((count) => count < from) && bet === this.smallestBet) ||
      (counts.some((count) => count >= from) && bet >= raises)
    );
  }

  isRightInsurance(take: boolean): boolean {
    const { from, withOneDeck } = INSURANCE;
    // Nobody can be told to take what they can't pay for.
    if (this.cash < this.hands[0]!.bet / 2) return !take;
    const numbers = this.rules.decks === 1 ? [from, withOneDeck] : [from];
    return this.trueCounts.some((count) => numbers.some((number) => count >= number === take));
  }

  /** Every play that a chart or the count calls for with the hand that's being played. */
  get rightPlays(): Set<Play> {
    return this.#playsBy([TAUGHT, this.rules]);
  }

  #playsBy(charts: readonly Pick<Rules, 'decks' | 'dealerHitsSoft17'>[]): Set<Play> {
    const { ranks, bet, split } = this.hands[this.#hand]!;
    const { rules } = this;
    const dealer = worth(this.dealer[0]!);
    const { sum, soft } = add(ranks);
    const two = ranks.length === 2;
    const canPay = this.cash >= bet;
    const mayDouble =
      two &&
      canPay &&
      (!split || rules.doubleAfterSplit) &&
      (rules.doubleOn === 'any-two-cards' || (!soft && (sum === 10 || sum === 11)));
    const pair = two && worth(ranks[0]!) === worth(ranks[1]!);
    const aces = ranks[0] === 'A';
    const maySplit = pair && canPay && this.#splits < 3 && !(split && aces);
    const plays = new Set<Play>();
    for (const { decks, dealerHitsSoft17 } of charts) {
      const chart = publishedChart({ ...rules, decks, dealerHitsSoft17 });
      const says = (kind: 'hard' | 'soft' | 'pair', value: number) => {
        const square = chart.find(
          (one) => one.kind === kind && one.value === value && one.dealer === dealer,
        );
        return square && meaning(square.code, value, rules);
      };
      const forPair = pair ? says('pair', worth(ranks[0]!)) : undefined;
      if (forPair === 'split' && maySplit) {
        plays.add('split');
        continue;
      }
      // A pair that's stood on isn't played as its total: 7-7 against a 10, with one deck.
      if (forPair === 'stand' && !(forPair && says(soft ? 'soft' : 'hard', sum) === 'stand')) {
        this.#byTheCount(plays, sum, soft, dealer, 'stand');
        continue;
      }
      // Two aces that can't be split, and two 2s, which not every chart prints as a total.
      const low = (soft && sum === 12) || sum === 4;
      let byTotal = low ? 'hit' : says(soft ? 'soft' : 'hard', sum);
      if (byTotal === 'double' && !mayDouble) byTotal = soft && sum >= 18 ? 'stand' : 'hit';
      this.#byTheCount(plays, sum, soft, dealer, byTotal!);
    }
    if (standsOnSoft18(rules, soft ? 'soft' : 'hard', sum, dealer)) plays.add('stand');
    return plays;
  }

  /** What the chart says, unless one of the plays that go by the count comes first. */
  #byTheCount(plays: Set<Play>, sum: number, soft: boolean, dealer: number, chart: Play): void {
    const play = soft
      ? undefined
      : BY_THE_COUNT.find((one) => one.sum === sum && one.against === dealer);
    if (!play) {
      plays.add(chart);
      return;
    }
    const { decks, dealerHitsSoft17 } = this.rules;
    const numbers = [play.from];
    if (decks === 1) numbers.push(play.withOne);
    if (decks === 2) numbers.push(dealerHitsSoft17 ? play.withTwo : play.whoStands);
    for (const count of this.trueCounts) {
      for (const from of numbers) plays.add(count >= from ? 'stand' : chart);
    }
  }

  /** Which of these help with an answer to this. */
  static helps(what: Question | 'bet' | 'insurance' | 'play', byCount: boolean): Aid[] {
    const counts: Aid[] = ['running count', 'true count'];
    if (what === 'decks left') return ['true count'];
    if (what === 'running count' || what === 'true count') return ['card values', ...counts];
    if (what === 'bet') return ['bet advice', ...counts];
    return what === 'insurance' || byCount ? ['play advice', ...counts] : ['play advice'];
  }

  /** Whether the hand that's being played is one of those that go by the count. */
  get goesByCount(): boolean {
    const { ranks } = this.hands[this.#hand]!;
    const { sum, soft } = add(ranks);
    const dealer = worth(this.dealer[0]!);
    if (soft || !BY_THE_COUNT.some((one) => one.sum === sum && one.against === dealer))
      return false;
    // Unless it's a pair that the taught chart splits, whatever the count is.
    return !this.#playsBy([TAUGHT]).has('split');
  }

  /** The hand that's being played, in words. */
  get scene(): string {
    const { ranks } = this.hands[this.#hand]!;
    const count = `${this.running}, ${this.trueCounts.join(' or ')}`;
    return `${ranks.join(' ')} against ${this.dealer.join(' ')} at ${count}`;
  }

  /** A round is going on, from the deal until the cards are gone. */
  isPlaying = false;
}

function newHand(bet: number): OwnHand {
  return { ranks: [], bet, split: false, doubled: false };
}
