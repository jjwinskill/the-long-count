import { betForCount } from '../../../counting/bets.ts';
import { follow, newCount } from '../../../counting/count.ts';
import { hiLoValue } from '../../../counting/hi-lo.ts';
import { points, RANKS, type Card, type Rank } from '../../../engine/card.ts';
import { total } from '../../../engine/hand.ts';
import { dollars, insuranceWins } from '../../../engine/money.ts';
import { signed } from '../../../table/words.ts';
import { cardsAgainst, range, sentencesIn } from '../problems.ts';
import type { PickScript, Rule } from '../script.ts';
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

/** Whether the game's own count goes by a card that's still face down. */
function countsFaceDown(): boolean {
  const count = newCount();
  follow(count, { type: 'dealer-dealt-face-down' });
  return count.seen.length > 0;
}

/** The ones above go first, and no number is read twice. */
const READINGS: readonly [words: string, check: Check][] = [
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
    'it’s gone. (good|bad) for you',
    ([, how], { about }) => about === (/good/i.test(how!) ? 1 : -1),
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
  // The count
  [`^${SIGNED}(?=\\.)`, ([, sign, n], { now }) => now.running === count(sign!, n!)],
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
    ([, low, high], { now }) => {
      const many = (word: string) => (word === 'one' ? 1 : +word);
      return values(now.all, 1) === many(low!) && values(now.all, -1) === many(high!);
    },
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
  [`^you’ve got ${N}`, yourTotal],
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
const NEEDS_READING = /face[- ]down/gi;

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
  { now, text }: Said,
  { edges }: Measured,
): string | null {
  const names = step.picks.map(({ name }) => name);
  const each = (pattern: RegExp) => names.every((name) => pattern.test(name));
  if (each(/^(?:[+−]\d+|0)$/)) return signed(now.running);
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
