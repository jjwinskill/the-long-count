import { exactChart, TAUGHT_CHART, type Chart } from '../../counting/chart.ts';
import { countPlayFor } from '../../counting/count-plays.ts';
import { LAS_VEGAS } from '../../engine/rules.ts';
import type { Play } from '../../engine/events.ts';
import { PLAYS } from '../game/sitting.ts';
import { AND_THE_OTHER } from './lesson.ts';
import { PARTS, type LessonScript, type Rule, type StepScript } from './script.ts';

/**
 * What's wrong with a lesson, one line each, for whoever is writing it. `lessons.test.ts` asks this
 * about every lesson there is.
 */
export function problemsIn(
  { title, steps }: LessonScript,
  /** The headings in counting-math.md, as a link to them has them. */
  sources: ReadonlySet<string>,
): string[] {
  const problems: string[] = [];
  if (title.length > 14) problems.push(`"${title}" is too long for one line on a phone.`);

  const parts = steps.map(({ part }) => PARTS.indexOf(part!));
  if (parts.includes(-1)) problems.push('Every step is a part of it: why, show or try.');
  if (parts.some((part, at) => at > 0 && part < parts[at - 1]!)) {
    problems.push('Why comes first, then show, then try.');
  }
  for (const [at, part] of PARTS.entries()) {
    if (!parts.includes(at)) problems.push(`It has no "${part}".`);
  }
  if (steps[0]?.ask === undefined) {
    problems.push('There has to be something to do in the first step, or it takes too long.');
  }
  if (!steps.some(({ part, ask }) => part === 'try' && ask !== undefined)) {
    problems.push('There’s nothing to try in "try".');
  }
  if (!steps[0]?.deal) problems.push('The first step has to deal a hand.');
  steps.forEach(({ deal, shuffles, ask }, at) => {
    const before = steps.slice(0, at).findLast((step) => step.deal || step.shuffles);
    if (deal?.sameDeck && (!before || before.shuffles || shuffles)) {
      problems.push(`Step ${at + 1}: There’s no hand before it to go on from.`);
    }
    if (deal && ask === 'bet') problems.push(`Step ${at + 1}: A bet comes before its hand.`);
  });
  steps.forEach((step, at) => {
    for (const problem of problemsInStep(step, sources))
      problems.push(`Step ${at + 1}: ${problem}`);
  });
  return problems;
}

function problemsInStep(step: StepScript, sources: ReadonlySet<string>): string[] {
  const problems: string[] = [];
  const texts = textsIn(step);
  for (const text of texts) {
    const sentences = sentencesIn(text);
    if (sentences.length > 2) {
      problems.push(`"${text}" has ${sentences.length} sentences. Two is the most.`);
    }
    for (const sentence of sentences) {
      const words = wordsIn(sentence);
      if (words > MOST_WORDS) {
        problems.push(`"${sentence}" has ${words} words. ${MOST_WORDS} is the most.`);
      }
    }
  }
  for (const source of [step.source ?? []].flat()) {
    if (sources.has(source)) continue;
    problems.push(`There’s no heading in counting-math.md for "${source}".`);
  }
  if (step.source === null && texts.some((text) => /\d/.test(text))) {
    problems.push('It has a number in it, so it needs a source.');
  }
  for (const rule of step.teaches ?? []) {
    for (const against of notSo(rule)) {
      problems.push(
        `"${rule.hands} against ${rule.against}: ${rule.play}" isn’t so in every chart: ${against}.`,
      );
    }
  }
  for (const sentence of texts.flatMap(sentencesIn)) {
    problems.push(...unprovenIn(sentence, step.teaches ?? []));
  }
  if (step.deal?.sameDeck && step.deal.holds) {
    problems.push('A hand that holds is dealt again, so it needs a new deck.');
  }
  if (step.count !== undefined && step.decks === undefined && step.ask !== 'bet') {
    problems.push('A count is only shown beside some decks, or for a bet.');
  }
  if (step.shares && !Number.isInteger((step.count ?? NaN) / (step.decks ?? NaN))) {
    problems.push('A share is only written on a deck when it comes out even.');
  }
  if (step.decks !== undefined && ![0.5, 1, 1.5, 2, 3, 4].includes(step.decks)) {
    problems.push('There’s a picture for half a deck to four of them.');
  }
  if (step.ask === 'pick') {
    const right = step.picks.filter((pick) => pick.right).length;
    if (step.all ? right > 0 : right !== 1) {
      problems.push('One pick has to be right, or none if they all have to be tried.');
    }
    if (step.picks.length < 2 || step.picks.length > 3) {
      problems.push('There’s room for two or three picks.');
    }
    if (step.picks.some(({ name, card }) => !card && name.length > 8)) {
      problems.push('A pick has room for 8 letters.');
    }
    if (step.picks.some(({ next }) => next !== undefined) !== Boolean(step.deal?.holds)) {
      problems.push('A hand that holds needs the next cards in its picks, and no other does.');
    }
  }
  return problems;
}

