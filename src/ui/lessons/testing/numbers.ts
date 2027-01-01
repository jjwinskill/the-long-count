import { TAUGHT_CHART } from '../../../counting/chart.ts';
import { countPlayFor, TAUGHT_NUMBERS } from '../../../counting/count-plays.ts';
import { shouldInsure } from '../../../counting/strategy.ts';
import { act } from '../../../engine/act.ts';
import { RENO } from '../../../engine/rules.ts';
import { cardsToShuffle, openTable, type Table } from '../../../engine/table.ts';
import { drink, heatAt, mayRest, newHeat, noticeBet, noticeHand, tip } from '../../../heat/heat.ts';
import { stripFor } from '../../../progress/count-check.ts';
import { findLevel, showsDecksLeft } from '../../../progress/levels.ts';
import { newReportCard, walkOut } from '../../../progress/report-card.ts';
import { pileHeight } from '../../../table/tray.ts';
import { stack } from '../../game/playing.ts';
import { cardsOf } from '../lesson-table.ts';
import { follow, newCount } from '../../../counting/count.ts';
import { betForCount } from '../../../counting/bets.ts';
import { hiLoValue } from '../../../counting/hi-lo.ts';
import { trueCount } from '../../../counting/true-count.ts';
import { points, RANKS, type Card, type Rank } from '../../../engine/card.ts';
import { total } from '../../../engine/hand.ts';
import { dollars, insuranceWins } from '../../../engine/money.ts';
import { signed } from '../../../table/words.ts';
import { cardsAgainst, range, sentencesIn } from '../problems.ts';
import type { PickScript, Rule } from '../script.ts';
import type { TaughtAt } from '../table-for.ts';
import type { Facts, Said } from './table-talk.ts';

/**
 * Every number that's said in a lesson is worked out here again, from the cards on the table, from
 * what the lesson says it teaches, and from the game's own tables. A number that nothing here can
 * read is a problem too, so nobody can write one that isn't checked. Say it another way, teach this
 * file to read it, or put the whole text in `NOT_WORKED_OUT` in `lessons.test.ts` with the reason.
 */

/** What only the pages in docs/research/ know. */
export interface Measured {
  /** How often the dealer busts, in percent, by the card that shows. An ace is 11. */
  busts: ReadonlyMap<number, number>;
  /** The player's edge at each running count with one deck, in percent. */
  edges: ReadonlyMap<number, number>;
  /** The same at each true count in Reno. */
  edgesInReno: ReadonlyMap<number, number>;
  /** What insurance wins in Reno at each true count, in percent of what it costs. */
  insurance: ReadonlyMap<number, number>;
  /** What 100 hands of level 5 win, in smallest bets. */
  flat: number;
  byTheTable: number;
}

/** Whether what was read is so. The first is all of it, and then come the numbers in it. */
type Check = (read: string[], said: Said, measured: Measured) => boolean;

const N = '(\\d+)';
const SIGNED = '(plus|minus) (\\d+)';
const count = (sign: string, number: string) => (sign.toLowerCase() === 'plus' ? 1 : -1) * +number;

const yours = ({ hands }: Facts) => hands[0]?.cards ?? [];
const has = (cards: readonly Card[], rank: string) => cards.some((card) => card.rank === rank);
const values = (cards: readonly Card[], value: number) =>
  cards.filter(({ rank }) => hiLoValue(rank) === value).length;
const card = (rank: Rank): Card => ({ rank, suit: '♠' });
const RANK_WORDS: Readonly<Record<string, Rank>> = { king: 'K', queen: 'Q', jack: 'J', ace: 'A' };
const rankOf = (word: string) => RANK_WORDS[word.toLowerCase()] ?? (word as Rank);

const teaches = ({ step }: Said, isIt: (rule: Rule, kind: string, totals: number[]) => boolean) =>
  (step.teaches ?? []).some((rule) => {
    const [kind, totals] = rule.hands.split(' ') as [string, string];
    return isIt(rule, kind, range(totals));
  });

const yourTotal: Check = ([, n], { now }) => total(yours(now)) === +n!;
const myCard: Check = ([, n], { now }) => now.mine[0]?.rank === rankOf(n!);
const theCount: Check = ([, sign, n], { now }) => now.count === count(sign!, n!);
const topBet = ({ level: { betTable, smallestBet } }: Said) =>
  betTable.steps.at(-1)!.bets * smallestBet;
const betAt = ({ level }: Said, at: number) =>
  betForCount(level.betTable, at, level.smallestBet) / dollars(1);
/** The count that the bet goes by: the true one wherever decks are shown. */
const toBetBy = ({ now }: Said) => now.trueCount ?? now.count;
/** The game's own division, for so many whole decks. */
const over = (count: number, decks: number) => trueCount(count, decks * 52);
const many = (word: string) => (word === 'one' ? 1 : Number(word));
/** "minus 1 and a half" is −1.5. */
const andAHalf = (sign: string, whole: string) => count(sign, whole) + count(sign, '0.5');

/** Whether so many cards are so many decks, as near as anybody can see. */
const isAbout = (cards: number, decks: number) => Math.abs(cards - decks * 52) <= 6;

/** Every bet there is from one smallest to forty, in smallest bets. */
const BETS = Array.from({ length: 40 }, (_, one) => one + 1);

/** Whether a pit boss who was watching somebody else notices this bet, by his own rules. */
const looksUp = (last: number, bet: number) => noticeBet(newHeat(), { bet, last }) !== null;

/** Whether the second tip cools things less than the first one. */
function tipsWearOff(): boolean {
  const heat = heatAt('on the phone');
  const by = [1, 2].map(() => {
    const before = heat.suspicion;
    tip(heat);
    return before - heat.suspicion;
  });
  return by[1]! < by[0]! && by[1]! > 0;
}

/** Whether a bet counts as right at every count where the advice is to bet more than that. */
const isRightWhenMoreIsAdvised = (bet: number, { betTable: { steps } }: TaughtAt) =>
  // Once raising is right, any raise is: `gradeBet` has no upper limit, and the least is the second step.
  steps.every((step) => step.bets <= bet || bet >= steps[1]!.bets);

/** Whether somebody who goes on with the smallest bet while he's on the phone is thrown out. */
function isThrownOutIfNothingIsDone(): boolean {
  const heat = heatAt('on the phone');
  for (let hands = 0; hands < 4 && !heat.out; hands++) {
    noticeBet(heat, { bet: 1, last: 1 });
    noticeHand(heat, 0);
  }
  return heat.out;
}

/** Whether a hard hand stands at this true count, by the chart and the plays that overrule it. */
function standsAt(hand: number, mine: number, trueCount: number): boolean {
  const play = countPlayFor(hand, mine);
  if (play && trueCount >= play.from) return true;
  return TAUGHT_CHART.hard[hand]?.[mine - 2] === 'S';
}

const hardPoints = (rank: Rank) => (rank === 'A' ? 1 : points(card(rank)));

/** The count-based play of the hand on the table, whatever the count is. */
const byTheCount = (now: Facts) => countPlayFor(total(yours(now)), points(now.mine[0]!));
/** What the count has to be for the hand that's asked about, or for insurance against an ace. */
const takes = (now: Facts) =>
  now.mine[0]?.rank === 'A' ? TAUGHT_NUMBERS.insureFrom : byTheCount(now)?.from;

/** From which true count on somebody with these cards should insure, asked of a real table. */
function insuresBy(hand: string): number {
  const counts = Array.from({ length: 21 }, (_, at) => at - 10);
  return counts.find((count) => shouldInsure(tableWith(hand), count))!;
}

/** The dealer shows an ace, and asks somebody with these cards about insurance. */
function tableWith(hand: string): Table {
  const table = openTable(RENO, dollars(25));
  const shoe = stack(cardsToShuffle(table), cardsOf({ hand, dealer: 'A 9' }));
  act(table, { type: 'shuffle', shoe });
  act(table, { type: 'sit', seat: 2, cash: dollars(1_000) });
  act(table, { type: 'bet', seat: 2, bet: dollars(25) });
  act(table, { type: 'deal' });
  return table;
}

/** Whether the game's own count goes by a card that's still face down. */
function countsFaceDown(): boolean {
  const count = newCount();
  follow(count, { type: 'dealer-dealt-face-down' });
  return count.seen.length > 0;
}

