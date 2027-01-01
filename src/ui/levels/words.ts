import { isSoft, total } from '../../engine/hand.ts';
import { points } from '../../engine/card.ts';
import type { Cents } from '../../engine/money.ts';
import { AIDS, type Aid } from '../../progress/aids.ts';
import {
  GRADES,
  FINISHED_LEVEL,
  findLevel,
  LEVELS,
  showsDecksLeft,
  type AnyLevel,
  type GradeName,
  type LevelAid,
  type Level,
  type Place,
  type SkillLine,
} from '../../progress/levels.ts';
import {
  failedOn,
  gradesOf,
  helpedAtFirst,
  HELPED_HANDS,
  playsByAt,
  requestsFor,
  waitsFor,
  type GradeOnCard,
  type ReportCard,
} from '../../progress/report-card.ts';
import { FIRST_IN_RENO, OWN_CASH } from '../../progress/story.ts';
import { amountText, signed } from '../../table/words.ts';
import type { Keeps } from '../forgets.ts';
import { answerText, PLAY_NAMES } from '../game/wording.ts';
import { listed } from './listed.ts';

/**
 * Everything that's said around a level: before it, on its report card and after it. Nothing here
 * may give the player a gender, and all of it is plain text, so that a test can read it.
 */

export const PLACE_NAMES: Readonly<Record<Place, string>> = {
  kitchen: 'Earl’s kitchen table',
  club: 'A club in Hot Springs',
  reno: 'A casino in Reno',
  stripCasino: 'The Las Vegas Strip',
  calloways: 'Calloway’s casino',
};

const DECKS = { 1: 'One deck', 2: 'Two decks', 4: 'Four decks', 6: 'Six decks' } as const;

/** Where a level is played, with what, and for what. */
export function placeText({ place, rules, money, smallestBet }: AnyLevel): string {
  const bets =
    money === 'matchsticks'
      ? 'Played for matchsticks'
      : `The smallest bet is ${amountText(smallestBet)}`;
  return `${PLACE_NAMES[place]}. ${DECKS[rules.decks]}. ${bets}.`;
}

export const GRADE_NAMES: Readonly<Record<GradeName, string>> = {
  counts: 'Count',
  bets: 'Bets',
  plays: 'Plays',
};

/** What a level's own skill is, as a line on the report card. */
export function skillText(line: SkillLine, { betTable }: AnyLevel): string {
  switch (line) {
    case 'true counts':
      return 'True counts where you have to divide';
    case 'raised bets':
      return `Raising your bet at a good count (${signed(betTable.steps[1]!.from)} or more)`;
    case 'decks left early':
      return 'Judging the decks left, early in the shoe';
    case 'decks left late':
      return 'Judging the decks left, late in the shoe';
    case 'count-based plays':
      return 'Plays where the count overrules the chart';
    case 'other count-based plays':
      return 'Count-based plays other than standing on 16 against a 10';
  }
}

export const percent = (share: number) => `${Math.floor(100 * share + 1e-9)}%`;

/**
 * What it takes to pass, one line each. `isWatched` is whether there's a pit boss to walk away from,
 * and `broughtBack` is the help that has come back for another try.
 */
export function marksText(
  level: Level,
  isWatched = true,
  broughtBack: readonly Aid[] = [],
): string[] {
  const { passMarks, skillLines, length, judging } = level;
  const before = LEVELS.find((one) => one.level === level.level - 1);
  const lines = [
    `At least ${length.hands} hands`,
    ...GRADES.flatMap((grade) => {
      const mark = passMarks[grade];
      return mark === null ? [] : [`${GRADE_NAMES[grade]}: at least ${percent(mark)} right`];
    }),
    ...skillLines.map((line) => `${skillText(line, level)}: at least half right`),
  ];
  // Nobody should find out from a wrong answer.
  if (level.checks?.trueCount && !before?.checks?.trueCount && judging.within === 1) {
    lines.push('New: sometimes it asks for the true count. 1 off is fine.');
  }
  if (level.picksShoes) {
    lines.push(
      'If one of these hasn’t come up after 20 hands, one of the shoes after that is picked for it.',
    );
  }
  if (!before) return lines;
  if (level.checks?.decksLeft && !before.checks?.decksLeft) {
    lines.push(
      'New: it asks for the decks left too, early and late in the shoe. The nearest whole deck is fine for now.',
    );
  }
  if (level.watched && !before.watched && isWatched) {
    lines.push(
      'New: if you leave in the middle of a shoe, right answers from it don’t count. Mistakes do.',
    );
  }
  if (before.playsBy === 'chart' && level.playsBy === 'count-based plays') {
    lines.push('New: the count decides on insurance and four other plays.');
  }
  if (before.judging.within > judging.within) {
    lines.push('New: the true count has to be exact. Until now, 1 off was fine.');
  }
  if (before.judging.marks === 'whole' && judging.marks === 'half') {
    lines.push('New: the decks left have to be right to the nearest half.');
  }
  const isGone = (aid: Aid) =>
    before.aids[aid] !== 'gone' && level.aids[aid] === 'gone' && !broughtBack.includes(aid);
  if (isGone('bet advice')) {
    lines.push('New: nobody tells you what to bet any more.');
  }
  return lines;
}

