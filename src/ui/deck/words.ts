import type { Standing } from '../../progress/best-time.ts';
import type { DeckResult, DeckRun } from '../../progress/deck-clock.ts';
import type { DeckView } from './deck-game.ts';
import { cardName } from '../lessons/teaching.ts';
import { hiLoValue } from '../../counting/hi-lo.ts';
import { signed } from '../../table/words.ts';

/** Everything that's said around a deck against the clock. */

/**
 * In seconds: what somebody who practices this gets to. It's from Modern Blackjack, page 78, in
 * section 8 of docs/research/counting-math.md, and `words.test.ts` holds the two together.
 */
export const TO_AIM_FOR = 20;

/** "48.3 seconds", or "2 minutes 5.0 seconds". */
export function timeText(tenths: number): string {
  const minutes = Math.floor(tenths / 600);
  const seconds = `${((tenths - 600 * minutes) / 10).toFixed(1)} seconds`;
  return minutes > 0 ? `${minutes} minute${minutes > 1 ? 's' : ''} ${seconds}` : seconds;
}

/** The same where there's hardly any room: "48.3 s", or "2:05.0". */
export function shortTime(tenths: number): string {
  const minutes = Math.floor(tenths / 600);
  const seconds = ((tenths - 600 * minutes) / 10).toFixed(1);
  return minutes > 0 ? `${minutes}:${seconds.padStart(4, '0')}` : `${seconds} s`;
}

export const HOW_IT_GOES =
  'One card at a time, as fast as you can count. I’ll stop you twice on the way, and once before the last card.';

/** What there is to know before the first card. */
export function beforeText(best: number | null): string[] {
  return [
    'The clock starts with your first card. It stands still whenever I ask.',
    `Players learn to do a deck in ${TO_AIM_FOR} seconds.`,
    best === null
      ? 'Get every count right, and you have a time to beat.'
      : `Your best is ${timeText(best)}.`,
  ];
}

/** Somebody looked away, or turned the phone. The clock can't tell what happened in between. */
export const PUT_AWAY = 'You were gone for a moment, so I put that deck away. Here’s a fresh one.';

/** What becomes of the deck while a phone is held upright, and nobody can see it. */
export function waitsText(isPutAway: boolean): string {
  return isPutAway
    ? 'The clock was running, so that deck was put away. A fresh one is waiting.'
    : 'The deck is waiting, and the clock stands still.';
}

export const QUESTIONS: Readonly<Record<NonNullable<DeckRun['asks']>, string>> = {
  'at a stop': 'Stop there. What’s the count?',
  'at the end': 'One card left. What’s the count?',
};

/** After a stop, once the answer has been given. The next card is the way on. */
export function goOnText({ verdict, running }: Pick<DeckView, 'verdict' | 'running'>): string {
  if (!verdict) return '';
  const now = signed(running);
  return verdict.grade.right ? `That’s it, ${now}. Go on.` : `Go on from ${now}.`;
}

/** What the last card was, and that a whole deck comes to zero with it. */
export function lastCardText({ last }: Pick<DeckResult, 'last'>): string {
  const value = hiLoValue(last.rank);
  const name = cardName(last);
  return `The last one is ${name}. It counts ${signed(value)}, so the deck comes to zero.`;
}

/** What the time means. Nobody hears that they were slow, or that they should have done better. */
export function standingText({ standing, result, before }: NonNullable<DeckView['end']>): string {
  const best = before === null ? null : timeText(before);
  const lines: Record<Standing, string> = {
    first: 'Every count was right. That’s your time to beat.',
    best: `Every count was right, and that’s your best. It was ${best}.`,
    same: 'Every count was right, and it’s as fast as your best.',
    slower: `Every count was right. Your best is ${best}.`,
    'not right': `A count was off, so this time isn’t kept.${best ? ` Your best is still ${best}.` : ' With all of them right, it is.'}`,
  };
  const isThere = standing !== 'not right' && result.tenths <= 10 * TO_AIM_FOR;
  return isThere
    ? `${lines[standing]} And that’s as fast as players learn to be.`
    : lines[standing];
}

export const TIME_NOT_KEPT = 'This browser doesn’t keep it, so it’s gone once you close the page.';
