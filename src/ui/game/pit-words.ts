import { amountText, moneyText } from '../../table/words.ts';
import type { Cents } from '../../engine/money.ts';
import type { Lever, Reason, Stage } from '../../heat/heat.ts';
import type { Money } from '../../progress/levels.ts';

/**
 * Everything that's said about the pit boss, and everything they and the others say. None of it
 * gives a number, and none of it knows anything about the count. `{boss}` is their name. Nothing
 * here may give the player a gender, and `pit-words.test.ts` reads all of it.
 */

export const BOSSES = ['dub', 'gus', 'pruitt'] as const;
export type Boss = (typeof BOSSES)[number];

export const BOSS_NAMES: Readonly<Record<Boss, string>> = {
  dub: 'Dub',
  gus: 'Gus',
  pruitt: 'Mr. Pruitt',
};

/** What the pit boss does on coming to a stage from below, while staying, and on going back to it. */
interface StageWords {
  comes: string;
  stays: string;
  back: string;
}

export const STAGE_WORDS: Readonly<Record<Boss, Readonly<Record<Stage, StageWords>>>> = {
  gus: {
    elsewhere: {
      comes: '{boss} is watching another table.',
      stays: '{boss} is watching another table.',
      back: '{boss} goes back to his coffee.',
    },
    glancing: {
      comes: '{boss} looks over.',
      stays: '{boss} keeps looking over.',
      back: '{boss} walks off, still looking.',
    },
    closer: {
      comes: '{boss} is walking this way.',
      stays: '{boss} is close enough to hear you.',
      back: '{boss} takes a step back.',
    },
    'at the table': {
      comes: '{boss} is standing at your table.',
      stays: '{boss} hasn’t moved. Or blinked.',
      back: '{boss} hangs up. He’s staying, though.',
    },
    'on the phone': {
      comes: '{boss} picks up the phone. Small bets won’t help now.',
      stays: '{boss} is describing you. Small bets won’t help now.',
      back: '{boss} is describing you. Small bets won’t help now.',
    },
  },
  dub: {
    elsewhere: {
      comes: '{boss} is telling a joke at another table.',
      stays: '{boss} is telling a joke at another table.',
      back: '{boss} goes off to tell a joke.',
    },
    glancing: {
      comes: '{boss} winks at you.',
      stays: '{boss} winks again.',
      back: '{boss} wanders off, still smiling.',
    },
    closer: {
      comes: '{boss} strolls over, all smiles.',
      stays: '{boss} is close enough to smell your drink.',
      back: '{boss} gives you a little more room.',
    },
    'at the table': {
      comes: '{boss} leans on your table. “Having fun?”',
      stays: '{boss} is still here. Still smiling.',
      back: '{boss} hangs up. “Wrong number.”',
    },
    'on the phone': {
      comes: '{boss} picks up the phone. Small bets won’t help now.',
      stays: '{boss} is spelling it out. Small bets won’t help now.',
      back: '{boss} is spelling it out. Small bets won’t help now.',
    },
  },
  pruitt: {
    elsewhere: {
      comes: '{boss} is watching another table.',
      stays: '{boss} is watching another table.',
      back: '{boss} watches somebody else.',
    },
    glancing: {
      comes: '{boss} looks up from his notes.',
      stays: '{boss} is looking at you. Politely.',
      back: '{boss} steps away, still looking.',
    },
    closer: {
      comes: '{boss} is one table closer.',
      stays: '{boss} is close enough to price your shoes.',
      back: '{boss} moves one table back.',
    },
    'at the table': {
      comes: '{boss} is at your table, writing.',
      stays: '{boss} turns a page.',
      back: '{boss} hangs up and makes a note.',
    },
    'on the phone': {
      comes: '{boss} asks for a phone. Small bets won’t help now.',
      stays: '{boss} reads out his notes. Small bets won’t help now.',
      back: '{boss} reads out his notes. Small bets won’t help now.',
    },
  },
};

/** While the call is nearly over. This has to be clear, so it's the same everywhere. */
const NEARLY_OUT = 'One more hand and you’re out. {levers}, now.';
const LAST_HAND = 'This is your last hand here.';
/** The quickest ones first. */
const AT_THE_END: readonly [Lever, string][] = [
  ['tip', 'tip'],
  ['drink', 'drink'],
  ['sit out', 'sit out'],
  ['walk away', 'walk'],
];