const handsText = (hands: number) => `${hands} hand${hands === 1 ? '' : 's'}`;

/** How far along a level is, for somebody who's in the middle of it. */
export function progressText(card: ReportCard, level: Level): string {
  const { hands } = card;
  const { length } = level;
  if (hands < length.hands) {
    return `${handsText(hands)} of at least ${length.hands}. It ends at a shuffle.`;
  }
  const waits = waitsFor(card, level);
  const waiting = waits.map((what) => {
    switch (what) {
      case 'hands':
      case 'plays':
        return `${length[what]} ${what}`;
      case 'checks':
        return `${length.checks} count checks`;
      case 'bets':
        return `${length.bets} bets that you had enough to raise`;
      default:
        return skillText(what, level).toLowerCase();
    }
  });
  if (waiting.length === 0) return `${handsText(hands)}. It ends at the next shuffle.`;
  const goesOn = `${handsText(hands)}. It goes on until there’s been enough of this: ${waiting.join('; ')}.`;
  const isForSkills = level.picksShoes && waits.every((what) => what in card.skills);
  return isForSkills ? `${goesOn} The next shoe is picked for that.` : goesOn;
}

export const ASKING = 'Asking for help counts as much as a wrong answer.';

/** The help there is at a level, one line for each way there is to get it. */
export function helpText(level: AnyLevel, broughtBack: readonly Aid[]): string[] {
  const now = (aid: Aid): LevelAid => {
    const usual = level.aids[aid];
    return usual !== 'always' && broughtBack.includes(aid) ? 'always, then on request' : usual;
  };
  const named = (aid: Aid) => {
    if (aid === 'true count' && showsDecksLeft(level)) return 'true count, with the decks left,';
    const isForFive = playsByAt(level, broughtBack) === 'count-based plays';
    return aid === 'play advice' && isForFive ? 'play advice, for the five count-based plays' : aid;
  };
  const which = (setting: LevelAid) => AIDS.filter((aid) => now(aid) === setting).map(named);
  const lines: string[] = [];
  const always = which('always');
  const atFirst = which('always, then on request');
  const asked = which('on request');
  if (always.length > 0) lines.push(`Always there: ${listed(always)}.`);
  if (atFirst.length > 0) {
    lines.push(`There for ${HELPED_HANDS} hands, then only when you ask: ${listed(atFirst)}.`);
  }
  const notYet = helpedAtFirst(level, broughtBack).flatMap((line) => SHORT_NAMES[line] ?? []);
  if (notYet.length > 0) {
    lines.push(
      `In those ${HELPED_HANDS} hands, ${listed(notYet)} can’t go toward “at least half right”.`,
    );
  }
  if (asked.length > 0) lines.push(`When you ask: ${listed(asked)}.`);
  if (atFirst.length + asked.length > 0) lines.push(ASKING);
  return lines.length > 0 ? lines : ['None. It’s only you and the cards.'];
}

/** What would be gone with the old game. `isWaiting` is for somebody who has played all there is. */
export function startOverText(level: number, cash: Cents, owes: Cents, isWaiting = false): string {
  const debt = owes > 0 ? `, and you owe Earl ${amountText(owes)}` : '';
  const at = Math.min(level, LEVELS.length);
  const where = isWaiting
    ? 'You’ve played all there is so far. You have'
    : `You’re at level ${at} with`;
  return `${where} ${amountText(cash)}${debt}. A new game takes its place.`;
}

/** What comes after the part of the story that's finished, told to somebody who has played all of it. */
export interface Coming {
  title: string;
  lines: readonly string[];
  /** Where the button leads once it's there, as in "Once Reno is open". */
  once: string;
  /** What there is to do until then. */
  meanwhile: string;
}

