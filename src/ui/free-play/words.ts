import { blackjackWins, type Cents } from '../../engine/money.ts';
import type { Rules } from '../../engine/rules.ts';
import {
  CHIPS_TO_BEGIN,
  judgedBy,
  rulesOf,
  type RulesFrom,
  type Share,
  type TableChoice,
} from '../../progress/free-play.ts';
import { sixToFiveCosts } from '../../progress/six-to-five.ts';
import { amountText, signed } from '../../table/words.ts';
import { percent } from '../levels/words.ts';
import { allRules } from '../levels/rules.ts';

/**
 * Everything that's said about a table of the player's own. Two short sentences at the most in one
 * place, and none of it gives the player a gender.
 */

export const RULES_NAMES: Readonly<Record<RulesFrom, string>> = {
  'hot springs': 'Hot Springs',
  reno: 'Reno',
  'las vegas': 'Las Vegas',
  own: 'My own',
};

const DECKS = { 1: 'one deck', 2: 'two decks', 4: 'four decks', 6: 'six decks' } as const;
const OTHERS = ['nobody else', 'one other', 'two others', 'three others', 'four others'];

/**
 * The whole table in a line, so that it's clear what the button leads to. Whatever somebody has at
 * another table, they don't take along.
 */
export function summaryText(choice: TableChoice, waiting: Waiting | null = null): string {
  const { decks, others, rulesFrom, smallestBet } = choice;
  const whose = rulesFrom === 'own' ? 'Your own rules' : `${RULES_NAMES[rulesFrom]} rules`;
  const chips = amountText(CHIPS_TO_BEGIN * smallestBet);
  const left = waiting?.cash === null ? 'what you have' : `the ${amountText(waiting?.cash ?? 0)}`;
  const stays = waiting && waiting.cash !== 0 ? `, and ${left} at your last table stays there` : '';
  return `${whose}, ${DECKS[decks]}, ${OTHERS[others]} at the table. You start with ${chips}${stays}.`;
}

/** What 6 to 5 costs, in dollars, or null at a table that pays 3 to 2. */
export function costText(choice: TableChoice): string | null {
  const { blackjackPays, decks } = rulesOf(choice);
  if (blackjackPays === '3-to-2') return null;
  const { smallestBet } = choice;
  const pays = (what: Rules['blackjackPays']) => amountText(blackjackWins(smallestBet, what));
  const cost = Math.round((sixToFiveCosts(decks) * smallestBet) / 100) * 100;
  return `A blackjack on ${amountText(smallestBet)} pays ${pays('6-to-5')} instead of ${pays('3-to-2')}. Over 100 hands that’s about ${amountText(cost)} less for you, and more if you bet more.`;
}

/** What to know about the pit boss at this table, before sitting down. */
export function watchingText(choice: TableChoice): string {
  const { decks, blackjackPays } = rulesOf(choice);
  // At 6 to 5 good counts are rare, so right bets hardly ever jump there.
  if (decks === 1 && blackjackPays === '3-to-2') {
    return 'With one deck, right bets jump often, and that can get you thrown out. A tip or a drink helps';
  }
  return 'More than doubling your bet, again and again, gets you thrown out. You keep your chips';
}

/** What a good count is here, for whoever wants to bet by it. */
export function goodCountText(choice: TableChoice): string {
  const { by, steps } = judgedBy(choice).betTable;
  return `At this table, bet more from a ${by} count of ${signed(steps[1]!.from)}`;
}

/** The rules of the house, a line each. */
export function rulesText(choice: TableChoice): string[] {
  const rules = rulesOf(choice);
  return allRules({ rules, smallestBet: choice.smallestBet, money: 'dollars' });
}

/** Such as "90% of 20", so that nobody takes two right answers for skill. */
export function shareText({ right, asked }: Share): string {
  return asked === 0 ? 'None yet' : `${percent(right / asked)} of ${asked}`;
}

export function wonText(won: Cents): string {
  if (won === 0) return 'Even';
  return `${won > 0 ? '+' : '−'}${amountText(Math.abs(won))}`;
}

/** When the browser has no room, or no wish, to keep the table. */
export const TABLE_NOT_KEPT =
  'This browser isn’t keeping your table. If you close the page, it’s gone, and so are your results.';

/** Before the numbers are cleared. */
export const CLEARING = {
  name: 'Clear these results',
  loses: 'All of them go back to nothing. Your table stays as it is.',
  yes: 'Yes, clear them',
  no: 'No, keep them',
};

export const ABOUT_HELP = 'An answer that had help on the table is counted apart.';
export const ABOUT_NUMBERS = `${ABOUT_HELP} A visit begins when you pick a table, and lasts until you pick another.`;

/** Whoever comes from Hot Springs has learned never to insure, and is marked wrong for it here. */
export const ABOUT_PLAYS =
  'Here the count decides on insurance and four other plays. The Story teaches them at level 8.';

/** What's still at the table from the last time. */
export interface Waiting {
  /** Null in the middle of a hand. */
  cash: Cents | null;
  /** They've walked away from it, or were thrown out, and haven't gone on to the next one yet. */
  isOver: boolean;
}

/**
 * For somebody who can go back to a table, with what they have there. Another one means new chips,
 * whatever they've won, and nobody should only find that out once they've sat down.
 */
export function backText({ smallestBet }: TableChoice, { cash, isOver }: Waiting): string {
  const there = isOver ? 'You’ve left your last table' : 'Your table is still there';
  const how = cash === null ? 'in the middle of a hand' : `with ${amountText(cash)}`;
  return `${there}, ${how}. Another one starts with ${amountText(CHIPS_TO_BEGIN * smallestBet)}.`;
}

/** Once somebody has left a table: on to one just like it, or to pick a different one. */
export const NEXT_TABLES = {
  same: 'Another table like this',
  other: 'Pick another table',
  note: 'At a table like this one you go on with your chips.',
};

/** Before sitting down at another table. */
export const LEAVES_A_BET =
  'You’re in the middle of a hand at your last table. If you leave it, what you’ve bet stays there.';
export const PLAYED_OUT =
  'The last hand at your table is still being played. It counts the way it ends, but you won’t see it.';

export const DAMAGED =
  'Your last table was damaged and can’t be read. Your results begin again, too.';
export const NEWER =
  'Your table was saved by a newer version of this page. Reload the page to get back to it.';
export const OVER_A_NEWER_ONE =
  'There’s a table here that this page can’t read. A new one takes its place, and its results too.';
