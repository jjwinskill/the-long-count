import { PEOPLE } from './art/people/index.ts';
import type { About } from './script.ts';

/**
 * The player is never given a gender, so this finds every word that would do it. It can't tell who
 * "she" is, so it assumes the worst: unless the line says who the word is about, it's about the
 * player.
 */

type Gender = 'man' | 'woman';

/** Any of these is about a man, whoever's asking. */
const MAN = [
  'he|him|his|himself|males?|manly|manhood|mannish|macho|masculine|virile|unshaven',
  "sirs?|sire|(?:yes|no|yes+|nos)?sir(?:ee)?|siree|mister|mr|messrs|milord|m'lord|esquire|senor|monsieur|signor|hombres?",
  'gents?|guys?|wiseguys?|fell(?:a|er|ow)s?|dudes?|chaps?|blokes?|bub|bubba|buster|macks?|bro|bros|brothers?|lad|lads|laddie|sonny|pops|boyo|cads?',
  '(?:grand|step|god)?(?:sons?|fathers?|dad|dads|daddy|papa|pappy|grandpa|gramps)',
  'uncles?|nephews?|husbands?|hubby|boyfriends?|widowers?|(?:bride)?grooms?|fiance|bachelors?|gigolos?|ladykillers?',
  'princes?|dukes?|bastards?|sonofabitch|sons?ofbitches',
  'beards?|bearded|mo?ustach(?:e|es|ed|io)|whiskers|sideburns|stubble|neckties?|tux|tuxedos?',
];

/** And any of these is about a woman. */
const WOMAN = [
  'she|her|hers|herself|females?|womanly|womanhood|girlish|ladylike|feminine|pregnant|sissy',
  "ma'?a?m|yes'?m|marm|schoolmarm|madame?|madams|milady|m'lady|mrs|missus|missy|ms|mademoiselle|senora|senorita|signora|signorina|fraulein",
  'gals?|dames?|dolls?|dollface|babes?|chicks?|toots|tootsie|broads|lass|lasses|lassie|molls?|sis|sisters?|girlie|blondie|maids?|barmaids?',
  '(?:grand|step|god)?(?:daughters?|mothers?|mom|moms|mommy|mama|momma|grandma|granny)',
  'aunts?|auntie|nieces?|wife|wives|wifey|housewi(?:fe|ves)|girlfriends?|widows?|brides?|fiancee|maidens?|spinsters?|bachelorettes?',
  'princess(?:es)?|duchess|waitress(?:es)?|actress(?:es)?|hostess(?:es)?|stewardess|heiress|mistress|temptress|goddess|bitch(?:es)?|whores?|floozy|hussy',
  'lipstick|mascara|bras?|brassiere|girdle|nylons|stockings|petticoat|handbag|pocketbook|skirts?|blouse|gown|bikini|corset',
];

/** Words that end like these: a pit man, a cowgirl, a landlady. */
const MAN_ENDINGS = /^[a-z]*(?:man|men|boy|boys)$/;
const WOMAN_ENDINGS = /^[a-z]*(?:woman|women|girl|girls|lady|ladies)$/;

/** Words that only look as if they were on the lists. */
const HARMLESS = new Set(
  'human humans inhuman superhuman german roman norman herman truman ottoman cayman talisman shaman caiman omen amen acumen specimen regimen abdomen stamen ramen lumen bitumen carmen yemen malady'.split(
    ' ',
  ),
);
const HARMLESS_PHRASES =
  /\b(?:notre dame|fellow (?:players?|gamblers?|travell?ers?|guests?|counters?|citizens?|americans?))\b/g;