const MORE_OF_RENO: Coming = {
  title: 'More of Reno to come',
  lines: ['The next part of the story is still being built.', 'You’re not done with this casino.'],
  once: 'Once it’s there',
  meanwhile: 'In Free Play you can sit down at any table. Pick Reno’s rules for the one you know.',
};

/** By the last level that's finished. The picture is the way to wherever that is. */
const COMING: Readonly<Record<number, Coming>> = {
  5: {
    title: 'Next stop: Reno',
    lines: [
      'Every table in Hot Springs is shut, and you’ve learned all there is to learn there.',
      'Reno is still being built. It has two decks, a bigger room, and somebody Earl wants you to meet.',
    ],
    once: 'Once Reno is open',
    meanwhile:
      'In Free Play you can sit down at any table. Pick Hot Springs rules for the one you know.',
  },
  6: {
    title: 'More of Reno to come',
    lines: [
      'You can divide now, and you’re not done with this casino.',
      'The next night there is still being built. You’ll judge the decks left yourself, and Gus will start to watch you.',
    ],
    once: 'Once it’s there',
    meanwhile:
      'In Free Play you can sit down at any table. Pick two decks and Reno’s rules for the one you know.',
  },
  7: MORE_OF_RENO,
  8: {
    title: 'Next stop: Las Vegas',
    lines: [
      'You’ve learned all there is to learn in Reno, and Gus has asked you not to come back.',
      'Las Vegas is still being built. It has four decks, and nobody there deals slowly.',
    ],
    once: 'Once Las Vegas is open',
    meanwhile:
      'In Free Play you can sit down at any table. Las Vegas rules are there already, for practice.',
  },
  9: {
    title: 'One night left',
    lines: [
      'There’s nothing left to learn at all.',
      'The last night, at Calloway’s, is still being built.',
    ],
    once: 'Once Calloway’s is open',
    meanwhile:
      'In Free Play you can sit down at any table. Four decks at casino speed is what’s coming.',
  },
};

/** What to tell somebody who has played a story that's finished up to this level. */
export function comingAfter(finished: number): Coming {
  return COMING[finished] ?? COMING[FINISHED_LEVEL]!;
}

/** Where the game is while it waits, and how long this browser keeps it. */
export function waitingText(coming: Coming, cash: Cents, owes: Cents, keeps: Keeps): string[] {
  const debt = owes > 0 ? `, and you owe Earl ${amountText(owes)}` : '';
  return [
    `It’s saved in this browser. You have ${amountText(cash)}${debt}.`,
    `${coming.once}, “Carry on” on the title takes you there.`,
    ...forgetsText(keeps),
  ];
}

/** For Safari, and for every other browser on an iPhone. `docs/research/saved-games.md` has the source. */
export const FORGETS =
  'This browser clears a page you haven’t opened for a week, and your game goes with it. Look in now and then.';

/** What comes after that, for somebody whose game is gone. */
export const AND_THEN_RENO =
  'If it’s gone one day, you don’t have to play Hot Springs again. A test on the title gets you to Reno.';

/** For an iPhone or iPad. What's saved there is apart, so nobody may expect to find this game there. */
export const HOME_SCREEN =
  'Opened from your Home Screen, a game is never cleared. But it’s a new one, and this one can’t come along.';

/** Everything there is to know about how long this browser keeps a game. Nothing if it always does. */
export function forgetsText(keeps: Keeps): string[] {
  if (keeps === 'for good') return [];
  const lines = [FORGETS, AND_THEN_RENO];
  return keeps === 'for a week' ? lines : [...lines, HOME_SCREEN];
}

/** Beginning in Reno: who that's for, what the test is, and what the player has and owes there. */
export const RENO_FOR = [
  'You’ve played Hot Springs, and your game is gone. Some browsers clear it after a week.',
];
export const RENO_TAKES = [
  'Twelve hands to play by the chart. Ten have to be right, and nobody says which until the end.',
  'Then nine more where you bet by the count and keep it, through three decks. Eight of each have to be right.',
  'Nothing helps you, and it takes about four minutes.',
];
export const RENO_BRINGS = [
  `You have ${amountText(OWN_CASH)}, as everybody does at the beginning.`,
  `Reno takes ${amountText(findLevel(FIRST_IN_RENO).minimumCash)}. Earl lends you the other ${amountText(findLevel(FIRST_IN_RENO).minimumCash - OWN_CASH)}, and you settle up at the end.`,
  'Once you’re in, all the lessons of Hot Springs are in your list, on the title.',
];
export const NOT_YET_RENO = [
  'You can try again as often as you like. The decks you count will be different ones.',
  'Or begin in Hot Springs, from the title. Whoever knows the chart is at level 2 in a minute.',
];
export const IS_A_GAME_NOW = [
  'You passed. But a game has been begun in this browser since, and it stays as it is.',
  'You’ll find it on the title.',
];