/** What happened just before. A drink or a tip that comes too often says so. */
export type Happened =
  | Reason
  | 'jump again'
  | Exclude<Lever, 'walk away'>
  | 'tip again'
  | 'drink again'
  | 'one more hand'
  | 'shuffle';

export const HAPPENED_WORDS: Readonly<Record<Happened, string>> = {
  jump: 'That was a big jump.',
  'jump again': 'Another big jump.',
  winning: 'You’ve been lucky a while.',
  leaving: 'You never stay for long.',
  known: '“Welcome back.”',
  'sit out': 'You sit this one out.',
  tip: 'The dealer vouches for you.',
  'tip again': 'The dealer vouches again, more quietly.',
  drink: 'Here’s your drink, and a stranger.',
  'drink again': 'Another one. The last is still full.',
  'one more hand': 'That bought you a hand.',
  shuffle: '{boss} nods. The dealer shuffles early.',
};

export interface PitNow {
  boss: Boss;
  stage: Stage;
  /** Whether the pit boss has just come to this stage or gone back to it. */
  moved: 'closer' | 'back' | null;
  /** The player will be out after one more hand, or after the one that's being played. */
  nearlyOut: 'one more hand' | 'this hand' | null;
  happened: Happened | null;
  /** What would keep the player in, if it's nearly over. */
  levers: readonly Lever[];
}

/** These say enough by themselves, unless the pit boss moves. After a jump they'll want to know. */
const SAYS_ENOUGH: ReadonlySet<Happened | null> = new Set<Happened>([
  'winning',
  'leaving',
  'sit out',
  'tip',
  'tip again',
  'drink',
  'drink again',
  'one more hand',
  'shuffle',
]);

/** What there is to see and hear from the pit, in one to three short sentences. */
export function pitText({ boss, stage, moved, nearlyOut, happened, levers }: PitNow): string {
  const { comes, stays, back } = STAGE_WORDS[boss][stage];
  const parts: string[] = [];
  // Nothing else matters by then.
  if (nearlyOut === 'this hand') {
    if (happened?.startsWith('jump')) parts.push(HAPPENED_WORDS[happened]);
    parts.push(LAST_HAND);
  } else if (nearlyOut) parts.push(NEARLY_OUT.replace('{levers}', whatToDo(levers)));
  else {
    if (happened) parts.push(HAPPENED_WORDS[happened]);
    if (moved) parts.push(moved === 'closer' ? comes : back);
    else if (!SAYS_ENOUGH.has(happened)) parts.push(stays);
    // They'll want to know whether it was worth it.
    else if (stage === 'on the phone') parts.push('{boss} is still on the phone.');
    else if (happened === 'tip' || happened === 'drink') parts.push('That helps a little.');
  }
  return parts.join(' ').replaceAll('{boss}', BOSS_NAMES[boss]);
}

/** "Tip, drink, sit out or walk", with whatever still helps. Walking away always does. */
function whatToDo(levers: readonly Lever[]): string {
  const names = AT_THE_END.filter(([lever]) => levers.includes(lever)).map(([, name]) => name);
  const last = names.pop() ?? '';
  const words = names.length > 0 ? `${names.join(', ')} or ${last}` : last;
  return words[0]!.toUpperCase() + words.slice(1);
}

/** Said by itself, because the words beside the picture may have something more urgent to say. */
export function shuffleText(boss: Boss): string {
  return HAPPENED_WORDS.shuffle.replaceAll('{boss}', BOSS_NAMES[boss]);
}

/** Said by the stranger who comes with a drink. It's meant to get in the way of counting. */
export const CHATTER = [
  'I’ve got five kids. No, six. One’s new.',
  'We drove nine hours. Or was it eleven?',
  'What’s seventeen and eight? I’m no good at this.',
  'My room’s 412. Or 214. Do you remember?',
  'I’ve been coming here thirteen years. Fourteen in June.',
  'You ever been to Fresno? Don’t.',
  'If you have a three, a four and a two, what’s that?',
  'Somebody told me there’s a trick to this.',
  'Two, four, six, eight. What comes after eight?',
  'Ten bucks says I’m asleep by nine.',
  'My cousin had a system. My cousin has a bus pass now.',
  'Did you say something? I thought you said seven.',
  'I always bet my birthday. The sixteenth. Of something.',
  'They gave me two umbrellas. You want one?',
  'How many cards are in that thing, anyway?',
  'I tried counting sheep. I can’t get past twelve.',
  'Three dollars for a steak. Three! With a potato.',
  'Five, six, pick up sticks. Is that how it goes?',
] as const;

