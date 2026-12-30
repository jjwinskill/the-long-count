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
  'card values': 'What each card counts, written on it',
  'running count': 'All the cards so far, added up',
  'true count': 'That, divided by the decks left',
  'bet advice': 'How much to bet at this count',
  'play advice': 'The best play for your hand',
};

export const SETTING_NAMES = { always: 'Always', 'on request': 'Ask', gone: 'Off' } as const;

export const ASK_NAMES: Readonly<Record<Asks, string>> = {
  never: 'Never',
  'every hand': 'Every hand',
  'every other hand': 'Every other',
  'now and then': 'Surprise',
};