/** When the browser has no room, or no wish, to keep the game. There may still be an older one. */
export const NOT_SAVED =
  'This browser isn’t saving your game. If you close the page, whatever you do from here on is lost.';
export const FREE_PLAY_NOT_SAVED =
  'This browser isn’t keeping your table in Free Play. If you close the page, it’s gone.';

/** The player's money before they sit down, and what Earl adds to it. */
export function moneyBefore(level: AnyLevel, cash: Cents, short: Cents, owes: Cents): string[] {
  if (level.money === 'matchsticks') return ['Your own money stays in your pocket.'];
  const lines = [
    `You have ${amountText(cash)}. You need at least ${amountText(level.minimumCash)} to sit down.`,
  ];
  if (short > 0) lines.push(`Earl lends you the ${amountText(short)} that’s missing.`);
  if (short + owes > 0) {
    lines.push(`You owe Earl ${amountText(owes + short)}. You settle up at the end.`);
  }
  return lines;
}

/** Leaving a table before the level is over, and losing this many hands by it. */
export function goesOnText(lost: number): string {
  const goesOn = 'The level goes on at the next table. Your grades come along';
  if (lost === 0) return `${goesOn}, and the count starts at 0.`;
  const last = lost === 1 ? 'the last hand' : `the last ${lost} hands`;
  return `${goesOn}, but for ${last}: from a shoe you leave, only mistakes count.`;
}

/** Running out in the kitchen. */
export function moreMatchesText(stake: Cents): string {
  return `Here are ${amountText(stake, 'matchsticks')} more. They cost you nothing.`;
}

/** What Earl has just lent. `owed` is with that. It's there for whoever skipped the scene, too. */
export function loanText(stake: Cents, owed: Cents): string {
  return `Earl lent you ${amountText(stake)}. You owe him ${amountText(owed)}, and your grades stay as they are.`;
}

/**
 * What a passed level brings in besides the night itself, and how that's told: over the page after
 * it, and as one line on the report card. In Hot Springs the calendar has only three weeks: the
 * second Saturday in March, the third, and the 28th. After that every table in town is shut, so what
 * comes then is money that's been there all along.
 */
export interface Meantime {
  title: string;
  /** The picture, if it isn't where the level was played. */
  picture?: 'kitchenInApril' | 'motel';
  lines: readonly string[];
  /** On the report card, with the amount, unless that would give something away. */
  brings: (paid: string) => string;
}

const WEEKS: Meantime = {
  title: 'Weeks of play',
  lines: ['One night is mostly luck. This is what weeks of playing like that bring in.'],
  brings: (paid) => `The weeks after this bring you ${paid}.`,
};
const A_WEEK: Meantime = {
  title: 'A week of play',
  lines: ['One night is mostly luck. Here’s what the week after it brought in.'],
  brings: (paid) => `The week after this brings you ${paid}.`,
};
const COFFEE_CAN: Meantime = {
  title: 'Earl’s coffee can',
  picture: 'kitchenInApril',
  lines: [
    'You played here for two weeks, and Earl put a little money by every night.',
    'Not a word about it until now.',
  ],
  // It's a surprise, and it comes after the last scene.
  brings: () => 'That was the last level here. The night isn’t over yet.',
};

/** Gus has just shown them out, so the weeks after that are played somewhere else. */
const THE_LAKE: Meantime = {
  title: 'Up at the lake',
  picture: 'motel',
  lines: [
    'There’s a whole street of casinos up there, and they’re open all night.',
    'This is what weeks of playing like that bring in.',
  ],
  brings: () => 'That was the last level in Reno. The night isn’t over yet.',
};

/** By the level that was passed. */
export function meantimeAfter(level: number): Meantime {
  if (level === 5) return COFFEE_CAN;
  if (level === 8) return THE_LAKE;
  return level < 5 ? A_WEEK : WEEKS;
}