/** Whether a count would be better for the player with only one deck left. */
function withOneDeck({ count, decks }: Facts, { edgesInReno }: Measured): string {
  const [one, all] = [1, decks!].map((left) => edgesInReno.get(over(count, left))!);
  return one! > all! ? 'Better' : one! < all! ? 'Worse' : 'The same';
}

/** The ones above go first, and no number is read twice. */
const READINGS: readonly [words: string, check: Check][] = [
  // Level 7: judging the decks left from the tray.
  [
    'from tonight nobody tells you the decks left',
    () => showsDecksLeft(findLevel(6)) && !showsDecksLeft(findLevel(7)),
  ],
  [
    `one deck’s in that tray, out of ${N}: how many are left`,
    ([, decks], { now, level }) => isAbout(now.tray, 1) && level.rules.decks === +decks!,
  ],
  [`^no, ${N} is what you began with`, ([, decks], { level }) => level.rules.decks === +decks!],
  [
    'one deck is about a (quarter|third|half) as high as it’s wide',
    ([, part]) => {
      const high = pileHeight(52, 1);
      const said = { quarter: 1 / 4, third: 1 / 3, half: 1 / 2 }[part!.toLowerCase()]!;
      return Math.abs(said - high) < 0.02;
    },
  ],
  [`^${N}. Hardly anything’s gone`, ([, n], { now }) => now.left === +n! && now.tray < 20],
  ['hardly anything in the tray, so nearly all of it is left', (_, { now }) => now.tray < 20],
  [
    `there’s about (one|half a) deck in the tray. Take that away from ${N}`,
    ([, tray, decks], { now, level }) =>
      isAbout(now.tray, tray === 'one' ? 1 : 0.5) && level.rules.decks === +decks!,
  ],
  [
    `^(one). Look at the tray, and take it away from ${N}`,
    ([, left, decks], { now, level }) =>
      now.left === many(left!.toLowerCase()) && level.rules.decks === +decks!,
  ],
  [
    `^${SIGNED}, and (half a|one) deck’s in the tray. How many are really left`,
    ([, sign, n, tray], { now }) =>
      now.running === count(sign!, n!) && isAbout(now.tray, tray === 'one' ? 1 : 0.5),
  ],
  [
    'that would be a whole deck in the tray. It’s only (half|a quarter) of one',
    ([, part], { now }) => part === 'half' && isAbout(now.tray, 0.5),
  ],
  [
    `^one and a half. So it’s a true ${SIGNED}, and your bet’s (twice|half) as big`,
    ([, sign, n, how], said) => {
      const { running, left } = said.now;
      const [right, close] = [over(running, left), over(running, 2)];
      const times = betAt(said, right) / betAt(said, close);
      return left === 1.5 && right === count(sign!, n!) && times === (how === 'twice' ? 2 : 0.5);
    },
  ],
  [
    'then you’d bet (half|twice) as much as you should',
    ([, how], said) => {
      const { running, left } = said.now;
      const times = betAt(said, over(running, 2)) / betAt(said, over(running, left));
      return times === (how === 'half' ? 0.5 : 2);
    },
  ],
  ['half decks are as fine as it gets', () => stripFor('decks left', 2).step === 0.5],
  ['^one and a half(?=\\.$)', (_, { now }) => now.left === 1.5],
  [
    `^${SIGNED}. Look at the tray, and divide`,
    ([, sign, n], { now }) => now.running === count(sign!, n!),
  ],
  [
    `one and a half left. Double both numbers: that’s ${N} over ${N}`,
    ([, twice, decks], { now }) =>
      now.left === 1.5 && 2 * now.running === +twice! && 2 * now.left === +decks!,
  ],
  [
    `^${SIGNED}. That gets your (biggest|smallest) bet`,
    ([, sign, n, which], said) =>
      which === 'biggest' &&
      said.now.trueCount === count(sign!, n!) &&
      betAt(said, said.now.trueCount) === topBet(said) / dollars(1),
  ],
  // The pit boss. What he does is asked of the code that he goes by.
  [
    `you went from \\$${N} to \\$${N}, and Gus looked up`,
    ([, last, now], { step, level, asked }) => {
      const { bets } = step.deal!;
      const inDollars = level.smallestBet / dollars(1);
      return (
        bets!.last * inDollars === +last! &&
        bets!.now * inDollars === +now! &&
        asked.pit === 'glancing'
      );
    },
  ],
  [
    `^\\$${N}. Doubling your last bet is (always|never) safe, and (right|wrong) when the advice says more`,
    ([, bet, safe, right], said) => {
      const { smallestBet } = said.level;
      const { last } = said.step.deal!.bets!;
      const isSafe = BETS.every((one) => !looksUp(one, 2 * one));
      // Whatever they bet before, and whatever it is that the advice says now.
      const isRight = BETS.every((one) => isRightWhenMoreIsAdvised(2 * one, said.level));
      return (
        2 * last * smallestBet === dollars(+bet!) &&
        (safe === 'always') === isSafe &&
        (right === 'right') === isRight
      );
    },
  ],
  [
    `that’s ${N} times your last bet. He looks up at more than (twice|half)`,
    ([, times, most], { picked, level, step }) =>
      dollars(Number(picked!.slice(1))) === +times! * step.deal!.bets!.last * level.smallestBet &&
      most === 'twice' &&
      BETS.every((one) => looksUp(one, 2 * one + 1) && !looksUp(one, 2 * one)),
  ],
  [
    'when the bet advice jumps, you (don’t )?have to. Double now, and again next hand if the count’s still (good|bad)',
    ([, not, how], { level }) => {
      const bets = level.betTable.steps.map((step) => step.bets);
      const [least, most] = [bets[0]!, bets.at(-1)!];
      // It can go from the smallest to the biggest in one hand, and that's seen. Doubling never is.
      return (
        not !== undefined &&
        how === 'good' &&
        looksUp(least, most) &&
        !looksUp(1, 2) &&
        !looksUp(2, 4)
      );
    },
  ],
  [
    'once he’s on the phone, small bets don’t help, and next you’re out',
    (_, { now }) => now.pit === 'on the phone' && isThrownOutIfNothingIsDone(),
  ],
  ['^he’s calling again', (_, { now }) => now.pit === 'on the phone'],
  [
    '^he hung up, because the dealer spoke up for you. Each tip does (less|more) than the last',
    ([, how], { asked, now }) =>
      asked.pit === 'on the phone' && now.pit !== asked.pit && (how === 'less') === tipsWearOff(),
  ],
  [
    `it’s (free|not free), but now a stranger talks to you for ${N} hands. Keep counting`,
    ([, cost, hands], { asked, now }) => {
      const heat = heatAt('on the phone');
      drink(heat);
      return (
        (cost === 'free') === (now.cash === asked.cash) &&
        heat.drinkLasts === +hands! &&
        asked.pit === 'on the phone' &&
        now.pit !== asked.pit
      );
    },
  ],
  [
    'the count’s (bad|good), and Gus is on the phone. So don’t bet: sit one out',
    ([, how], said) =>
      how === 'bad' &&
      betAt(said, over(said.now.running, said.now.left)) === betAt(said, -5) &&
      said.now.running < 0 &&
      said.now.pit === 'on the phone',
  ],
  [
    'it cost you (nothing|a bet), and he hung up. But those cards (still|don’t) count',
    ([, what, how], { asked, now }) =>
      (what === 'nothing') === (now.cash === asked.cash) &&
      asked.pit === 'on the phone' &&
      now.pit !== asked.pit &&
      (how === 'still') === (now.running !== asked.running),
  ],
  [
    `^you can sit out ${N} in a row. After that, the dealer wants to see a few bets first`,
    ([, most]) => {
      const heat = heatAt('on the phone');
      let rests = 0;
      for (; mayRest(heat) && rests < 9; rests++) {
        noticeBet(heat, { bet: 0, last: 1 });
        noticeHand(heat, 0);
      }
      // And how many bets it takes until they may again. One isn't enough.
      let bets = 0;
      for (; !mayRest(heat) && bets < 9; bets++) {
        noticeBet(heat, { bet: 1, last: 1 });
        noticeHand(heat, 0);
      }
      return rests === +most! && bets >= 2 && bets <= 4;
    },
  ],
  [
    'you keep every dollar, but (right|wrong) answers from that shoe don’t count. Mistakes do',
    ([, what], { asked, now }) => {
      const card = newReportCard();
      card.plays = { right: 1, asked: 2 };
      card.shoe = { hands: 2, right: ['plays'] };
      walkOut(card);
      const isSo = card.plays.right === 0 && card.plays.asked === 1;
      // The chair is empty then, so whatever was on the table is with the player.
      return isSo && what === 'right' && asked.cash > 0 && now.cash === 0;
    },
  ],
  // Level 8: the plays that go by the count.
  [
    `^from ${SIGNED} up, take it|i know what i said. From ${SIGNED} up, take it`,
    ([, , , sign, n]) => TAUGHT_NUMBERS.insureFrom === count(sign!, n!),
  ],
  [
    `you lost \\$${N} on the hand, and won \\$${N} on the insurance. You’re even`,
    ([, lost, won], { now, asked, level }) => {
      const bet = level.smallestBet;
      const isBlackjack = now.mine.length === 2 && total(now.mine) === 21;
      return (
        isBlackjack &&
        now.hands[0]!.won * bet === -dollars(+lost!) &&
        insuranceWins(bet / 2) === dollars(+won!) &&
        // The chips of a hand that's lost are still counted for as long as it's on the table.
        now.cash - now.hands[0]!.bets === asked.cash
      );
    },
  ],
  [
    `from a true ${SIGNED}, (more|less) than one card in ${N} is a ${N}`,
    ([, sign, n, how, many, ten], _, { insurance }) => {
      const from = count(sign!, n!);
      // It pays 2 to 1, so it wins as soon as more than one in three are.
      const pays = insuranceWins(1) + 1 === +many! && +ten! === 10;
      return pays && how === 'more' && insurance.get(from)! > 0 && insurance.get(from - 1)! < 0;
    },
  ],
  [
    `^${SIGNED}, and (?:my ace again|now you’ve got a (blackjack)|another ${N}|I’ve got a ${N})`,
    ([, sign, n, blackjack, other, mine], { now }) =>
      now.trueCount === count(sign!, n!) &&
      (!blackjack || (yours(now).length === 2 && total(yours(now)) === 21)) &&
      (!other || total(yours(now)) === +other) &&
      (!mine || now.mine[0]?.rank === mine),
  ],
  [
    `below ${SIGNED}, it’s still never`,
    ([, sign, n]) => count(sign!, n!) === TAUGHT_NUMBERS.insureFrom,
  ],
  [
    'your own cards (don’t )?matter. The count does',
    ([, not]) => not !== undefined && insuresBy('10 9') === insuresBy('A K'),
  ],
  [
    'whatever you’re holding, it only goes by the count',
    () => new Set(['10 9', 'A K', '2 3', '8 8'].map(insuresBy)).size === 1,
  ],
  [
    `the chart (hits|stands on) ${N} against an? ${N}`,
    ([, play, hand, mine], { asked }) =>
      total(yours(asked)) === +hand! &&
      points(asked.mine[0]!) === +mine! &&
      TAUGHT_CHART.hard[+hand!]?.[+mine! - 2] === (play === 'hits' ? 'H' : 'S'),
  ],
  [
    `but from a true (?:${SIGNED}|0) up, (stand|hit)`,
    ([, sign, n, play], { now, step }) => {
      const from = sign ? count(sign, n!) : 0;
      return play === 'stand' && step.ask === 'play' && byTheCount(now)?.from === from;
    },
  ],
  [
    `at a true (?:${SIGNED}|0) or (more|less), the count overrules it`,
    ([, sign, n, how], { now }) =>
      how === 'more' && byTheCount(now)?.from === (sign ? count(sign, n!) : 0),
  ],
  [
    'the more 10s are left, the (more|less) often (?:a hit busts you|a dealer’s (\\d+) busts)',
    ([, how, shows], { asked }) =>
      // More tens make a low card bust more often, and a high one less: section 1 of the research.
      (shows === undefined || (+shows === points(asked.mine[0]!) && +shows <= 6)) &&
      how === 'more' &&
      total(yours(asked)) + 10 > 21 &&
      total(yours(asked)) + 9 <= 21 + 4,
  ],
  [
    `below 0, hit ${N} against an? ${N} by the chart`,
    ([, hand, mine]) => countPlayFor(+hand!, +mine!)?.from === 0,
  ],
  [
    'look at the count. (Below|Above) 0 it’s a hit',
    ([, where], { now }) => where === 'Below' && byTheCount(now)?.from === 0 && now.trueCount! < 0,
  ],
  [
    `the count only changes an? (hard|soft) ${N}. 2 ${N}s you (always|never) split`,
    ([, how, hand, eight, often], { asked }) => {
      const mine = points(asked.mine[0]!);
      return (
        how === 'hard' &&
        countPlayFor(+hand!, mine) !== undefined &&
        2 * +eight! === +hand! &&
        (often === 'always') === TAUGHT_CHART.pair[+eight!]!.every((cell) => cell === 'P') &&
        TAUGHT_CHART.soft[+hand!]![mine - 2] === 'H'
      );
    },
  ],
  [
    `stand on an? hard ${N} against an? ${N} too, once it’s ${SIGNED}`,
    ([, hand, mine, sign, n]) => countPlayFor(+hand!, +mine!)?.from === count(sign!, n!),
  ],
  [
    `this is ${SIGNED}. (?:Against an? \\d+, that’s enough to stand|That’s enough)`,
    ([, sign, n], { now }) => {
      const at = count(sign!, n!);
      return now.trueCount === at && at >= (byTheCount(now)?.from ?? NaN);
    },
  ],
  [
    `hitting an? ${N} busts (less|more) often, so it takes a (higher|lower) count to stand`,
    ([, hand, often, how], { asked }) => {
      const mine = points(asked.mine[0]!);
      const other = '16';
      const [one = NaN, two = NaN] = [hand, other].map((sum) => countPlayFor(+sum!, mine)?.from);
      const busts = (sum: number) => RANKS.filter((r) => sum + Math.min(10, hardPoints(r)) > 21);
      return (
        how === 'higher' &&
        one > two &&
        often === 'less' &&
        busts(+hand!).length < busts(+other).length
      );
    },
  ],
  [
    `it takes ${SIGNED} to stand on ${N}`,
    ([, sign, n, hand], { now }) =>
      byTheCount(now)?.from === count(sign!, n!) && total(yours(now)) === +hand!,
  ],
  [
    `against an? ${N} it takes ${SIGNED}`,
    ([, mine, sign, n]) => countPlayFor(12, +mine!)?.from === count(sign!, n!),
  ],
  [`it takes ${SIGNED}(?=\\.)`, ([, sign, n], { now }) => takes(now) === count(sign!, n!)],
  [
    `against an? ${N}, stand from ${SIGNED} (up|down)`,
    ([, mine, sign, n, way]) => way === 'up' && countPlayFor(12, +mine!)?.from === count(sign!, n!),
  ],
  [
    `${SIGNED} (isn’t|is) enough(?: there)?(?=\\.)`,
    ([, sign, n, how], { asked }) => {
      const at = count(sign!, n!);
      return asked.trueCount === at && (how === 'is') === at >= (byTheCount(asked)?.from ?? NaN);
    },
  ],
  [
    `${SIGNED} is for a ${N}`,
    ([, sign, n, mine]) => countPlayFor(12, +mine!)?.from === count(sign!, n!),
  ],
  [`\\. An? ${N} again`, ([, mine], { now }) => now.mine[0]?.rank === mine],
  [
    'being one off used to be fine. Now only the exact true count is right',
    () => findLevel(7).judging.within === 1 && findLevel(8).judging.within === 0,
  ],
  [
    `^${SIGNED} over one and a half is ${SIGNED}\\.${N}`,
    ([, sign, n, other, whole, tenths], { now }) =>
      now.left === 1.5 &&
      now.running === count(sign!, n!) &&
      Math.trunc((10 * now.running) / now.left) ===
        Math.sign(count(other!, '1')) * (10 * +whole! + +tenths!),
  ],
  ['then you hit it', () => true],
  [
    `^${SIGNED}. ${SIGNED} would’ve been wrong, because you always round (down|up)`,
    ([, sign, n, other, m, how], { now }) =>
      now.trueCount === count(sign!, n!) &&
      count(other!, m!) === now.trueCount + 1 &&
      (how === 'down') === now.trueCount < now.running / now.left,
  ],
  [
    `^all ${N}. From these true counts (up|down), you insure or you stand`,
    ([, all, way]) => way === 'up' && +all! === TAUGHT_NUMBERS.plays.length + 1,
  ],
  [
    'nobody tells you what to bet any more',
    () => findLevel(8).aids['bet advice'] === 'gone' && findLevel(7).aids['bet advice'] !== 'gone',
  ],
  [
    `one deck left, so the true count’s ${SIGNED}. Bet (more|less)`,
    ([, sign, n, how], { now }) =>
      now.left === 1 && now.trueCount === count(sign!, n!) && how === 'more',
  ],
  [
    `^too much. ${SIGNED} (isn’t|is) your biggest bet`,
    ([, sign, n, how], said) =>
      said.now.trueCount === count(sign!, n!) &&
      (how === 'isn’t') === betAt(said, said.now.trueCount) < topBet(said) / dollars(1),
  ],
  [
    `one deck left, so it’s a true ${SIGNED}. (Stand on|Hit) ${N} against an? ${N}`,
    ([, sign, n, play, hand, mine], { now }) => {
      const stands = standsAt(+hand!, +mine!, count(sign!, n!));
      return (
        now.left === 1 &&
        over(now.running, 1) === count(sign!, n!) &&
        total(yours(now)) === +hand! &&
        (play === 'Stand on') === stands
      );
    },
  ],
  [
    'that’s the (running|true) count, with these cards in it. Divide, and play your hand',
    ([, which], { now, step }) =>
      which === 'running' &&
      step.ask === 'play' &&
      now.all.some(({ rank }) => hiLoValue(rank) !== 0) &&
      now.count === now.running,
  ],
  [
    'nobody told you the (running|true) count',
    ([, which], { step }) => which === 'true' && !step.trueCount,
  ],
  // What a card counts
  [
    `an? ${N} through ${N} is ${SIGNED}`,
    ([, from, to, sign, n]) => {
      const right = count(sign!, n!);
      const all = RANKS.filter((rank) => hiLoValue(rank) === right).map((r) => points(card(r)));
      return String(all.toSorted((a, b) => a - b)) === String(range(`${from}-${to}`));
    },
  ],
  [
    `10s, faces and aces are ${SIGNED}`,
    ([, sign, n]) =>
      String(RANKS.filter((rank) => hiLoValue(rank) === count(sign!, n!)).toSorted()) ===
      String(['10', 'J', 'Q', 'K', 'A'].toSorted()),
  ],
  [
    `an? ${N}, ${N} or ${N} is 0`,
    ([, ...three]) => String(RANKS.filter((rank) => hiLoValue(rank) === 0)) === String(three),
  ],
  [
    `don’t forget the 10. That one’s ${SIGNED}`,
    ([, sign, n], { now }) => {
      const highs = now.all.filter(({ rank }) => hiLoValue(rank) === count(sign!, n!));
      return highs.length === 1 && points(highs[0]!) === 10;
    },
  ],
  [
    `(the|my) (\\d+|king|queen|jack|ace) is ${SIGNED}`,
    ([, whose, word, sign, n], { now }) =>
      has(/my/i.test(whose!) ? now.mine : yours(now), rankOf(word!)) &&
      hiLoValue(rankOf(word!)) === count(sign!, n!),
  ],
  [
    `^(up|down) ${N}(?=\\.)`,
    ([, way, n], { asked, step }) => {
      const [, rank] = /\ban? (\d+) is used up/i.exec(step.say) ?? [];
      return (
        has(yours(asked), rank!) && hiLoValue(rank as Rank) === (/up/i.test(way!) ? +n! : -+n!)
      );
    },
  ],
  ['10s and aces are yours', () => hiLoValue('10') === -1 && hiLoValue('A') === -1],
  ['10s bust me', () => hiLoValue('10') === -1],
  ['so there are plenty of 10s left', (_, { now }) => now.running > 0],
  // Which way is good, in words. Another word there would be wrong without any number.
  [
    'the (higher|lower) (?:it goes, the more the deck’s on|the count, the better for) (you|me|my)',
    ([, way, whose]) => /higher/i.test(way!) === /you/i.test(whose!),
  ],
  [
    'the odds are on (your|my) side',
    ([, whose], { now }, { edges }) => /your/i.test(whose!) === edges.get(now.running)! > 0,
  ],
  ['the (high|low) counts are where the money is', ([, which]) => which === 'high'],
  [
    'a (low|high) card that’s gone is (good|bad) news',
    ([, which, news]) => (which === 'low') === (news === 'good'),
  ],
  ['you want the kings (in|out of) there', ([, where]) => (where === 'in') === hiLoValue('K') < 0],
  ['let (good|bad) news send it up', ([, news]) => /good/i.test(news!) === hiLoValue('5') > 0],
  // What's said about a card that somebody has called wrong, by what it really counts.
  [
    'that’s a (low|middle|high) card',
    ([, which], { about }) => about === { low: 1, middle: 0, high: -1 }[which!.toLowerCase()],
  ],
  [
    'it’s gone. (good|bad) for (you|me)',
    ([, how, whom], { about }) => about === (/good/i.test(how!) === (whom === 'you') ? 1 : -1),
  ],
  ['it (doesn’t count|counts)(?=\\.)', ([, how], { about }) => /n’t/i.test(how!) === (about === 0)],
  [
    'you wanted that one in the deck. So it’s (good|bad) news',
    ([, how], { about }) => about === -1 && /bad/i.test(how!),
  ],
  // When a card counts, and when the count begins again. There's no number in these either.
  [
    'my face-down card (doesn’t count yet|counts)',
    ([, how], { now }) => now.faceDown === 1 && /n’t/i.test(how!) !== countsFaceDown(),
  ],
  [
    `my ${N} was face down. You (can’t|can) count it till you see it`,
    ([, n, how], { now }) => now.mine[1]?.rank === n && /n’t/i.test(how!) !== countsFaceDown(),
  ],
  ['so (don’t )?start (?:over|again)', ([, not], { now }) => (now.had !== null) === Boolean(not)],
  // The true count: what's shown is a running count and the decks left. There are more high cards left
  // than low ones by the count, because a deck has as many of each.
  [
    `^${SIGNED} means ${N} extra (high|low) cards are left, in ${N} decks`,
    ([, sign, n, extra, which, decks], { now }) =>
      now.count === count(sign!, n!) &&
      now.count === +extra! &&
      which === 'high' &&
      now.decks === +decks!,
  ],
  [
    '^(?:no, you’d be )?(better|worse)(?: off)?(?=\\.)',
    ([, how], { now }, measured) => how!.toLowerCase() === withOneDeck(now, measured).toLowerCase(),
  ],
  [`(?:those|it’s still) ${N}(?= are|,)`, ([, n], { now }) => now.count === +n!],
  [
    'with (half|twice) as many cards around them',
    ([, how], { now }) => how === 'half' && now.decks === 2,
  ],
  ['so spread it over the decks(?=\\.)', (_, { now }) => now.decks! > 1],
  [
    `${SIGNED} over ${N} decks is ${SIGNED} for each deck`,
    ([, sign, n, decks, shares, share], { now }) =>
      now.count === count(sign!, n!) &&
      now.decks === +decks! &&
      now.count / now.decks === count(shares!, share!),
  ],
  [
    'that’s the (true|running) count: the (true|running) count, (divided by|times) the decks (left|dealt)',
    ([, which, from, how, what], { now }) =>
      which === 'true' &&
      from === 'running' &&
      what === 'left' &&
      (how === 'divided by') === over(now.count, now.decks!) < now.count,
  ],
  [
    `(?:^|same )${SIGNED},? (?:and|but) (one|\\d+) decks? left`,
    ([, sign, n, decks], { now }) => now.count === count(sign!, n!) && now.decks === many(decks!),
  ],
  [
    `spread the ${N} over ${N} decks`,
    ([, n, decks], { now }) => now.count === +n! && now.decks === +decks!,
  ],
  [
    `only one deck, so that deck gets all ${N}`,
    ([, n], { now }) => now.decks === 1 && now.count === +n!,
  ],
  [
    `${N} out of one deck is (more|less) than ${N} out of ${N}`,
    ([, one, how, other, decks], { now }) =>
      +one! === now.count && +other! === now.count && how === 'more' && +decks! === now.decks,
  ],
  // Half a deck goes away when both numbers are doubled.
  [
    `with half decks, double both numbers. ${N} over ${N} and a half is ${N} over ${N}, so ${SIGNED}`,
    ([, n, whole, twice, decks, sign, comes], { now }) =>
      now.count === +n! &&
      now.decks === +whole! + 0.5 &&
      2 * now.count === +twice! &&
      2 * now.decks === +decks! &&
      now.trueCount === count(sign!, comes!),
  ],
  [
    `^${SIGNED}, and half a deck left`,
    ([, sign, n], { now }) => now.count === count(sign!, n!) && now.decks === 0.5,
  ],
  [
    `double both numbers. That’s ${N} over ${N}`,
    ([, twice, decks], { now }) => 2 * now.count === +twice! && 2 * now.decks! === +decks!,
  ],
  [
    'double both numbers, and then (divide|multiply) as always',
    ([, how], { now }) =>
      how === 'divide' &&
      now.decks! % 1 > 0 &&
      now.trueCount === over(2 * now.count, 2 * now.decks!),
  ],
  ['with one deck left, both counts are the same', (_, { now }) => now.trueCount === now.count],
  // Rounding. Which way is down has to be what the game's own division does, above zero and below it.
  [
    `${SIGNED} over ${N} decks is ${SIGNED} and a half`,
    ([, sign, n, decks, half, whole], { now }) =>
      now.count === count(sign!, n!) &&
      now.decks === +decks! &&
      now.count / now.decks === andAHalf(half!, whole!),
  ],
  [
    `the whole number just (below|above) ${SIGNED} and a half`,
    ([, where, half, whole], { now }) =>
      now.count / now.decks! === andAHalf(half!, whole!) &&
      (where === 'below') === now.trueCount! < now.count / now.decks!,
  ],
  [
    `${SIGNED} is too (high|low)`,
    ([, sign, n, how], { now }) => now.trueCount! + 1 === count(sign!, n!) && how === 'high',
  ],
  [
    `that’s ${SIGNED} and a half`,
    ([, half, whole], { now }) => now.count / now.decks! === andAHalf(half!, whole!),
  ],
  [
    `the (lower|higher) one is ${SIGNED}`,
    ([, which, sign, n], { now }) =>
      now.trueCount === count(sign!, n!) &&
      (which === 'lower') === now.trueCount < now.count / now.decks!,
  ],
  [
    `always the (lower|higher) one, so you never bet too (much|little)`,
    ([, which, how], { now }) =>
      (which === 'lower') === now.trueCount! < now.count / now.decks! &&
      (which === 'lower') === (how === 'much'),
  ],
  [
    `(?:take|always) the (lower|higher) one`,
    ([, which], { now }) => (which === 'lower') === now.trueCount! < now.count / now.decks!,
  ],
  [
    'the (lower|higher) one again',
    ([, which], { now }) => (which === 'lower') === now.trueCount! < now.count / now.decks!,
  ],
  ['below 0 too', () => over(5, 2) < 5 / 2 && over(-5, 2) < -5 / 2],
  [
    '(always|never) add to the running count, and (never|always) to the true count',
    ([, first, second]) => first!.toLowerCase() === 'always' && second === 'never',
  ],
  [
    'which whole number is (just below|just above|nearest to) it',
    ([, where], { now }) =>
      where === 'just below' && now.trueCount! < now.count / (now.decks ?? now.left),
  ],
  // What it's worth in Reno, and what to bet by it
  [
    `that’s a true count of ${SIGNED}`,
    ([, sign, n], { now }) => now.trueCount === count(sign!, n!),
  ],
  [
    'Reno’s rules are (worse|better) for (you|me)',
    ([, how, whom], _, { edges, edgesInReno }) =>
      ((how === 'worse') === (whom === 'you')) === edgesInReno.get(0)! < edges.get(0)!,
  ],
  [
    `(?:so at ${SIGNED}|so) you’re only about even`,
    ([, sign, n], { now }, { edgesInReno }) =>
      (sign === undefined || now.trueCount === count(sign, n!)) &&
      Math.abs(edgesInReno.get(now.trueCount!)!) < 0.25,
  ],
  [
    `from a true ${SIGNED} you’re (ahead|behind), so raise`,
    ([, sign, n, how], { level: { betTable } }, { edgesInReno }) => {
      const from = count(sign!, n!);
      const isAhead = (at: number) => edgesInReno.get(at)! > 0.25;
      return (
        betTable.steps[1]!.from === from && how === 'ahead' && isAhead(from) && !isAhead(from - 1)
      );
    },
  ],
  [
    `each point more doubles the bet, up to \\$${N}`,
    ([, most], said) => {
      const { steps } = said.level.betTable;
      const doubles = steps.slice(2).every(({ from, bets }, at) => {
        const before = steps[at + 1]!;
        return from === before.from + 1 && bets === 2 * before.bets;
      });
      return doubles && topBet(said) === dollars(+most!);
    },
  ],
  [
    `true count’s ${SIGNED}. That gets your (biggest|smallest) bet`,
    ([, sign, n, which], said) =>
      which === 'biggest' &&
      said.now.trueCount === count(sign!, n!) &&
      betAt(said, said.now.trueCount) === topBet(said) / dollars(1),
  ],
  [
    `the true count’s ${SIGNED}(?:, so you’re (ahead|behind). Bet (more|less))?`,
    ([, sign, n, how, bet], { now }, { edgesInReno }) =>
      now.trueCount === count(sign!, n!) &&
      (how === undefined ||
        (how === 'ahead' && bet === 'more') === edgesInReno.get(now.trueCount)! > 0.25),
  ],
  [
    `^\\$${N}. The same ${SIGNED}, and now your bet is ${N} times as big`,
    ([, bet, sign, n, times], said) =>
      said.now.count === count(sign!, n!) &&
      betAt(said, toBetBy(said)) === +bet! &&
      // The step before it was the same count with two decks.
      betAt(said, over(said.now.count, 2)) * +times! === +bet!,
  ],
  [
    `^\\$${N}’s the most`,
    ([, most], said) => topBet(said) === dollars(+most!) && betAt(said, toBetBy(said)) === +most!,
  ],
  [
    `^\\$${N}(?=\\.)`,
    ([, bet], said) => said.step.ask === 'bet' && betAt(said, toBetBy(said)) === +bet!,
  ],
  [
    `there were ${N} decks left. ${SIGNED} would be a true ${SIGNED}, rounded down: \\$${N}`,
    ([, decks, sign, n, comes, to, bet], { now, level }) =>
      now.count === count(sign!, n!) &&
      now.decks === +decks! &&
      now.trueCount === count(comes!, to!) &&
      betAt({ level } as Said, now.trueCount) === +bet!,
  ],
  [
    `with ${N} left, that same ${N} is a true ${SIGNED}: \\$${N}`,
    ([, decks, n, comes, to, bet], { now, level }) =>
      now.count === +n! &&
      now.decks === +decks! &&
      now.trueCount === count(comes!, to!) &&
      betAt({ level } as Said, now.trueCount) === +bet!,
  ],
  [
    `your own ${SIGNED}, and ${N} decks left`,
    ([, sign, n, decks], { now }) =>
      now.running === count(sign!, n!) && now.count === now.running && now.decks === +decks!,
  ],
  // At level 6 the table shows the true count, and nobody keeps the running count for the player.
  [
    'in Reno you see the decks left, but you keep the (running|true) count',
    ([, which]) =>
      showsDecksLeft(findLevel(6)) &&
      findLevel(6).aids[`${which as 'running' | 'true'} count`] === 'gone',
  ],
  [
    `keep that ${SIGNED} in your head, because nobody else will`,
    ([, sign, n], { now }) =>
      now.running === count(sign!, n!) && findLevel(6).aids['running count'] === 'gone',
  ],
  [
    `low ones are ${SIGNED}, and high ones are ${SIGNED}`,
    ([, up, one, down, other]) =>
      hiLoValue('5') === count(up!, one!) && hiLoValue('10') === count(down!, other!),
  ],
  [
    'count (everybody’s|only your own) cards',
    ([, whose]) => whose!.toLowerCase() !== 'only your own',
  ],
  [
    'that’s the (running|true) count, and you keep it going until I shuffle',
    ([, which], { now }) => which === 'running' && now.decks === null,
  ],
  ['what’s the (running|true) count', ([, which], { step }) => step.ask === `${which} count`],
  ['which whole number do you use', () => true],
  // Nothing to work out, but any other way to say these has to be read by somebody first.
  ['so you can divide(?=\\.)', (_, { step }) => step.ask === 'true count'],
  ['divide first, then bet', (_, { step }) => step.ask === 'bet' && step.decks !== undefined],
  ['however high the count goes', (_, said) => betAt(said, 99) === topBet(said) / dollars(1)],
  ['if only one deck was left, would you be better off', () => true],
  ['big when the count’s good, small when it’s not', (_, said) => betAt(said, 5) > betAt(said, -5)],
  ['those cards are gone till I shuffle, so keep the count', (_, { now }) => now.decks === null],
  // What's said after a bet or a play that's too small, or about one that's right.
  ['bet (?:more|less) now, or (?:more|less)', () => true],
  [
    'bet (?:a little )?(more|less)(?=\\.)',
    ([, how], said) => {
      const { step, now, level } = said;
      if (step.ask === 'play') return how === 'more' && step.right === 'double';
      return (
        (how === 'more') ===
        betAt(said, level.betTable.by === 'true' ? now.trueCount! : now.count) > betAt(said, 0)
      );
    },
  ],
  ['^too (much|little)', ([, how], { step }) => step.ask === 'bet' && how === 'much'],
  // The count
  // The one that was asked for: the true count wherever decks are shown.
  [
    `^${SIGNED}(?=\\.)`,
    ([, sign, n], { now }) => (now.trueCount ?? now.running) === count(sign!, n!),
  ],
  ['^0(?=[.,])', (_, { now }) => now.running === 0],
  ['start at 0', (_, { asked }) => asked.had === null],
  [
    `you had ${SIGNED}`,
    ([, sign, n], { now }) => now.had === count(sign!, n!) && now.had !== now.running,
  ],
  [`each new card to your ${SIGNED}`, ([, sign, n], { now }) => now.had === count(sign!, n!)],
  [`the ${N} cards you’ve seen since`, ([, n], { now }) => now.since === +n!],
  [`what those ${N} count`, ([, n], { now }) => now.all.length === +n!],
  [
    '(\\d+|one) low cards?, (\\d+|one) (?:high ones?|10)',
    ([, low, high], { now }) =>
      values(now.all, 1) === many(low!) && values(now.all, -1) === many(high!),
  ],
  [
    `that’s ${N} up and (\\d+|one) down`,
    ([, up, down], { now }) =>
      values(now.all, 1) === +up! && values(now.all, -1) === (down === 'one' ? 1 : +down!),
  ],
  [
    `the ${N} and the (king|queen|jack|ace) cancel, and the other ${N} make ${SIGNED}`,
    ([, low, high, others, sign, n], { now }) =>
      has(now.all, low!) &&
      has(now.all, rankOf(high!)) &&
      hiLoValue(low as Rank) + hiLoValue(rankOf(high!)) === 0 &&
      yours(now).every(({ rank }) => rank !== low) &&
      now.mine.every(({ rank }) => rank !== low) &&
      now.all.length - 2 === +others! &&
      now.running === count(sign!, n!),
  ],
  ['the rest are 0', (_, { now }) => values(now.all, 0) > 1],
  [
    `your ${N} cancels one high card, and ${N} are left`,
    ([, low, left], { now }) =>
      has(yours(now), low!) && values(now.all, 1) === 1 && values(now.all, -1) - 1 === +left!,
  ],
  [
    `your two cards cancel, so skip them both and count my ${N}`.replace('two', '2'),
    ([, mine], { now }) =>
      yours(now).length === 2 &&
      values(yours(now), 1) === values(yours(now), -1) &&
      now.mine.length === 1 &&
      has(now.mine, mine!),
  ],
  // What a count is worth, and what to bet
  [
    `at ${SIGNED}, every \\$${N} you bet wins about \\$${N} on average. At ${SIGNED}, it loses about \\$${N}`,
    ([, sign, high, bet, wins, down, low, loses], _, { edges }) => {
      const isAbout = (at: number, won: number) => Math.abs(edges.get(at)! - won) < 0.25;
      return (
        +bet! === 100 &&
        isAbout(count(sign!, high!), +wins!) &&
        isAbout(count(down!, low!), -+loses!)
      );
    },
  ],
  ['at 0 it’s about even', (_, __, { edges }) => Math.abs(edges.get(0)!) < 0.1],
  [
    `at 0 or lower, bet \\$${N}. Every point above that is \\$${N} more, up to \\$${N}`,
    ([, first, more, most], said) => {
      const at = said.level.betTable.steps.map(({ bets }) => bets * said.level.smallestBet);
      const top = said.level.betTable.steps.at(-1)!.from;
      return (
        at.every((bet, step) => bet === dollars(+first! + step * +more!)) &&
        topBet(said) === dollars(+most!) &&
        said.level.betTable.steps[1]!.from === 1 &&
        top === at.length - 1
      );
    },
  ],
  ['that’s for a 0', (_, said) => betAt(said, 0) < betAt(said, said.now.count)],
  [
    `(?:you’re|the house is) ahead at ${SIGNED}`,
    ([all, sign, n], { now }, { edges }) => {
      const at = count(sign!, n!);
      return now.count === at && edges.get(at)! > 0 === /you/i.test(all!);
    },
  ],
  [`a better count than ${SIGNED}`, theCount],
  [
    `plus ${N} or higher gets your biggest bet, and ${N} is higher`,
    ([, from, n], { now, level }) =>
      level.betTable.steps.at(-1)!.from === +from! && now.count === +n! && +n! > +from!,
  ],
  [
    `^${N}’s the most, even at ${SIGNED}`,
    ([, most, sign, n], said) =>
      topBet(said) === dollars(+most!) && said.now.count === count(sign!, n!),
  ],
  [
    `bet like that, \\$${N} to \\$${N}, and ${N} hands win about \\$${N} on average. The same bet every time about breaks even`,
    ([, least, most, hands, won], said, { byTheTable, flat }) => {
      const inDollars = said.level.smallestBet / dollars(1);
      return (
        inDollars === +least! &&
        topBet(said) === dollars(+most!) &&
        +hands! === 100 &&
        Math.round(byTheTable * inDollars) === +won! &&
        Math.abs(flat * inDollars) < 0.5
      );
    },
  ],
  [
    `^${N}(?: dollars)?\\. (?!.*bust)`,
    ([, n], said) => said.step.ask === 'bet' && betAt(said, said.now.count) === +n!,
  ],
  ['because then it’s 0', (_, said) => betAt(said, 0) === betAt(said, said.now.count)],
  [`(?:the count’s|it’s|it’s still) ${SIGNED}`, theCount],
  // What the lesson teaches
  [
    `an? ${N} through ${N} is trouble for me`,
    ([, from, to], _, { busts }) => {
      const often = [...busts].filter(([, percent]) => percent > 30).map(([card]) => card);
      return String(often) === String(range(`${from}-${to}`));
    },
  ],
  [
    `with ${N} or more, stand`,
    ([, n], said) =>
      teaches(said, ({ play }, kind, all) => play === 'stand' && kind === 'hard' && all[0] === +n!),
  ],
  [
    `hit until you’ve got ${N}`,
    ([, n], said) =>
      teaches(
        said,
        ({ play }, kind, all) => play === 'hit' && kind === 'hard' && all.at(-1) === +n! - 1,
      ) &&
      teaches(said, ({ play }, kind, all) => play === 'stand' && kind === 'hard' && all[0] === +n!),
  ],
  [
    `^${N} is the odd one`,
    ([, n], said) =>
      (['stand', 'hit'] as const).every((one) =>
        teaches(said, ({ hands, play }) => play === one && hands === `hard ${n}`),
      ),
  ],
  [
    `never stand on soft ${N} or less`,
    ([, n], said) =>
      teaches(
        said,
        ({ play }, kind, all) => play === 'not stand' && kind === 'soft' && all.at(-1) === +n!,
      ),
  ],
  [
    `a soft hand can go past ${N}. Hit even soft ${N}`,
    ([, past, n], said) =>
      +n! === +past! + 1 &&
      teaches(said, ({ hands, play }) => play === 'hit' && hands === `soft ${n}`),
  ],
  [
    `an ace with an? ${N} through ${N}`,
    ([, from, to], said) =>
      teaches(said, ({ hands }) => hands === `soft ${11 + +from!}-${11 + +to!}`),
  ],
  [
    `your cards make ${N} or ${N}, double when that’s more than mine. But ${N} just hits against my ace`,
    ([, one, other, hits], said) =>
      +one! < +other! &&
      [one, other].every((n) =>
        teaches(
          said,
          ({ hands, against, play }) =>
            play === 'double' && hands === `hard ${n}` && against === `2-${+n! - 1}`,
        ),
      ) &&
      teaches(
        said,
        ({ hands, against, play }) =>
          play === 'hit' && hands === `hard ${hits}` && against === '11',
      ),
  ],
  [
    `always split ${N}s and aces`,
    ([, n], said) =>
      [n, 11].every((one) =>
        teaches(said, ({ hands, play }) => play === 'split' && hands === `pair ${one}`),
      ),
  ],
  [
    `never split ${N}s, because you’ve got ${N}. Never split ${N}s, because ${N} is for doubling`,
    ([, one, sum, other, doubles], said) =>
      2 * +one! === +sum! &&
      2 * +other! === +doubles! &&
      [one, other].every((n) =>
        teaches(said, ({ hands, play }) => play === 'not split' && hands === `pair ${n}`),
      ),
  ],
  [
    'a pair of ((?:\\d+s(?:, | or )?)+)',
    ([, list], { step }) => {
      const taught = (step.teaches ?? []).flatMap(({ hands }) => range(hands.split(' ')[1]!));
      return String(list!.match(/\d+/g)) === String(taught);
    },
  ],
  // What the dealer or the player has
  [`an? ${N}, and I’ve got`, () => false],
  [`I’ve got an? (\\d+|ace)`, myCard],
  [`I’ve got ${N}`, ([, n], { now }) => total(now.mine) === +n!],
  [`(?:that’s|showing) an? ${N}(?: I’m showing)?`, myCard],
  [`(?:look at|count) my ${N}`, myCard],
  [`one sorry ${N} of mine`, myCard],
  [
    `${N} bets riding on my one bad ${N}`,
    ([, bets, mine], { now }) => now.hands[0]!.bets === +bets! && now.mine[0]!.rank === mine,
  ],
  [
    `any ${N} makes it ${N}`,
    ([, one, sum], { now }) => +one! === 10 && total(yours(now)) + +one! === +sum!,
  ],
  [
    `I’d want ${N} down`,
    ([, n], { step }) => step.ask === 'play' && step.right === 'double' && +n! === 2,
  ],
  [
    `^${N} ${N}s make ${N}`,
    ([, two, each, sum], { now }) =>
      yours(now).length === +two! &&
      yours(now).every(({ rank }) => rank === each) &&
      +two! * +each! === +sum!,
  ],
  [
    `make ${N} hands of it`,
    ([, n], { step }) => step.ask === 'play' && step.right === 'split' && +n! === 2,
  ],
  [
    `one bad hand turned into ${N} good ones`,
    ([, n], { now }) =>
      now.hands.length === +n! && now.hands.every(({ cards }) => total(cards) > 16),
  ],
  [`${N} hands of yours`, ([, n], { now }) => now.hands.length === +n!],
  [
    `^${N}, and my worst card`,
    (read, said, { busts }) =>
      yourTotal(read, said, undefined as never) &&
      busts.get(points(said.now.mine[0]!)) === Math.max(...busts.values()),
  ],
  [
    `^${N}, and I win`,
    ([, n], { now }) => total(now.mine) === +n! && now.hands.every(({ won }) => won < 0),
  ],
  [`anything over an? ${N} and you’re done`, ([, n], { now }) => 21 - total(yours(now)) === +n!],
  [
    `only an? ${N} could bust you`,
    ([, n], { asked }) => {
      const sum = total(yours(asked));
      const over = RANKS.filter((rank) => sum + (rank === 'A' ? 1 : points(card(rank))) > 21);
      return over.length === 4 && over.every((rank) => points(card(rank)) === +n!);
    },
  ],
  [
    `yours is ${N} until that would bust you, then it’s ${N}`,
    ([, high, low]) =>
      total([card('A')]) === +high! && total([card('A'), card('K'), card('9')]) - 19 === +low!,
  ],
  [`your ace is ${N}, the hand is soft`, ([, n]) => points(card('A')) === +n!],
  [
    `^${N} only wins if I bust`,
    (read, said, measured) => +read[1]! <= 17 && yourTotal(read, said, measured),
  ],
  [
    `you can stand on ${N}, and I can’t`,
    // The dealer goes on below 17, so that's the last one.
    ([, n]) => +n! === 16,
  ],
  [
    `it pays ${N} to ${N}, so it has to win ${N} time in ${N}. It doesn’t`,
    ([, pays, to, once, times]) =>
      insuranceWins(100) * +to! === 100 * +pays! &&
      +once! === 1 &&
      +times! === 1 + +pays! / +to! &&
      // Four of the thirteen ranks count ten.
      RANKS.filter((rank) => points(card(rank)) === 10).length / RANKS.length < 1 / +times!,
  ],
  ['side bet on an? (\\d+)', ([, n]) => +n! === 10],
  [
    `you drew an? ${N}. I turned over an? ${N}, drew an? (king|queen|jack)`,
    ([, one, turned, drawn], { now }) =>
      yours(now)[2]?.rank === one &&
      now.mine[1]?.rank === turned &&
      now.mine[2]?.rank === rankOf(drawn!),
  ],
  [`your ${N} won’t come back`, ([, n], { now }) => has(yours(now), n!)],
  [`an? ${N} is used up`, ([, n], { now }) => has(yours(now), n!)],
  [`that ${N} can’t save me`, ([, n], { now }) => has(yours(now), n!)],
  // The hand on a rule card
  [
    `it takes ${N} or ${N}(?=\\.)`,
    ([, one, other], { level: { rules } }) =>
      rules.doubleOn === '10-or-11' && +one! === 10 && +other! === 11,
  ],
  [
    `you’ve got an ace and an? ${N}`,
    ([, n], { now }) => has(yours(now), 'A') && has(yours(now), n!),
  ],
  [`that’s ${N} already`, yourTotal],
  [
    `with my ${N} showing, an ${N} stands and a soft ${N} takes a card`,
    ([, dealer, stands, takes], { now }) => {
      const says = (total: number) => TAUGHT_CHART.soft[total]?.[+dealer! - 2];
      if (now.mine[0]!.rank !== dealer) return false;
      // Where they'd be doubled if that were allowed.
      return +takes! + 1 === +stands! && says(+stands!) === 'Ds' && says(+takes!) === 'Dh';
    },
  ],
  [`I’m the one with an? (\\d+|ace)`, myCard],
  [`(?:^with|do with your) ${N}`, yourTotal],
  [
    `^ace and ${N} is a soft ${N}, so I had to hit. I got ${N}, and you lose`,
    ([, six, soft, sum], { now, level }) => {
      const two = now.mine.slice(0, 2);
      return (
        has(two, six!) &&
        has(two, 'A') &&
        total(two) === +soft! &&
        level.rules.dealerHitsSoft17 &&
        total(now.mine) === +sum! &&
        now.hands.every(({ won }) => won < 0)
      );
    },
  ],
  [
    `where a dealer stands on that, your ${N} wins`,
    ([, n], { now }) => total(yours(now)) === +n! && +n! > total(now.mine.slice(0, 2)),
  ],
  [
    `that’s \\$${N}\\.${N} for your \\$${N}`,
    ([, whole, part, bet], { now, level }) => {
      const { won, bets } = now.hands[0]!;
      return (
        won * level.smallestBet === dollars(Number(`${whole}.${part}`)) &&
        bets * level.smallestBet === dollars(+bet!)
      );
    },
  ],
  [`(?:^|\\. )you’ve got ${N}`, yourTotal],
  [`^same ${N}`, yourTotal],
  [`^play your ${N}`, yourTotal],
  [`^${N} isn’t much`, yourTotal],
  [`^${N}’s plenty`, yourTotal],
  [`(?:feel about|stuck with|insure that) ${N}`, yourTotal],
  [`(?:the best|lose with) an? ${N}`, yourTotal],
];

