/**
 * Every recording the game plays, one to a line. They're in public/sounds/, and who made each one
 * is in docs/audio-credits.md.
 *
 * To take one out, delete its line. The others that play at the same moment take over, and if
 * there are none left, that moment is silent. To swap one, change the name of the file.
 */
export const RECORDINGS: readonly Recording[] = [
  { file: 'card-slides-1', plays: 'card slides' },
  { file: 'card-slides-2', plays: 'card slides' },
  { file: 'card-slides-3', plays: 'card slides' },
  { file: 'card-slides-4', plays: 'card slides' },
  { file: 'card-slides-5', plays: 'card slides' },
  { file: 'card-slides-6', plays: 'card slides' },
  { file: 'card-lands-1', plays: 'card lands' },
  { file: 'card-lands-2', plays: 'card lands' },
  { file: 'card-lands-3', plays: 'card lands' },
  { file: 'card-lands-4', plays: 'card lands' },
  { file: 'card-lands-5', plays: 'card lands' },
  { file: 'card-lands-6', plays: 'card lands' },
  { file: 'card-turns-1', plays: 'card turns' },
  { file: 'card-turns-2', plays: 'card turns' },
  { file: 'card-turns-3', plays: 'card turns' },
  { file: 'card-turns-4', plays: 'card turns' },
  { file: 'cards-gathered-1', plays: 'cards gathered' },
  { file: 'cards-gathered-2', plays: 'cards gathered' },
  { file: 'riffle-1', plays: 'riffle' },
  { file: 'riffle-2', plays: 'riffle' },
  { file: 'riffle-3', plays: 'riffle' },
  { file: 'riffle-4', plays: 'riffle' },
  { file: 'deck-down-1', plays: 'deck down' },
  { file: 'deck-down-2', plays: 'deck down' },
  { file: 'deck-down-3', plays: 'deck down' },
  { file: 'chip-lands-1', plays: 'chip lands' },
  { file: 'chip-lands-2', plays: 'chip lands' },
  { file: 'chip-lands-3', plays: 'chip lands' },
  { file: 'chip-lands-4', plays: 'chip lands' },
  { file: 'chip-lands-5', plays: 'chip lands' },
  { file: 'chips-spill-1', plays: 'chips spill' },
  { file: 'chips-spill-2', plays: 'chips spill' },
  { file: 'chips-spill-3', plays: 'chips spill' },
  { file: 'chips-spill-4', plays: 'chips spill' },

  // The background of each place. `loop` is how many seconds go around.
  { file: 'room-kitchen', room: 'kitchen', loop: 20 },
  { file: 'room-club', room: 'club', loop: 17 },
  { file: 'room-street', room: 'street', loop: 22 },
  { file: 'room-reno', room: 'reno', loop: 23 },
  { file: 'room-casino', room: 'casino', loop: 15 },
  { file: 'room-calloways', room: 'calloways', loop: 18 },
  { file: 'room-road', room: 'road', loop: 13 },

  // The tunes. A place with more than one plays them in turn.
  { file: 'music-kitchen', tune: 'double bass' },
  { file: 'music-club', tune: 'swing piano' },
  { file: 'music-reno', tune: 'slow piano' },
  { file: 'music-strip', tune: 'late piano' },
  { file: 'music-calloways', tune: 'last piano' },
];

/** When each sound at the table is heard, for the list at `?sounds`, and how loud it is. */
export const SOUNDS = {
  'card slides': { when: 'A card leaves the shoe', volume: 0.3 },
  'card lands': { when: 'A card lands on the felt', volume: 0.7 },
  'card turns': { when: 'The dealer starts to turn over the face-down card', volume: 0.45 },
  'cards gathered': { when: 'The dealer sweeps up the cards after a round', volume: 0.28 },
  riffle: { when: 'The dealer shuffles. It’s heard twice', volume: 0.35 },
  'deck down': { when: 'The shuffled cards go into the shoe', volume: 0.35 },
  'chip lands': {
    when: 'A bet or a tip goes down, or one more count in a row is right',
    volume: 0.56,
  },
  'chips spill': {
    when: 'Chips are paid out or taken away, or the third count in a row is right',
    volume: 0.32,
  },
} as const satisfies Record<string, { when: string; volume: number }>;
export type SoundName = keyof typeof SOUNDS;

export const ROOMS = {
  kitchen: { when: 'Earl’s kitchen', volume: 0.18 },
  club: { when: 'The club in Hot Springs', volume: 0.16 },
  street: { when: 'Behind the club, and out on the Strip', volume: 0.14 },
  reno: { when: 'The casino in Reno', volume: 0.16 },
  casino: { when: 'At a table on the Las Vegas Strip', volume: 0.15 },
  calloways: { when: 'Calloway’s casino', volume: 0.14 },
  road: { when: 'The drive out of town', volume: 0.17 },
} as const satisfies Record<string, { when: string; volume: number }>;
export type RoomName = keyof typeof ROOMS;

export const TUNES = {
  'double bass': { when: 'The title, Earl’s kitchen, and the drive out of town', volume: 0.14 },
  'swing piano': { when: 'The club in Hot Springs', volume: 0.12 },
  'slow piano': { when: 'The casino in Reno', volume: 0.115 },
  'late piano': { when: 'The Las Vegas Strip', volume: 0.115 },
  'last piano': { when: 'Calloway’s casino', volume: 0.13 },
} as const satisfies Record<string, { when: string; volume: number }>;
export type TuneName = keyof typeof TUNES;

/**
 * What's heard in each place. The names are the ones that scenes use for their pictures, with a
 * table on the Strip added, because the picture of the Strip is the street.
 */
export const PLACES = {
  kitchen: { room: 'kitchen', tune: 'double bass' },
  kitchenInMidMarch: { room: 'kitchen', tune: 'double bass' },
  kitchenInLateMarch: { room: 'kitchen', tune: 'double bass' },
  kitchenInApril: { room: 'kitchen', tune: 'double bass' },
  club: { room: 'club', tune: 'swing piano' },
  alley: { room: 'street', tune: null },
  reno: { room: 'reno', tune: 'slow piano' },
  // Traffic outside, and a piano from somebody else's radio.
  motel: { room: 'street', tune: 'slow piano' },
  strip: { room: 'street', tune: 'late piano' },
  stripCasino: { room: 'casino', tune: 'late piano' },
  calloways: { room: 'calloways', tune: 'last piano' },
  road: { room: 'road', tune: 'double bass' },
  // A black screen is silent, so that whatever happens there is left to the imagination.
  dark: { room: null, tune: null },
} as const satisfies Record<string, { room: RoomName | null; tune: TuneName | null }>;
export type PlaceName = keyof typeof PLACES;

export type Recording = { file: string } & (
  { plays: SoundName } | { room: RoomName; loop: number } | { tune: TuneName }
);

/** The three volumes a player can set. */
export type Kind = 'table' | 'room' | 'music';