/** Under a grade: "20 right, 2 wrong, 1 asked for". */
export function tallyText({ right, asked, requests }: GradeOnCard): string {
  const wrong = asked - right - requests;
  const parts = [`${right} right`];
  if (wrong > 0 || requests === 0) parts.push(`${wrong} wrong`);
  if (requests > 0) parts.push(`${requests} asked for`);
  return parts.join(', ');
}

/** The chance of going broke, in whole percents. The simulator doesn't know it any finer. */
export function brokeChanceText(chance: number): string {
  if (chance < 0.005) return 'Less than 1%';
  if (chance >= 0.995) return 'More than 99%';
  return `About ${Math.round(100 * chance)}%`;
}

/** What came of the evening, in money. */
export function moneyAfter(
  { money }: AnyLevel,
  { won, lent, has, owes }: { won: Cents; lent: Cents; has: Cents; owes: Cents },
): string[] {
  const amount = (cents: Cents) => amountText(cents, money);
  const lines = [
    won === 0
      ? 'At the table you came out even.'
      : `At the table you ${won > 0 ? 'won' : 'lost'} ${amount(Math.abs(won))}.`,
  ];
  if (money === 'matchsticks') return lines;
  if (lent > 0) lines.push(`Earl lent you ${amount(lent)} on the way.`);
  lines.push(`You have ${amount(has)}.`);
  if (owes > 0) lines.push(`You owe Earl ${amount(owes)}.`);
  return lines;
}

/**
 * What wasn't good enough. When a grade would have been, if only the skill that it's mostly about
 * had been right, then only the skill is named: that's what to work on. On a small phone there's
 * room for five lines, so two that are about the same thing become one, and so do several grades.
 * The numbers are beside them on the card.
 */
export function failedText(card: ReportCard, level: AnyLevel): string[] {
  const failed = failedOn(card, level);
  const grades = gradesOf(card, level);
  const of = (...lines: SkillLine[]) => {
    const all = (what: 'right' | 'asked') =>
      lines.reduce((sum, line) => sum + card.skills[line][what], 0);
    return `${all('right')} of ${all('asked')}`;
  };
  const missed = (line: SkillLine) =>
    failed.includes(line) ? card.skills[line].asked - card.skills[line].right : 0;
  const explained: Record<GradeName, number> = {
    counts: 0,
    bets: missed('raised bets'),
    plays: Math.max(missed('count-based plays'), missed('other count-based plays')),
  };
  const short = GRADES.filter((name) => {
    if (!failed.includes(name)) return false;
    const { right, asked } = grades[name]!;
    return (right + explained[name]) / asked < level.passMarks[name]!;
  });
  const lines = failed.flatMap((name) => {
    switch (name) {
      case 'counts':
      case 'bets':
      case 'plays': {
        if (name !== short[0]) return [];
        const names = listed(short.map((one) => GRADE_NAMES[one].toLowerCase()));
        if (short.length > 1) return [`Your ${names} weren’t good enough.`];
        const was = name === 'counts' ? 'was' : 'were';
        const [share, mark] = [grades[name]!.share, level.passMarks[name]!].map(percent);
        return [`Your ${names} ${was} ${share} right. It takes ${mark}.`];
      }
      case 'true counts':
        return [`Where you have to divide, you got ${of(name)} true counts.`];
      case 'raised bets':
        // What they asked for they did raise, but that wasn't theirs.
        return [
          `You raised your bet${card.requests['bet advice'] > 0 ? ' without asking' : ''} at ${of(name)} good counts.`,
        ];
      case 'decks left early':
        if (failed.includes('decks left late')) return [];
        return [`Early in the shoe, ${of(name)} answers for the decks left were right.`];
      case 'decks left late': {
        if (!failed.includes('decks left early')) {
          return [`Late in the shoe, ${of(name)} answers for the decks left were right.`];
        }
        return [`${of('decks left early', name)} answers for the decks left were right.`];
      }
      case 'other count-based plays':
        return failed.includes('count-based plays')
          ? []
          : [`Apart from standing on 16 against a 10, you got ${of(name)} count-based plays.`];
      case 'count-based plays':
        return [`Where the count overrules the chart, you got ${of(name)} plays.`];
    }
  });
  return failed.some((name) => name in card.skills) ? [...lines, 'It takes at least half.'] : lines;
}