const WORDS: readonly string[] = [
  'zero',
  '',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
];

const TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** The same text with digits for words, so that "Twelve" and "12" are read alike. */
export function inDigits(text: string): string {
  const words = WORDS.map((word, n) => [word, n] as const).filter(([word]) => word);
  const tens = TENS.map((word, n) => [word, 20 + 10 * n] as const);
  // "Fifty-one" goes before "fifty", and "one" by itself is mostly not a number.
  const both = tens.flatMap(([ten, n]) =>
    [['one', 1] as const, ...words.slice(1, 9)].map(([one, more]) => [`${ten}-${one}`, n + more]),
  );
  return [...both, ...tens, ['hundred', 100], ['thousand', 1000], ...words].reduce<string>(
    (now, [word, n]) => now.replace(new RegExp(`\\b${word}(?=s?\\b)`, 'gi'), String(n)),
    text,
  );
}

/** A rule about these can be turned around without touching a number, so they have to be read too. */
const NEEDS_READING = new RegExp(
  [
    'face[- ]down',
    '\\b(?:lower|higher|below|above) (?:one|it)\\b',
    '\\bdoubles\\b',
    '\\b(?:biggest|smallest) bet\\b',
    '\\b(?:half|twice) as many\\b',
    '\\b(?:running|true) count\\b',
    '\\bdivid(?:e|es|ed|ing)\\b',
    '\\bround(?:ed)? (?:up|down)\\b',
    '\\bdecks?\\b[^,.?!]{0,20}\\b(?:left|dealt|gone)\\b',
    // Asking for the count says nothing about it.
    '\\bthe count\\b(?=[^.?!]*[.!])',
    '\\b(?:everybody|the others)\\b',
    '\\bbet (?:more|less)\\b',
    '\\btoo (?:much|little)\\b',
    '\\b(?:worse|better) for (?:you|me)\\b',
    '\\bwhole number\\b',
    // What the tray says, and how finely.
    '\\bhalf as much\\b',
    '\\bas fine as\\b',
    '^one and a half\\b',
    '\\bas high as it’s\\b',
    // The pit boss, and what can be done about him
    '\\balways safe\\b',
    '\\bbet advice\\b',
    '\\bon the phone\\b',
    '\\bhung up\\b',
    '\\blooks up at\\b',
    '\\beach tip\\b',
    '\\bin that shoe\\b',
    '\\bthrows you out\\b',
    '\\bit’s free\\b',
    // The plays that go by the count
    '\\bthe chart\\b(?=[^.?!]*\\bagainst\\b)',
    '\\boverrules\\b',
    '\\bthe more\\b[^.?!]*\\bleft\\b',
    '\\bon the insurance\\b',
    '\\bcards (?:don’t )?matter\\b',
    '\\bby the count\\b',
    '\\bat any count\\b',
    '\\bwhat to bet\\b',
    '\\bcount to stand\\b',
    '\\bonly changes\\b',
    '\\balways split\\b',
  ].join('|'),
  'gi',
);