export const LEVER_NAMES: Readonly<Record<Lever, string>> = {
  'walk away': 'Walk away',
  'sit out': 'Sit out',
  tip: 'Tip',
  drink: 'Drink',
};

/** What each one does, and what it costs. */
export const LEVER_DETAILS: Readonly<Record<Lever, string>> = {
  'walk away': 'Leave with your cash. You lose this shoe.',
  'sit out': 'Cools things. Less each time. Keep counting.',
  tip: 'Cools things at once. Much less each time.',
  drink: 'Cools things for four hands. A stranger talks.',
};

/** For somebody on a phone, who can't point at a button to read that. */
export const HOLD_TO_READ = 'Hold a button on the left to read about it.';

/** Why one of them can't be used now. */
export type NotNow =
  'between hands' | 'no chips' | 'needs the cash' | 'still has one' | 'play first';

export const NOT_NOW_WORDS: Readonly<Record<NotNow, string>> = {
  'between hands': 'Only between hands.',
  'no chips': 'Take more chips first.',
  'needs the cash': 'You need your last chips to play.',
  'still has one': 'You still have one.',
  'play first': 'The dealer wants a bet from you first.',
};

export const THROWN_OUT_WORDS: Readonly<Record<Boss, string>> = {
  gus: 'Gus hangs up. “You’ve got a good head,” he says. “Take it home.”',
  dub: 'Dub hangs up, holds the door for you himself, and stops smiling.',
  pruitt: 'Mr. Pruitt hangs up. “Your evening here is over,” he says, and closes his notebook.',
};

/** What to do better next time. Winning alone never gets anybody thrown out. */
export const GAVE_YOU_AWAY: Readonly<Record<Reason, string>> = {
  jump: 'What gave you away: your bets jumped. Doubling them and no more is just as right, and never gets you thrown out.',
  leaving: 'What gave you away: you never stayed at a table for long.',
  known: 'They knew you from last time.',
  winning: 'You won for a long time, and he had seen enough.',
};

const WALKED = 'You pick up your chips and walk. Nobody stops you.';
/** Only at a level, which ends at a shuffle. */
const DONE = 'The dealer shuffles, and that’s enough for tonight.';
/** Said the first time, so that nobody has to find out the hard way. */
const LEFT_IN_A_HURRY = {
  'after a shuffle': 'You left right after the shuffle. Do that every time, and people talk.',
  soon: 'You hardly sat down. Do that every time, and people talk.',
};

/** The end of a sitting. The player always keeps their cash. */
export interface Ending {
  how: 'walked' | 'thrown out' | 'done';
  cash: Cents;
  /** Against what they sat down with, or below 0 for a loss. Tips count. */
  won: Cents;
  /** What the pit boss noticed last. */
  reason: Reason | null;
  /** Whether they left sooner than most people do, or right after a shuffle. */
  hurry: 'after a shuffle' | 'soon' | null;
}

export const ENDING_TITLES: Readonly<Record<Ending['how'], string>> = {
  walked: 'You walk away',
  'thrown out': 'You’re out',
  done: 'That’s the night',
};

/** How it ended, what the player leaves with, and what to know for next time if there's anything. */
export function endingText(boss: Boss, ending: Ending, money: Money = 'dollars'): string[] {
  const { how, cash, won, reason, hurry } = ending;
  const cards = won === 0 ? '' : `, ${won > 0 ? 'up' : 'down'} ${moneyText(Math.abs(won), money)}`;
  const has = `${amountText(cash, money)}${cards}.`;
  switch (how) {
    case 'thrown out': {
      const lines = [THROWN_OUT_WORDS[boss], `You keep all of your cash: ${has}`];
      return reason ? [...lines, GAVE_YOU_AWAY[reason]] : lines;
    }
    case 'walked': {
      const lines = [WALKED, `You have ${has}`];
      return hurry ? [...lines, LEFT_IN_A_HURRY[hurry]] : lines;
    }
    case 'done':
      return [DONE, `You have ${has}`];
  }
}