/**
 * What a sentence says to do against some of the dealer's cards has to be in `teaches`, because only
 * that is held against the charts. And "only" says something about all the others as well. It doesn't
 * understand anything else, such as "if I'm showing a 7", so write it with "against".
 */
function unprovenIn(sentence: string, rules: readonly Rule[]): string[] {
  const said = cardsAgainst(sentence);
  const plays = PLAYS.filter((play) => new RegExp(`\\b${play}s?\\b`, 'i').test(sentence));
  if (said.length === 0) {
    return /\bagainst\b/i.test(sentence) && plays.length > 0
      ? [`"${sentence}": against what? Write the cards as in "a 4, 5 or 6" or "a 2 through 6".`]
      : [];
  }
  const about = rules.filter(
    ({ against, play }) =>
      String(range(against)) === String(said) &&
      (plays.length === 0 || plays.some((one) => play === one || play === `not ${one}`)),
  );
  if (about.length === 0) return [`"${sentence}" isn’t in "teaches", so nobody checks it.`];
  if (!/\bonly\b/i.test(sentence)) return [];
  const isCovered = (dealer: number) =>
    rules.some(
      (rule) =>
        about.some(({ hands }) => hands === rule.hands) && range(rule.against).includes(dealer),
    );
  const left = range('2-11').filter((dealer) => !isCovered(dealer));
  return left.length > 0
    ? [`"${sentence}" says "only", but "teaches" has nothing about ${left.join(', ')}.`]
    : [];
}

const NAMED: Readonly<Record<string, number>> = {
  ...Object.fromEntries(
    ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'ace'].flatMap(
      (name, at) => [name, `${name}s`].map((word) => [word, at + 2]),
    ),
  ),
  jack: 10,
  queen: 10,
  king: 10,
};
const BETWEEN = new Set(['a', 'an', 'my', 'or', 'and', 'through', 'higher']);

/** The dealer's cards that a sentence is about, as in "against a 3 through 6" or "my 7 or higher". */
export function cardsAgainst(sentence: string): number[] {
  const cards = new Set<number>();
  for (const [, rest] of sentence.toLowerCase().matchAll(/\bagainst (.*)/g)) {
    const words = rest!.split(/[\s,.?!]+/).filter(Boolean);
    let last = 0;
    for (const [at, word] of words.entries()) {
      const card = NAMED[word] ?? Number(word);
      if (Number.isNaN(card)) {
        if (!BETWEEN.has(word)) break;
        if (word === 'higher') for (let next = last; next <= 10; next++) cards.add(next);
        continue;
      }
      const from = words[at - 1] === 'through' ? last : card;
      for (let next = from; next <= card; next++) cards.add(next);
      last = card;
    }
  }
  return [...cards].sort((a, b) => a - b);
}

/** Long enough for one thought. */
const MOST_WORDS = 14;