/** What's wrong with the numbers in one text, or with one that nobody can read. */
export function wrongNumbers(said: Said, measured: Measured): string[] {
  const text = inDigits(said.text);
  const read = new Set<number>();
  const spans: [from: number, to: number][] = [];
  const problems: string[] = [];
  const placesIn = (from: number, part: string) =>
    [...part.matchAll(/\d+/g)].map(({ index }) => from + index);
  const readAgainst = (sentence: string, from: number) => {
    // `problems.ts` holds these against the rules. All that's left to do here is to find them.
    const [clause] =
      /\bagainst (?:(?:an?|my|or|and|through|higher|ace|\d+)\b[\s,.?!]*)+/i.exec(sentence) ?? [];
    if (!clause) return;
    const cards = String(cardsAgainst(sentence));
    const isTaught = teaches(said, ({ against }) => String(range(against)) === cards);
    const places = placesIn(from + sentence.indexOf(clause), clause);
    if (places.length > 0 && !isTaught) problems.push(`"${said.text}": ${clause}?`);
    places.forEach((place) => read.add(place));
  };
  for (const [words, check] of READINGS) {
    for (const match of text.matchAll(new RegExp(words, 'gi'))) {
      const places = placesIn(match.index, match[0]);
      if (places.some((place) => read.has(place))) continue;
      places.forEach((place) => read.add(place));
      spans.push([match.index, match.index + match[0].length]);
      if (!check([...match], said, measured))
        problems.push(`"${said.text}": "${match[0]}" isn’t so.`);
    }
  }
  let from = 0;
  for (const sentence of sentencesIn(text)) {
    from = text.indexOf(sentence, from);
    readAgainst(sentence, from);
  }
  for (const { 0: words, index } of text.matchAll(NEEDS_READING)) {
    if (!spans.some(([from, to]) => from <= index && index < to))
      problems.push(`"${said.text}": nobody can check what’s said about "${words}".`);
  }
  for (const place of placesIn(0, text)) {
    if (!read.has(place))
      problems.push(`"${said.text}": nobody can check the ${/\d+/.exec(text.slice(place))![0]}.`);
  }
  return problems;
}