/** Words that only say something about whoever they're said of. The word is in brackets. */
const PHRASES: readonly [RegExp, Gender][] = [
  [
    /\b(?:your|that|nice|loud|loosen|straighten|(?:coat|jacket|shirt) and|(?:put on|wear|wearing|in) an?)(?: \w+)? (tie)\b/g,
    'man',
  ],
  [
    /\b(?:your|that|this|a|the|nice|pretty|little|evening|party|cocktail)(?: \w+)? (dress)\b(?! codes?)/g,
    'woman',
  ],
  [/\b(?:your|those|these|high|in|off the)(?: \w+)? (heels)\b/g, 'woman'],
  [/\b(?:your|that) (purse)\b/g, 'woman'],
  [/\bpowder (?:your|her) (nose)\b/g, 'woman'],
  [/(?<!baton )\b(rouge)\b/g, 'woman'],
  [/\b(?:and|need|want|take|get|have|had) a (shave)\b/g, 'man'],
  [/\bclean-(shaven)\b/g, 'man'],
  [/\bfive[- ]o'?clock (shadow)\b/g, 'man'],
  [
    /\b(?:a|the|that|this|some|old|dumb|crazy|sharp|smart) (broad)(?= (?:who|like|with|that|on|in|at|from|is|was|can)\b|[^\w\s]|$)/g,
    'woman',
  ],
  [/\byou(?:'re| are)(?: \w+){0,2} (king)\b/g, 'man'],
  [/\byou(?:'re| are)(?: \w+){0,2} (queen)\b/g, 'woman'],
  [/\b(king) of (?!hearts|spades|clubs|diamonds)/g, 'man'],
  [/\b(queen) of (?!hearts|spades|clubs|diamonds)/g, 'woman'],
  [/\b(?:hey|hello|hiya|hi|you|some|quite a|real)(?: big)?,? (stud)\b(?! poker)/g, 'man'],
  [/\b(?:my|your) (lord)(?:ship)?\b/g, 'man'],
  [/\b(master) @/g, 'man'],
  [/\b(s\.o\.b)\b/g, 'man'],
  // Said to somebody's face, or about it.
  [/\b(?:hey|hello|hiya|hi|evening|morning|night|there|well),? (handsome)\b/g, 'man'],
  [/\byou(?:'re| are| look)(?: \w+)? (handsome)\b/g, 'man'],
  [/\b(?:hey|hello|hiya|hi|evening|morning|night|there|well),? (gorgeous|beautiful)\b/g, 'woman'],
  [
    /\byou(?:'re| are| look)(?: \w+)? (gorgeous|beautiful|lovely|prettier|pretty(?=[^\w\s]|$))/g,
    'woman',
  ],
  [/\b(?:nice|pretty|great|lovely) (legs|figure|eyes)\b/g, 'woman'],
];

/** These are only ever said to somebody, so it takes a `to` to say who. */
const ONLY_SAID_TO = /^(?:sirs?|sire|(?:yes|no|nos)sir(?:ee)?|ma'?a?m|yes'?m|madam)$/;
/** These are often said to nobody: "Man, that's cold." */
const SAID_TO_NOBODY = /^(?:man|boy|brother)$/;

/** "Don't miss a card" is about cards. "Evening, miss" isn't. */
const WANTS_A_VERB = new Set(
  "never don't didn't doesn't can't couldn't won't wouldn't shouldn't not to ever always you'll i'll we'll they'll you'd i'd would could might may will must did do".split(
    ' ',
  ),
);
const BEFORE_THE_VERB = new Set('you i we they people always only just and or if who'.split(' '));
const AFTER_THE_VERB = new Set(
  'a an the it one two three any anything nothing something much every more that this these those them him her me you us my your his our their what when how out by again twice'.split(
    ' ',
  ),
);

const whole = (words: readonly string[]) => new RegExp(`^(?:${words.join('|')})$`);
const MAN_WORDS = whole(MAN);
const WOMAN_WORDS = whole(WOMAN);

/** "Mr. Pruitt" and "Miss Voss" are names. "The big man" isn't one. */
const TITLES = (Object.values(PEOPLE) as readonly { name: string; gender: Gender }[])
  .filter(({ name }) => !name.startsWith('The '))
  .flatMap(({ name, gender }) =>
    name
      .replace(/^Mr\. /, '')
      .split(' ')
      .map(
        (part) =>
          new RegExp(
            `\\b(?:${gender === 'man' ? 'mr\\.?|mister' : 'miss|ms\\.?|mrs\\.?'}) (?=${part.toLowerCase()}\\b)`,
            'g',
          ),
      ),
  );

export interface GenderedWord {
  word: string;
  gender: Gender;
  /** Said to somebody's face: "Evening, miss." */
  said?: 'to them' | 'to them, or to nobody';
}

/** Every word in this that says somebody is a man or a woman. */
export function genderedWords(text: string): GenderedWord[] {
  let plain = text
    .normalize('NFKD')
    .replace(/[\p{M}\p{Default_Ignorable_Code_Point}]/gu, '')
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/\{name\}/g, '@')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(HARMLESS_PHRASES, '');
  for (const title of TITLES) plain = plain.replace(title, '');

  const found: GenderedWord[] = [];
  const words = [...plain.matchAll(/[a-z]+(?:'[a-z]+)*/g)];
  words.forEach((match, index) => {
    const [word] = match;
    // "He's" is "he", and "sirrr" is "sir".
    const forms = [word, word.replace(/'(?:s|ll|d|re|ve|m)?$/, ''), word.split("'")[0]!];
    for (const form of new Set(forms.flatMap((form) => [form, form.replace(/(.)\1{2,}$/, '$1')]))) {
      const isMiss = /^mis{2,}$/.test(form);
      const gender = isMiss && !isTheVerb(plain, words, index) ? 'woman' : genderOf(form);
      if (!gender) continue;
      const alone = isSetApart(plain, match);
      const said = ONLY_SAID_TO.test(form)
        ? 'to them'
        : alone && (SAID_TO_NOBODY.test(form) ? 'to them, or to nobody' : 'to them');
      found.push(said ? { word, gender, said } : { word, gender });
      return;
    }
  });
  for (const [phrase, gender] of PHRASES) {
    for (const match of plain.matchAll(phrase)) found.push({ word: match[1]!, gender });
  }
  return found;
}

function genderOf(word: string): Gender | null {
  if (HARMLESS.has(word)) return null;
  if (WOMAN_WORDS.test(word) || WOMAN_ENDINGS.test(word)) return 'woman';
  if (MAN_WORDS.test(word) || MAN_ENDINGS.test(word)) return 'man';
  return null;
}

/** Whether a word stands alone between commas and stops, the way a name does when it's called. */
function isSetApart(text: string, { index, 0: word }: RegExpExecArray): boolean {
  return (
    /(?:^|[,.!?;:—-]["”]? ?)$/.test(text.slice(0, index)) &&
    /^["”]?(?:$|[,.!?;:—])/.test(text.slice(index + word.length))
  );
}

function isTheVerb(text: string, words: readonly RegExpExecArray[], index: number): boolean {
  const word = words[index]!;
  const [before, after] = [words[index - 1], words[index + 1]];
  const gap = before ? text.slice(before.index + before[0].length, word.index) : null;
  if (gap === ' ' && WANTS_A_VERB.has(before![0])) return true;
  const end = word.index + word[0].length;
  if (!after || text.slice(end, after.index) !== ' ' || !AFTER_THE_VERB.has(after[0])) return false;
  // At the start of a sentence, or right after a word that often has a verb after it.
  return gap === null
    ? text.slice(0, word.index).trim() === ''
    : /[.!?:]["”]? $/.test(gap) || (gap === ' ' && BEFORE_THE_VERB.has(before![0]));
}

const listed = (who: About | readonly About[] | undefined) =>
  who === undefined ? [] : typeof who === 'string' ? [who] : who;

/**
 * What's wrong with the words of one line, or nothing. `about` is who the line says they're about,
 * and `to` is who it's said to.
 */
export function playerProblems(
  text: string,
  about?: About | readonly About[],
  to?: About | readonly About[],
): string[] {
  const [subjects, listeners] = [listed(about), listed(to)];
  const covers = (who: About, gender: Gender) =>
    who === 'someone' || (who in PEOPLE && PEOPLE[who as keyof typeof PEOPLE].gender === gender);

  const words = genderedWords(text);
  const problems = words.flatMap(({ word, gender, said }) => {
    if (listeners.some((who) => covers(who, gender))) return [];
    if (said) {
      if (said !== 'to them' && subjects.includes('nobody')) return [];
      return `"${word}" is said to somebody, and that would be the player. If it isn't, say who hears it, as in to: 'calloway' or to: 'someone'. If it is, write it another way.`;
    }
    if (subjects.some((who) => who === 'nobody' || covers(who, gender))) return [];
    return `"${word}" would give the player a gender. If it isn't about the player, say who it's about, as in about: 'lorraine', 'someone' or 'nobody'. If it is, write it another way.`;
  });
  if (subjects.length > 0 && words.every(({ said }) => said === 'to them')) {
    problems.push(
      `says it's about ${subjects.join(' and ')}, but no word in it needs that. Leave out "about".`,
    );
  }
  if (listeners.length > 0 && words.length === 0) {
    problems.push(
      `says it's said to ${listeners.join(' and ')}, but no word in it needs that. Leave out "to".`,
    );
  }
  return problems;
}
