import { act } from '../engine/act.ts';
import { decksOf, RANKS, type Card, type Suit } from '../engine/card.ts';
import type { TableEvent } from '../engine/events.ts';
import { look, type TableView } from '../engine/look.ts';
import { dollars } from '../engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO, type Rules } from '../engine/rules.ts';
import { seededRandom, shuffle } from '../engine/shuffle.ts';
import { openTable, SEATS, type Table } from '../engine/table.ts';
import type { Action } from '../engine/why-not.ts';
import { PACES, type Pace } from '../table/pace.ts';

/**
 * A table with chosen cards, asked for in the page's address. For tests, screenshots, and looking
 * into a problem somebody saw. docs/development.md lists what can be asked for.
 */
export interface Situation {
  rules: Rules;
  /** The table before the first card, and everything that happens after that. */
  before: TableView;
  events: TableEvent[];
  table: Table;
  pace: Pace;
  reduceMotion: boolean | null;
  /** Skip to the end, with nothing moving. */
  still: boolean;
  /** Outline where the controls will go. */
  areas: boolean;
}

const TOWNS: Readonly<Record<string, Rules>> = {
  'hot-springs': HOT_SPRINGS,
  reno: RENO,
  'las-vegas': LAS_VEGAS,
};

const LETTERS: Readonly<Record<string, Suit>> = { s: '♠', h: '♥', d: '♦', c: '♣' };

/** The situation an address asks for, or null when it doesn't ask for one. */
export function situationFrom(search: string): Situation | null {
  const asked = new URLSearchParams(search);
  const hands = asked.get('hands');
  if (hands === null) return null;

  const town = asked.get('town') ?? 'reno';
  const rules = { ...oneOf(TOWNS, town), ...decksIn(asked) };
  // An empty seat's bet can be left empty too, so the places have to stay as they are.
  const bets = (asked.get('bets') ?? '').split(',').map(Number);
  const players = hands
    .split(',')
    .slice(0, SEATS)
    .map((cards, seat) => ({ seat, cards: wordsIn(cards), bet: dollars(bets[seat] || 25) }))
    .filter(({ cards }) => cards.length > 0);
  if (players.some(({ cards }) => cards.length !== 2))
    throw new Error('A hand starts with two cards.');
  const [shows = '10', faceDown = '10'] = wordsIn(asked.get('dealer') ?? '');
  const wanted = [
    ...players.map(({ cards }) => cards[0]!),
    shows,
    ...players.map(({ cards }) => cards[1]!),
    faceDown,
    ...wordsIn(asked.get('next') ?? ''),
  ];

  const discards = Number(asked.get('discards') ?? 1);
  const table = openTable(rules, dollars(1));
  must(table, { type: 'shuffle', shoe: stack(rules.decks, wanted, discards) });
  // As if that many cards had been played already.
  table.next = discards;
  table.discards = discards;
  table.cutAt = Math.max(table.cutAt, discards + 1);
  for (const { seat } of players) must(table, { type: 'sit', seat, cash: dollars(1_000_000) });
  const before = look(table);

  const events: TableEvent[] = [];
  for (const { seat, bet } of players) must(table, { type: 'bet', seat, bet }, events);
  must(table, { type: 'deal' }, events);
  for (const play of listOf(asked.get('plays'))) {
    must(table, actionFor(play, table.turn?.seat ?? SEATS), events);
  }

  // The results stay on the table, unless clearing it away is what somebody wants to see.
  if (!asked.has('clear') && events.at(-1)?.type === 'round-over') events.pop();

  const pace = PACES.find((known) => known === asked.get('pace')) ?? 'full';
  const motion = asked.get('motion');
  return {
    rules,
    before,
    events,
    table,
    pace,
    reduceMotion: motion === null ? null : motion === 'reduced',
    still: asked.has('still'),
    areas: asked.has('areas'),
  };
}

function actionFor(play: string, seat: number): Action {
  switch (play) {
    case 'hit':
    case 'stand':
    case 'double':
    case 'split':
      return { type: play, seat };
    case 'insure':
    case 'decline':
      return { type: 'insure', seat, take: play === 'insure' };
    default:
      throw new Error(`"${play}" isn't something a player can do.`);
  }
}

function must(table: Table, action: Action, events?: TableEvent[]): void {
  const refusal = act(table, action, events);
  if (refusal) throw new Error(`The table refused to ${action.type}: ${refusal}.`);
}

/** A shuffled shoe, with the wanted cards right after the ones that have been played. */
function stack(decks: Rules['decks'], wanted: readonly string[], played: number): Card[] {
  const rest = shuffle(decksOf(decks), seededRandom(1964));
  const cards = wanted.map((word) => {
    const [, rank, letter] = /^(\w+?)([shdc])?$/.exec(word) ?? [];
    if (!RANKS.some((known) => known === rank)) throw new Error(`"${word}" isn't a card.`);
    const suit = letter && LETTERS[letter];
    const at = rest.findIndex((card) => card.rank === rank && (!suit || card.suit === suit));
    const [card] = at < 0 ? [] : rest.splice(at, 1);
    if (!card) throw new Error(`There aren't that many of ${word} in the shoe.`);
    return card;
  });
  if (!Number.isInteger(played) || played < 1 || played > rest.length) {
    throw new Error(`${played} cards can't have been played.`);
  }
  return [...rest.slice(0, played), ...cards, ...rest.slice(played)];
}

function decksIn(asked: URLSearchParams): Partial<Rules> {
  const decks = asked.get('decks');
  if (decks === null) return {};
  return { decks: oneOf<Rules['decks']>({ 1: 1, 2: 2, 4: 4, 6: 6 }, decks) };
}

function oneOf<T>(choices: Readonly<Record<string, T>>, name: string): T {
  const choice = choices[name];
  if (choice === undefined)
    throw new Error(`"${name}" isn't one of ${Object.keys(choices).join(', ')}.`);
  return choice;
}

function listOf(text: string | null): string[] {
  return (text ?? '').split(',').filter(Boolean);
}

function wordsIn(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}
