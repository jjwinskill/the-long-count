import type { Refusal } from '../../engine/why-not.ts';
import type { Play } from '../../engine/events.ts';
import type { Cents } from '../../engine/money.ts';
import type { Rules } from '../../engine/rules.ts';
import type { Aid } from '../../progress/aids.ts';
import type { PlayAdvice } from '../../progress/advice.ts';
import type { Question, Strip, Verdict } from '../../progress/count-check.ts';
import type { Money } from '../../progress/levels.ts';
import { signed } from '../../table/words.ts';

export const PLAY_NAMES: Readonly<Record<Play, string>> = {
  hit: 'Hit',
  stand: 'Stand',
  double: 'Double',
  split: 'Split',
};

export const PLAY_DETAILS: Readonly<Record<Play, string>> = {
  hit: 'Take one more card.',
  stand: 'Take no more cards.',
  double: 'Double your bet for exactly one more card.',
  split: 'Make two hands of a pair, each with your bet on it.',
};

/** Why the table won't allow something, for the player. */
export function whyNotText(refusal: Refusal): string {
  const words: Partial<Record<Refusal, string>> = {
    'not-enough-cash': 'You don’t have enough cash.',
    'only-on-two-cards': 'Only with your first two cards.',
    'not-after-a-split': 'No doubling after a split here.',
    'only-on-10-or-11': 'Here you can only double on 10 or 11.',
    'not-a-pair': 'Only a pair can be split.',
    'no-more-splits': 'Four hands is the most.',
  };
  return words[refusal] ?? 'Not right now.';
}

/** What a request for an aid costs at a level. */
export const ASKING_COSTS = 'Counts as much as a wrong answer.';

/** An aid that was always there until now, for as long as the next hand hasn't been dealt. */
export function newsText({ nowOnRequest }: { nowOnRequest: readonly Aid[] }): string | null {
  if (nowOnRequest.length === 0) return null;
  const [names, are, them] =
    nowOnRequest.length > 1
      ? [nowOnRequest.join(' and '), 'are', 'them']
      : [nowOnRequest[0], 'is', 'it'];
  return `The ${names} ${are} hidden now. You can ask for ${them}, and each time counts as a wrong answer.`;
}

/** What a chip is called where they aren't chips. */
const pieceOf = (money: Money | undefined) => (money === 'matchsticks' ? 'matchstick' : 'chip');

/** Why there's nothing to deal yet. */
export const nothingBet = (money: Money | undefined) => `Put a ${pieceOf(money)} down first.`;

/**
 * How to begin, for somebody who has just sat down. The lessons put every bet down for them, and
 * nothing about a chip says that it's a button. After the first hand they know.
 */
export function hintToBet(
  { step, bet, lastBet }: { step: string; bet: number; lastBet: number },
  money: Money | undefined,
  isPhone: boolean,
): string | null {
  if (step !== 'bet' || lastBet > 0) return null;
  if (bet > 0) return isPhone ? 'More of them, or Deal.' : 'Add another, or deal.';
  return isPhone
    ? `Tap a ${pieceOf(money)} to bet.`
    : `To bet, click a ${pieceOf(money)} or press 1.`;
}

export function questionText(question: Question): string {
  switch (question) {
    case 'running count':
      return 'What’s the running count?';
    case 'true count':
      return 'What’s the true count?';
    case 'decks left':
      return 'How many decks are left?';
  }
}

/** A number as it's shown in a check: +3, −2, or 1½ for decks. */
export function answerText(question: Question, answer: number): string {
  if (question !== 'decks left') return signed(answer);
  const whole = Math.floor(answer);
  if (Number.isInteger(answer)) return String(whole);
  return `${whole || ''}½`;
}

/**
 * What the player typed as a number, or null when it isn't one that could be an answer: whole
 * numbers for a count, and halves for decks.
 */
export function typedAnswer(typed: string, { low, step }: Strip): number | null {
  const plain = typed
    .trim()
    .replace(/[−–]/, '-')
    .replace(/^\+/, '')
    .replace(/,(?=[05]$)/, '.')
    .replace(/^(-?\d*)\s*½$/, '$1.5');
  if (!/^-?(\d+(\.\d+)?|\.\d+)$/.test(plain)) return null;
  const answer = Number(plain);
  if (!Number.isInteger(answer / step) || (low === 0 && answer < 0)) return null;
  return answer === 0 ? 0 : answer;
}

/** How a check came out, in one or two short sentences. */
export function verdictText(verdict: Verdict, decks: Rules['decks']): string {
  const { question, grade, division } = verdict;
  const said = (answer: number) => answerText(question, answer);
  const best = said(grade.best);
  if (grade.right) {
    if (grade.answer === grade.best) return `Right. It’s ${best}.`;
    return `Right. We’d say ${best}, and ${said(grade.answer)} is fair too.`;
  }
  const parts = [`It’s ${best}, and you said ${said(grade.answer)}.`];
  if (division) {
    const { running, decksLeft } = division;
    const isEven = Number.isInteger(running / decksLeft);
    const by = decksText(decksLeft);
    if (grade.answer === running) {
      // The usual slip. The cards below end on that very number, so it has to have its name.
      parts[0] = `It’s ${best}, and ${signed(running)} is the running count.`;
      parts.push(isEven ? `Divide it by ${by}.` : `Divide it by ${by}, and round down.`);
    } else {
      const sum = `The running count is ${signed(running)}, divided by ${by}`;
      parts.push(isEven ? `${sum}.` : `${sum}, rounded down.`);
    }
  }
  if (question === 'decks left') {
    const inTray = decks - grade.best;
    parts.push(
      inTray > 0
        ? `The tray holds about ${said(inTray)} ${decksWord(inTray)} of the ${decks}.`
        : 'The tray holds hardly any cards yet.',
    );
  }
  return [...parts, fine(verdict)].filter(Boolean).join(' ');
}

/** Three right counts in a row, or six, or nine. It says who, so that nobody wonders why. */
export const fasterText = (dealer: string, isFull: boolean) =>
  isFull ? `${dealer} deals at casino speed now.` : `${dealer} deals faster now.`;

/** After a wrong count that takes some of that back. No more than that, because it's no punishment. */
export const slowerText = (dealer: string) => `${dealer} deals a little slower now.`;

/** What else would have been right, if anything. */
function fine({ question, rightAnswers }: Verdict): string {
  const [low, high] = [rightAnswers[0]!, rightAnswers.at(-1)!];
  if (low === high) return '';
  const [from, to] = [low, high].map((answer) => answerText(question, answer));
  return high - low > 1 ? `Anything from ${from} to ${to} was fine.` : `${from} or ${to} was fine.`;
}

function decksWord(decks: number): string {
  return decks > 1 ? 'decks' : 'deck';
}

/** "1½ decks", and "½ deck" for the last of them. */
export const decksText = (decks: number) =>
  `${answerText('decks left', decks)} ${decksWord(decks)}`;

/** The play, and the other one if that's just as right. */
export function adviceText({ best, alsoRight }: PlayAdvice): string {
  return [best, ...alsoRight].map((play) => PLAY_NAMES[play]).join(' or ');
}

/** The chips on offer: the biggest that isn't more than the smallest bet, and the next ones up. */
export function chipsToBetWith(
  chips: readonly Cents[],
  smallestBet: Cents,
  count: number,
): Cents[] {
  const upward = chips.toSorted((one, other) => one - other);
  const first = upward.findLastIndex((chip) => chip <= smallestBet);
  return upward.slice(Math.max(0, first), Math.max(0, first) + count);
}
