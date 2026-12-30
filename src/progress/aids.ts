/** Help on the table that goes away as the player improves, in the order it's introduced. */
export const AIDS = [
  'card values',
  'running count',
  'true count',
  'bet advice',
  'play advice',
] as const;
export type Aid = (typeof AIDS)[number];

export const AID_SETTINGS = ['always', 'on request', 'gone'] as const;
export type AidSetting = (typeof AID_SETTINGS)[number];

/** Each is set on its own. */
export type Aids = Readonly<Record<Aid, AidSetting>>;

/** Which aids there are, and which were asked for. Plain data, to be saved with the table. */
export interface Help {
  aids: Aids;
  /** Asked for since the player's last move. These stay until the next one. */
  asked: Aid[];
}

export function newHelp(aids: Aids): Help {
  return { aids, asked: [] };
}

/** The aids are set another way from here on. One that's gone has to be asked for again later. */
export function changeAids(help: Help, aids: Aids): void {
  help.aids = aids;
  help.asked = help.asked.filter((aid) => aids[aid] !== 'gone');
}

/** Whether an aid is on the screen now. While the count is being checked, none of them is. */
export function isShown({ aids, asked }: Help, aid: Aid, checking: boolean): boolean {
  if (checking || aids[aid] === 'gone') return false;
  return aids[aid] === 'always' || asked.includes(aid);
}

/** Whether there's something to ask for: it's there on request, and not on the screen already. */
export function canAskFor(help: Help, aid: Aid, checking: boolean): boolean {
  return !checking && help.aids[aid] === 'on request' && !help.asked.includes(aid);
}

/**
 * Asks for an aid. It then stays until the player's next move. Says whether that was possible,
 * because every request costs something on the report card, and one that did nothing shouldn't.
 */
export function askFor(help: Help, aid: Aid, checking: boolean): boolean {
  if (!canAskFor(help, aid, checking)) return false;
  help.asked.push(aid);
  return true;
}

/** The player made a move, or the count is about to be checked, so what was asked for goes away. */
export function putAway(help: Help): void {
  help.asked = [];
}