/** Everything that's ever on the screen in a step, each by itself. */
export function textsIn(step: StepScript): string[] {
  switch (step.ask) {
    case undefined:
      return [step.say];
    case 'play':
      return [step.say, step.wrong, step.then];
    case 'pick':
      // What's said about all but the last one has a few words more.
      return [
        step.say,
        ...step.picks.map(({ say }) => (step.all ? `${say} ${AND_THE_OTHER}` : say)),
      ];
    case 'each card':
      return [step.say, ...Object.values(step.wrong), step.then];
    case 'count':
    case 'true count':
    case 'decks left':
      return [step.say, step.wrong, step.then];
    case 'lever':
      return [step.say, step.then];
    case 'bet':
      return [step.say, ...(step.low ? [step.low] : []), step.high, step.then];
  }
}

export function sentencesIn(text: string): string[] {
  return text
    .replace(/\b(Mr|Mrs|Ms|Dr|St)\./g, '$1')
    .split(/(?<=[.!?…][”’)]*)\s+/)
    .filter(Boolean);
}

export function wordsIn(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Every published chart, for one to six decks and both kinds of dealer, and the one that's taught. */
const CHARTS: readonly { name: string; chart: Chart }[] = [
  { name: 'the taught chart', chart: TAUGHT_CHART },
  ...([1, 2, 4, 6] as const).flatMap((decks) =>
    [true, false].map((dealerHitsSoft17) => ({
      name: `${decks} decks, ${dealerHitsSoft17 ? 'H17' : 'S17'}`,
      chart: exactChart({ ...LAS_VEGAS, decks, dealerHitsSoft17 }),
    })),
  ),
];

/**
 * Where a rule isn't so: which hand, against what, and in which chart. One that only holds from a
 * count on, or below it, is held against the count-based plays at every count there can be.
 */
export function notSo(rule: Rule): string[] {
  const { hands, against, play, from, below } = rule;
  const [kind, totals] = hands.split(' ') as [keyof Chart, string];
  if (from !== undefined || below !== undefined) return notSoByCount(rule);
  return range(totals).flatMap((total) =>
    range(against).flatMap((dealer) =>
      CHARTS.flatMap(({ name, chart }) =>
        [true, false].flatMap((das) => {
          const says = playIn(chart, kind, total, dealer, das);
          const isSo = play.startsWith('not ') ? play !== `not ${says}` : play === says;
          return isSo ? [] : [`${says} with ${kind} ${total} against ${dealer} (${name})`];
        }),
      ),
    ),
  );
}

/** More than a true count ever gets to, either way. */
const FURTHEST = 78;

function notSoByCount({ hands, against, play, from, below }: Rule): string[] {
  const [kind, totals] = hands.split(' ') as [keyof Chart, string];
  const counts = range(`0-${2 * FURTHEST}`)
    .map((step) => step - FURTHEST)
    .filter((count) => count >= (from ?? -FURTHEST) && count < (below ?? Infinity));
  return range(totals).flatMap((total) =>
    range(against).flatMap((dealer) => {
      const first = counts.find((count) => {
        const byCount = kind === 'hard' ? countPlayFor(total, dealer) : undefined;
        const stands = byCount !== undefined && count >= byCount.from;
        const says = stands ? 'stand' : playIn(TAUGHT_CHART, kind, total, dealer, false);
        return play.startsWith('not ') ? play === `not ${says}` : play !== says;
      });
      return first === undefined ? [] : [`not with ${hands} against ${dealer} at a true ${first}`];
    }),
  );
}

/** `'2-6'` is 2, 3, 4, 5 and 6. */
export function range(text: string): number[] {
  const [from, to = from] = text.split('-').map(Number) as [number, number?];
  return Array.from({ length: to - from + 1 }, (_, step) => from + step);
}

/** What a chart says about a hand of two cards. */
function playIn(
  chart: Chart,
  kind: keyof Chart,
  total: number,
  dealer: number,
  das: boolean,
): Play {
  const cell = chart[kind][total]?.[dealer - 2];
  if (cell === 'P' || (cell === 'Ph' && das)) return 'split';
  if (cell === 'S') return 'stand';
  if (cell === 'H') return 'hit';
  if (cell === 'Dh' || cell === 'Ds') return 'double';
  // A pair that isn't split is played as what it adds up to.
  return playIn(chart, 'hard', 2 * total, dealer, das);
}
