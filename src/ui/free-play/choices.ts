import type { Aid } from '../../progress/aids.ts';
import type { Asks } from '../../progress/free-play.ts';

/** What the choices are called, on the screen where a table is picked and behind the settings button. */

export const AID_NAMES: Readonly<Record<Aid, string>> = {
  'card values': 'Card values',
  'running count': 'Running count',
  'true count': 'True count',
  'bet advice': 'Bet advice',
  'play advice': 'Play advice',
};

export const AIDS_ABOUT: Readonly<Record<Aid, string>> = {
  'card values': 'What each card adds to the count',
  'running count': 'Low cards +1, high ones −1. A high count is good for you',
  'true count': 'The running count divided by the decks left, rounded down',
  'bet advice': 'How much to bet at this count',
  'play advice': 'What to do with a hand. A few plays go by the count',
};

export const SETTING_NAMES = {
  always: 'Always',
  'on request': 'When I ask',
  gone: 'Off',
} as const;

export const ASK_NAMES: Readonly<Record<Asks, string>> = {
  never: 'Never',
  'every hand': 'Every hand',
  'every other hand': 'Every other hand',
  'now and then': 'At random',
};