/** The pick that's right by the cards and by the game's own numbers, or null if that can't be said. */
export function rightPick(
  step: PickScript,
  { now, text, level }: Said,
  measured: Measured,
): string | null {
  const { edges, edgesInReno } = measured;
  const names = step.picks.map(({ name }) => name);
  const each = (pattern: RegExp) => names.every((name) => pattern.test(name));
  if (each(/^(?:[+−]\d+|0)$/)) return signed(now.trueCount ?? now.running);
  if (each(/^(?:One|Two|½|1½)$/)) return { 0.5: '½', 1: 'One', 1.5: '1½', 2: 'Two' }[now.left]!;
  if (each(/^\$\d+$/)) {
    // The most that nobody looks up at.
    const { last } = step.deal!.bets!;
    const inBets = (name: string) => dollars(Number(name.slice(1))) / level.smallestBet;
    return names
      .toSorted((a, b) => inBets(b) - inBets(a))
      .find((name) => !looksUp(last, inBets(name)))!;
  }
  if (each(/^(?:Raise|Not yet)$/))
    return edgesInReno.get(now.trueCount!)! > 0.25 ? 'Raise' : 'Not yet';
  if (each(/^(?:Up|Down) 1$|^Zero$/)) {
    const [, rank] = /\ban? (\d+) is used up/i.exec(text) ?? [];
    const value = rank ? hiLoValue(rank as Rank) : null;
    return value === null
      ? null
      : value > 0
        ? `Up ${value}`
        : value < 0
          ? `Down ${-value}`
          : 'Zero';
  }
  if (each(/^(?:Good|Bad)$/)) {
    const [, word] = /\byour (\d+|king|queen|jack|ace)\b/i.exec(text) ?? [];
    const value = word && has(yours(now), rankOf(word)) ? hiLoValue(rankOf(word)) : 0;
    return value === 0 ? null : value > 0 ? 'Good' : 'Bad';
  }
  if (each(/^(?:More|Less)$/)) return edges.get(now.running)! > 0 ? 'More' : 'Less';
  if (each(/^(?:Better|Worse|The same)$/)) return withOneDeck(now, measured);
  if (each(/^At (?:[+−]\d+|0)$/)) {
    const worth = (name: string) => edges.get(Number(name.slice(3).replace('−', '-')))!;
    return names.toSorted((one, other) => worth(other) - worth(one))[0]!;
  }
  return null;
}

/** What the answers to a question about counts say about each of them, held against its edge. */
export function wrongPicks(step: PickScript, { edges }: Measured): string[] {
  const claims: readonly [RegExp, (edge: number) => boolean][] = [
    [/the house is ahead/i, (edge) => edge < -0.5],
    [/about a coin toss/i, (edge) => Math.abs(edge) < 0.5],
    [/big when the count’s good/i, (edge) => edge > 0.5],
  ];
  return step.picks.flatMap(({ name, say }) => {
    const [, at] = /^At ([+−]?\d+)$/.exec(name) ?? [];
    if (!at) return [];
    const claim = claims.find(([words]) => words.test(say));
    if (!claim) return [`${name}: nobody can check "${say}"`];
    return claim[1](edges.get(Number(at.replace('−', '-')))!) ? [] : [`${name}: "${say}" isn’t so`];
  });
}