/** What to do with an aid that was there all along. */
const ALL_ALONG: Readonly<Record<Aid, string>> = {
  'card values': 'The card values are on the table the whole time.',
  'running count': 'The running count is on the table the whole time. Watch it as the cards land.',
  'true count': 'The true count is on the table the whole time. Look at it before you bet.',
  'bet advice': 'The bet advice is on the table the whole time. When it goes up, bet that much.',
  'play advice': 'The play advice is on the table the whole time.',
};

const SHORT_NAMES: Readonly<Partial<Record<SkillLine, string>>> = {
  'true counts': 'the true counts',
  'raised bets': 'raising your bet',
  'count-based plays': 'the plays',
};

/**
 * Under the lines for a level's own skill, for those that leave out the hands that came with help.
 * Null if none of them does.
 */
export function notCountedText(level: AnyLevel, broughtBack: readonly Aid[]): string | null {
  const names = helpedAtFirst(level, broughtBack).flatMap((line) => SHORT_NAMES[line] ?? []);
  if (names.length === 0) return null;
  return `The first ${HELPED_HANDS} hands don’t count for ${listed(names)}, because help was on the table.`;
}

/** What help there is on the next try with what failed. */
export function backText(level: AnyLevel, back: readonly Aid[]): string[] {
  const comes = back.filter((aid) => level.aids[aid] !== 'always');
  const lines = back.filter((aid) => !comes.includes(aid)).map((aid) => ALL_ALONG[aid]);
  if (comes.length > 0) {
    const verb = comes.length > 1 ? 'are' : 'is';
    lines.push(`The ${listed(comes)} ${verb} there for the first ${HELPED_HANDS} hands.`);
  }
  return lines;
}

/** What was asked for, which costs as much as getting it wrong. */
export function askedText(card: ReportCard): string[] {
  const about = { counts: 'the count', bets: 'a bet', plays: 'a play' };
  return GRADES.flatMap((grade) => {
    const times = requestsFor(card, grade);
    if (times === 0) return [];
    const often = times === 1 ? 'once. That counts' : `${times} times. Each one counts`;
    return [`You asked for help with ${about[grade]} ${often} as a wrong answer.`];
  });
}

/** How many of the things that went wrong are shown at first. */
export const FIRST_FEW = 5;

/** One thing that went wrong: what the player did, and what would have been right. */
export function wrongText({ note }: ReportCard['wrong'][number], level: AnyLevel): string {
  switch (note.type) {
    case 'count-check': {
      const { question, grade } = note;
      const [said, was] = [grade.answer, grade.best].map((answer) => answerText(question, answer));
      const name = `${question[0]!.toUpperCase()}${question.slice(1)}`;
      return `${name}: you said ${said}, and it was ${was}.`;
    }
    case 'bet': {
      const { answer, rightFrom, smallestIsRight } = note.grade;
      const at = `You bet ${amountText(answer)} at a ${level.betTable.by} count of ${signed(note.count)}.`;
      if (rightFrom === null) {
        return `${at} The smallest bet was right: ${amountText(level.smallestBet)}.`;
      }
      const raise = `${amountText(rightFrom)} or more`;
      if (!smallestIsRight) return `${at} That’s a good count: ${raise}.`;
      return `${at} Right: ${amountText(level.smallestBet)}, or ${raise}.`;
    }
    case 'insurance': {
      if (note.grade.answer) {
        return note.grade.trueCounts === null
          ? 'You took insurance. By the chart you never do.'
          : 'You took insurance. It takes a true count of +3.';
      }
      return 'You turned down insurance. From a true count of +3 you take it.';
    }
    case 'play': {
      const { cards, dealer, answer, rightPlays, countPlay } = note.grade;
      const hand = `${isSoft(cards) ? 'soft ' : ''}${total(cards)}`;
      const shows =
        dealer.rank === 'A' ? 'an ace' : `a${points(dealer) === 8 ? 'n' : ''} ${points(dealer)}`;
      const right = rightPlays.map((play) => PLAY_NAMES[play].toLowerCase()).join(' or ');
      const did = `You ${PAST[answer]} ${hand} against ${shows}. Right: ${right}`;
      if (!countPlay) return `${did}.`;
      const from = signed(countPlay.from);
      // How many decks are left can be read two ways, and the count is on either side then.
      if (rightPlays.length > 1) return `${did}, because the true count was close to ${from}.`;
      return rightPlays.includes('stand')
        ? `${did}, because the true count was ${from} or more.`
        : `${did}, because the true count was below ${from}.`;
    }
  }
}

const PAST = { hit: 'hit', stand: 'stood on', double: 'doubled', split: 'split' } as const;
