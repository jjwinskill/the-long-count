import { describe, expect, test } from 'vitest';
import { gradeDecksLeft } from '../../counting/grade.ts';
import { dollars } from '../../engine/money.ts';
import { AIDS, type Aid } from '../../progress/aids.ts';
import {
  findLevel,
  FINISHED_LEVEL,
  LAST_NIGHT,
  LEVELS,
  type SkillLine,
} from '../../progress/levels.ts';
import {
  addNote,
  gradesOf,
  newReportCard,
  type ReportCard,
  type Tally,
} from '../../progress/report-card.ts';
import type { Note } from '../../progress/note.ts';
import {
  bet,
  cardWith,
  check,
  EASY,
  insurance,
  play,
  SIXTEEN,
  withSkills,
  type Tried,
} from '../../progress/testing/notes.ts';
import { genderedWords, playerProblems } from '../../story/player-words.ts';
import {
  askedText,
  backText,
  brokeChanceText,
  comingAfter,
  failedText,
  goesOnText,
  helpText,
  loanText,
  marksText,
  meantimeAfter,
  moneyAfter,
  moneyBefore,
  moreMatchesText,
  notCountedText,
  percent,
  placeText,
  progressText,
  startOverText,
  tallyText,
  waitingText,
  wrongText,
} from './words.ts';

/** What the report card says about this, if it was wrong. */
function wrong(number: number, ...notes: Note[]): string[] {
  const level = findLevel(number);
  const card = newReportCard();
  for (const note of notes) addNote(card, level, note);
  return card.wrong.map((one) => wrongText(one, level));
}

describe('before a level', () => {
  test('it says where, with what and for what', () => {
    expect([1, 3, 6, 9].map((level) => placeText(findLevel(level)))).toEqual([
      'Earl’s kitchen table. One deck. Played for matchsticks.',
      'A club in Hot Springs. One deck. The smallest bet is $5.',
      'A casino in Reno. Two decks. The smallest bet is $25.',
      'The Las Vegas Strip. Four decks. The smallest bet is $50.',
    ]);
  });

  test('it says how long it is and what it takes, with nothing that isn’t graded', () => {
    expect(marksText(findLevel(1))).toEqual(['At least 40 hands', 'Plays: at least 90% right']);
    expect(marksText(findLevel(5)).at(-1)).toBe(
      'Raising your bet at a good count (+1 or more): at least half right',
    );
    expect(marksText(findLevel(9))).toEqual([
      'At least 60 hands',
      'Count: at least 95% right',
      'Bets: at least 95% right',
      'Plays: at least 98% right',
      'True counts where you have to divide: at least half right',
      'Raising your bet at a good count (+2 or more): at least half right',
      'Plays where the count overrules the chart: at least half right',
      'Count-based plays other than standing on 16 against a 10: at least half right',
    ]);
    expect(marksText(findLevel(7)).slice(0, 2)).toEqual([
      'At least 40 hands',
      'Count: at least 92% right',
    ]);
    // Where the dealer gets another shoe for it, that's said beforehand, and nowhere else.
    const picked =
      'If one of these hasn’t come up after 20 hands, one of the shoes after that is picked for it.';
    const says = LEVELS.filter((level) => marksText(level).includes(picked));
    expect(says.map(({ level }) => level)).toEqual([7, 8]);
    expect(says.every(({ picksShoes }) => picksShoes)).toBe(true);
  });

  test('it says everything that’s new at a level, so that nobody finds out from a wrong answer', () => {
    const news = (level: number, isWatched = true) =>
      marksText(findLevel(level), isWatched).filter((line) => line.startsWith('New'));
    const decks =
      'New: it asks for the decks left too, early and late in the shoe. The nearest whole deck is fine for now.';
    expect(news(7)).toEqual([
      decks,
      'New: if you leave in the middle of a shoe, right answers from it don’t count. Mistakes do.',
    ]);
    // Without a pit boss there's no way to leave, so nobody has to know what it would cost.
    expect(news(7, false)).toEqual([decks]);
    expect(news(8)).toEqual([
      'New: the count decides on insurance and four other plays.',
      'New: the true count has to be exact. Until now, 1 off was fine.',
      'New: the decks left have to be right to the nearest half.',
      'New: nobody tells you what to bet any more.',
    ]);
    expect(news(8, false)).toEqual(news(8));
    // On another try the bet advice may be back for a while, and then that isn't so.
    const again = marksText(findLevel(8), true, ['bet advice']);
    expect(again.filter((line) => line.startsWith('New'))).toEqual(news(8).slice(0, -1));
    expect(helpText(findLevel(8), ['bet advice']).join(' ')).toContain('bet advice');
  });

  test('the nearest whole deck really is fine at level 7, and the nearest half is what it takes at 8', () => {
    const { judging: whole, rules } = findLevel(7);
    const { judging: half } = findLevel(8);
    // From the first hand to long after the dealer would have shuffled.
    for (let inShoe = 26; inShoe <= rules.decks * 52; inShoe++) {
      const cards = { inShoe, notInTray: inShoe };
      const [nearestWhole, nearestHalf] = [Math.round(inShoe / 52), Math.round(inShoe / 26) / 2];
      const right = (marks: typeof whole) => gradeDecksLeft(nearestWhole, cards, marks.marks).right;
      expect([inShoe, right(whole)]).toEqual([inShoe, true]);
      expect(gradeDecksLeft(nearestHalf, cards, half.marks).right).toBe(true);
    }
    const middle = { inShoe: 78, notInTray: 78 };
    expect(gradeDecksLeft(1, middle, half.marks).right).toBe(false);
  });

  test('it says so where the true count is asked for from now on, and where it has to be exact', () => {
    const news = LEVELS.filter((level) => marksText(level).some((line) => line.startsWith('New')));
    expect(news.map(({ level }) => level)).toEqual([6, 7, 8]);
    expect(marksText(findLevel(6)).at(-1)).toBe(
      'New: sometimes it asks for the true count. 1 off is fine.',
    );
    expect(marksText(findLevel(8))).toContain(
      'New: the true count has to be exact. Until now, 1 off was fine.',
    );
  });

  test('it says what help there is, when, and what asking costs', () => {
    const help = (number: number, back: Aid[] = []) => helpText(findLevel(number), back);
    const asking = 'Asking for help counts as much as a wrong answer.';
    expect(help(3)).toEqual([
      'Always there: card values.',
      'There for 20 hands, then only when you ask: running count.',
      'When you ask: play advice.',
      asking,
    ]);
    // Nothing to ask for, so nothing to pay.
    expect(help(6)).toEqual(['Always there: true count, with the decks left, and bet advice.']);
    expect(help(9)).toEqual(['None. It’s only you and the cards.']);
    expect(help(9, ['running count', 'bet advice', 'play advice'])).toEqual([
      'There for 20 hands, then only when you ask: running count, bet advice and play advice.',
      'In those 20 hands, raising your bet and the plays can’t go toward “at least half right”.',
      asking,
    ]);
    // One that comes back isn't there twice, and one that never went doesn't come back.
    expect(help(7, ['true count'])).toEqual([
      'There for 20 hands, then only when you ask: true count.',
      'In those 20 hands, the true counts can’t go toward “at least half right”.',
      'When you ask: bet advice.',
      asking,
    ]);
    expect(help(6, ['bet advice'])).toEqual(help(6));
    // At level 8 it's only for the plays that are new, until it has come back for all of them.
    expect(help(8)).toEqual([
      'There for 20 hands, then only when you ask: play advice, for the five count-based plays.',
      'In those 20 hands, the plays can’t go toward “at least half right”.',
      asking,
    ]);
    expect(help(8, ['play advice'])).toEqual([
      'There for 20 hands, then only when you ask: play advice.',
      'In those 20 hands, the plays can’t go toward “at least half right”.',
      asking,
    ]);
  });

  test('it says what the player has, what’s missing, and what they owe with that', () => {
    const [level, some] = [findLevel(6), dollars(1_200)];
    expect(moneyBefore(level, dollars(2_000), 0, 0)).toEqual([
      'You have $2,000. You need at least $2,000 to sit down.',
    ]);
    expect(moneyBefore(level, some, dollars(800), 0)).toEqual([
      'You have $1,200. You need at least $2,000 to sit down.',
      'Earl lends you the $800 that’s missing.',
      'You owe Earl $800. You settle up at the end.',
    ]);
    expect(moneyBefore(level, dollars(2_500), 0, some).at(-1)).toBe(
      'You owe Earl $1,200. You settle up at the end.',
    );
    expect(moneyBefore(level, some, dollars(800), some).at(-1)).toBe(
      'You owe Earl $2,000. You settle up at the end.',
    );
    expect(moneyBefore(findLevel(1), some, 0, 0)).toEqual(['Your own money stays in your pocket.']);
  });
});

test('starting over says what would be lost, and what the player owes only if they do', () => {
  expect(startOverText(6, dollars(1_000), dollars(500))).toBe(
    'You’re at level 6 with $1,000, and you owe Earl $500. A new game takes its place.',
  );
  // After the last level there is, that's still where they are.
  expect(startOverText(10, dollars(200_613), 0)).toBe(
    'You’re at level 9 with $200,613. A new game takes its place.',
  );
  // Nobody should read about a level that isn't there yet.
  expect(startOverText(6, dollars(2_050), dollars(200), true)).toBe(
    'You’ve played all there is so far. You have $2,050, and you owe Earl $200. A new game takes its place.',
  );
});

describe('when there’s no more of the story yet', () => {
  test('it says what’s next, wherever the story ends by then, and never promises when', () => {
    const next = [5, 6, 7, 8, 9].map((finished) => comingAfter(finished).title);
    expect(next).toEqual([
      'Next stop: Reno',
      'More of Reno to come',
      'More of Reno to come',
      'Next stop: Las Vegas',
      'One night left',
    ]);
    expect(comingAfter(FINISHED_LEVEL).title).toBe(next[FINISHED_LEVEL - 5]);
    for (const finished of [5, 6, 7, 8, 9]) {
      const { lines, once, meanwhile } = comingAfter(finished);
      expect(lines.join(' ')).toContain('is still being built.');
      expect(meanwhile).toContain('In Free Play');
      for (const text of [...lines, once, meanwhile]) {
        expect(text.split(/(?<=[.?!])\s/).length, text).toBeLessThanOrEqual(2);
        expect(text).not.toMatch(/soon|next week|next month|20\d\d/i);
      }
    }
  });

  test('it says where the game is, what’s in it, and that some browsers clear it', () => {
    const coming = comingAfter(5);
    expect(waitingText(coming, dollars(2_050), 0, 'for good')).toEqual([
      'It’s saved in this browser. You have $2,050.',
      'Once Reno is open, “Carry on” on the title takes you there.',
    ]);
    const lines = waitingText(coming, dollars(2_050), dollars(200), 'for a week');
    expect(lines[0]).toBe('It’s saved in this browser. You have $2,050, and you owe Earl $200.');
    expect(lines.at(-2)).toMatch(/clears a page you haven’t opened for a week/);
    // And what to do when that has happened.
    expect(lines.at(-1)).toMatch(/don’t have to play Hot Springs again.*gets you to Reno/);
  });
});

describe('in the middle of a level', () => {
  test('it says how far along it is, and what it’s waiting for when it takes longer', () => {
    const level = findLevel(8);
    const card = withSkills(
      level,
      cardWith(level, { counts: [10, 0], bets: [30, 0], plays: [40, 0] }),
    );
    const after = (hands: number) => progressText({ ...card, hands }, level);
    expect(after(39)).toBe('39 hands of at least 40. It ends at a shuffle.');
    expect(after(1)).toBe('1 hand of at least 40. It ends at a shuffle.');
    expect(after(40)).toBe('40 hands. It ends at the next shuffle.');
    card.skills['count-based plays'] = { right: 0, asked: 0 };
    expect(after(39)).toBe('39 hands of at least 40. It ends at a shuffle.');
    expect(after(71)).toBe(
      '71 hands. It goes on until there’s been enough of this: plays where the count overrules the chart. The next shoe is picked for that.',
    );
    // By chance alone, at a level where nobody picks one.
    expect(progressText({ ...card, hands: 71 }, { ...level, picksShoes: false })).toMatch(
      /overrules the chart\.$/,
    );
    // Somebody who hasn't got enough to raise could go on for hours, and should know why.
    card.bets.asked = 29;
    expect(after(71)).toBe(
      '71 hands. It goes on until there’s been enough of this: 30 bets that you had enough to raise; plays where the count overrules the chart.',
    );
    Object.assign(card, cardWith(level, { counts: [9, 0], plays: [39, 0] }));
    card.bets.asked = 30;
    expect(progressText({ ...withSkills(level, card), hands: 71 }, level)).toBe(
      '71 hands. It goes on until there’s been enough of this: 10 count checks; 40 plays.',
    );
  });

  test('leaving says that the level goes on, and what of it is lost in the middle of a shoe', () => {
    const goesOn = 'The level goes on at the next table. Your grades come along';
    expect([0, 1, 3].map(goesOnText)).toEqual([
      `${goesOn}, and the count starts at 0.`,
      `${goesOn}, but for the last hand: from a shoe you leave, only mistakes count.`,
      `${goesOn}, but for the last 3 hands: from a shoe you leave, only mistakes count.`,
    ]);
  });

  test('going broke says what’s lent and what’s owed then, and matchsticks cost nothing', () => {
    expect(loanText(dollars(1_000), dollars(1_500))).toBe(
      'Earl lent you $1,000. You owe him $1,500, and your grades stay as they are.',
    );
    expect(moreMatchesText(dollars(200))).toBe(
      'Here are 200 matchsticks more. They cost you nothing.',
    );
  });

  test('what comes after a level fits the calendar: a week at a time, until every table is shut', () => {
    const titles = LEVELS.slice(2).map(({ level }) => [level, meantimeAfter(level).title]);
    expect(titles).toEqual([
      [3, 'A week of play'],
      [4, 'A week of play'],
      [5, 'Earl’s coffee can'],
      [6, 'Weeks of play'],
      [7, 'Weeks of play'],
      // After the second ejection, in other rooms.
      [8, 'Up at the lake'],
      [9, 'Weeks of play'],
    ]);
    const after8 = meantimeAfter(8);
    expect([after8.picture, ...after8.lines].join(' ')).toMatch(
      /^motel There’s a whole street of casinos/,
    );
    expect(after8.lines.join(' ')).toContain('weeks of playing');
    // Nothing on the report card gives away what comes before it.
    expect(after8.brings('$600')).not.toContain('$600');
    expect([3, 5, 6].map((level) => meantimeAfter(level).brings('$600'))).toEqual([
      'The week after this brings you $600.',
      'That was the last level here. The night isn’t over yet.',
      'The weeks after this bring you $600.',
    ]);
    // Nobody plays in Hot Springs after the 28th, so that page is in April and says nothing of it.
    const after5 = meantimeAfter(5);
    expect([after5.picture, ...after5.lines].join(' ')).toMatch(/^kitchenInApril You played here/);
    expect(meantimeAfter(4).picture).toBeUndefined();
  });
});

describe('the report card', () => {
  test('never rounds a grade up to its pass mark', () => {
    // 17 out of 19 is 89.47%, and 89.9% is still not 90.
    expect([17 / 19, 0.899, 0.9, 1, 0.29, 0.57].map(percent)).toEqual([
      '89%',
      '89%',
      '90%',
      '100%',
      '29%',
      '57%',
    ]);
    // Whole numbers of a hundred always come out as themselves.
    const hundredths = Array.from({ length: 101 }, (_, right) => percent(right / 100));
    expect(hundredths).toEqual(Array.from({ length: 101 }, (_, right) => `${right}%`));
  });

  test('says how many were right, wrong and asked for, and they add up', () => {
    const level = findLevel(4);
    const said = (counts: [number, number], requests: number) => {
      const card = cardWith(level, { counts });
      for (let one = 0; one < requests; one++) {
        addNote(card, level, { type: 'aid-asked-for', aid: 'running count' });
      }
      return tallyText(gradesOf(card, level).counts!);
    };
    expect([said([20, 0], 0), said([18, 2], 0), said([18, 2], 1), said([18, 0], 3)]).toEqual([
      '20 right, 0 wrong',
      '18 right, 2 wrong',
      '18 right, 2 wrong, 1 asked for',
      '18 right, 3 asked for',
    ]);
  });

  test('says in numbers what wasn’t enough, and names a skill instead of the grade it’s about', () => {
    const level = findLevel(8);
    const why = (tried: Tried, skills: Partial<Record<SkillLine, Tally>> = {}) => {
      const good: Tried = { counts: [100, 0], bets: [100, 0], plays: [100, 0] };
      const card = withSkills(level, cardWith(level, { ...good, ...tried }));
      Object.assign(card.skills, skills);
      return failedText(card, level);
    };
    expect(why({})).toEqual([]);
    expect(why({ counts: [90, 10] })).toEqual(['Your count was 90% right. It takes 95%.']);
    expect(why({ plays: [97, 3] })).toEqual(['Your plays were 97% right. It takes 98%.']);
    // The numbers are right beside it, so several of them don't have to be said one by one.
    expect(why({ counts: [90, 10], bets: [80, 20], plays: [97, 3] })).toEqual([
      'Your count, bets and plays weren’t good enough.',
    ]);
    const half = 'It takes at least half.';
    // Of 100 bets 20 were wrong. With those 15 right it would have been enough, and with 14 not.
    expect(why({ bets: [80, 20] }, { 'raised bets': { right: 0, asked: 15 } })).toEqual([
      'You raised your bet at 0 of 15 good counts.',
      half,
    ]);
    expect(why({ bets: [80, 20] }, { 'raised bets': { right: 0, asked: 14 } })).toEqual([
      'Your bets were 80% right. It takes 95%.',
      'You raised your bet at 0 of 14 good counts.',
      half,
    ]);
    // Somebody who asked for the advice each time did raise it, but not by themselves.
    const asked = withSkills(level, cardWith(level, { bets: [80, 20] }));
    Object.assign(asked.skills, { 'raised bets': { right: 0, asked: 15 } });
    asked.requests['bet advice'] = 15;
    expect(failedText(asked, level)).toContain(
      'You raised your bet without asking at 0 of 15 good counts.',
    );
    expect(why({ plays: [97, 3] }, { 'count-based plays': { right: 1, asked: 3 } })).toEqual([
      'Where the count overrules the chart, you got 1 of 3 plays.',
      half,
    ]);
    expect(why({ plays: [97, 3] }, { 'other count-based plays': { right: 0, asked: 3 } })).toEqual([
      'Apart from standing on 16 against a 10, you got 0 of 3 count-based plays.',
      half,
    ]);
    // With both of these right it would still have been only 97%.
    expect(why({ plays: [95, 5] }, { 'count-based plays': { right: 1, asked: 3 } })).toEqual([
      'Your plays were 95% right. It takes 98%.',
      'Where the count overrules the chart, you got 1 of 3 plays.',
      half,
    ]);
    expect(why({ counts: [90, 10] }, { 'true counts': { right: 0, asked: 4 } })).toEqual([
      'Your count was 90% right. It takes 95%.',
      'Where you have to divide, you got 0 of 4 true counts.',
      half,
    ]);
    expect(why({}, { 'other count-based plays': { right: 0, asked: 2 } })).toEqual([
      'Apart from standing on 16 against a 10, you got 0 of 2 count-based plays.',
      half,
    ]);
    const plays = {
      'count-based plays': { right: 1, asked: 3 },
      'other count-based plays': { right: 0, asked: 2 },
    };
    expect(why({}, plays)).toEqual([
      'Where the count overrules the chart, you got 1 of 3 plays.',
      half,
    ]);
    const tray = findLevel(7);
    const decks = (early: number, late: number) => {
      const card = withSkills(tray, cardWith(tray, { counts: [100, 0], bets: [100, 0] }));
      card.skills['decks left early'] = { right: early, asked: 3 };
      card.skills['decks left late'] = { right: late, asked: 4 };
      return failedText(card, tray);
    };
    expect(decks(1, 2)).toEqual([
      'Early in the shoe, 1 of 3 answers for the decks left were right.',
      half,
    ]);
    expect(decks(2, 1)).toEqual([
      'Late in the shoe, 1 of 4 answers for the decks left were right.',
      half,
    ]);
    expect(decks(0, 1)).toEqual(['1 of 7 answers for the decks left were right.', half]);
    // A skill that failed says nothing about another grade.
    expect(why({ bets: [80, 20] }, { 'count-based plays': { right: 0, asked: 1 } })).toEqual([
      'Your bets were 80% right. It takes 95%.',
      'Where the count overrules the chart, you got 0 of 1 plays.',
      half,
    ]);
  });

  test('says which lines leave out the first hands, and nothing when none does', () => {
    const text = (level: number, ...back: Aid[]) => notCountedText(findLevel(level), back);
    const but = (what: string) =>
      `The first 20 hands don’t count for ${what}, because help was on the table.`;
    // At level 8 the play advice is always there at first. The running count shows no skill by itself.
    expect(text(8)).toBe(but('the plays'));
    expect(text(8, 'running count')).toBe(but('the plays'));
    expect(text(8, 'true count')).toBe(but('the true counts and the plays'));
    expect(text(9, 'true count', 'bet advice', 'play advice')).toBe(
      but('the true counts, raising your bet and the plays'),
    );
    expect(text(7, 'bet advice')).toBe(but('raising your bet'));
    // Nothing ever helps with the decks left.
    expect(text(7, 'true count')).toBe(but('the true counts'));
    expect([text(7), text(9), text(9, 'running count'), text(6, 'running count')]).toEqual([
      null,
      null,
      null,
      null,
    ]);
    // At level 6 these are there all the time, so they count.
    expect(text(6, 'true count', 'bet advice')).toBeNull();
  });

  test('says what help comes back, or how to use what never went', () => {
    const back = (number: number, aids: Aid[]) => backText(findLevel(number), aids);
    expect(back(8, [])).toEqual([]);
    expect(back(8, ['running count'])).toEqual([
      'The running count is there for the first 20 hands.',
    ]);
    expect(back(8, ['running count', 'bet advice'])).toEqual([
      'The running count and bet advice are there for the first 20 hands.',
    ]);
    expect(back(6, ['running count', 'bet advice'])).toEqual([
      'The bet advice is on the table the whole time. When it goes up, bet that much.',
      'The running count is there for the first 20 hands.',
    ]);
    // Every aid that's ever there for a whole level has something to say.
    const whole = LEVELS.flatMap((level) => AIDS.filter((aid) => level.aids[aid] === 'always'));
    expect(new Set(whole).size).toBe(4);
    for (const level of LEVELS) {
      const always = AIDS.filter((aid) => level.aids[aid] === 'always');
      expect(backText(level, always).every((line) => line.includes('the whole time'))).toBe(true);
    }
  });

  test('says how often help was asked for, because that’s a wrong answer each time', () => {
    const asked = (...times: number[]) => {
      const requests = Object.fromEntries(AIDS.map((aid, index) => [aid, times[index]!]));
      return askedText({ ...newReportCard(), requests: requests as ReportCard['requests'] });
    };
    expect(asked(0, 0, 0, 0, 0)).toEqual([]);
    // The card values, the running count and the true count all help with the count.
    expect(asked(1, 2, 3, 0, 0)[0]).toContain('with the count 6 times.');
    expect(asked(0, 0, 1, 17, 2)).toEqual([
      'You asked for help with the count once. That counts as a wrong answer.',
      'You asked for help with a bet 17 times. Each one counts as a wrong answer.',
      'You asked for help with a play 2 times. Each one counts as a wrong answer.',
    ]);
  });

  test('gives the chance of going broke as finely as it’s known, and never as nothing', () => {
    expect([0, 0.0049, 0.005, 0.256, 0.9949, 0.995, 1].map(brokeChanceText)).toEqual([
      'Less than 1%',
      'Less than 1%',
      'About 1%',
      'About 26%',
      'About 99%',
      'More than 99%',
      'More than 99%',
    ]);
  });

  test('keeps what was won apart from what was lent', () => {
    const level = findLevel(6);
    const money = { won: dollars(-1_500), lent: dollars(1_000), has: dollars(1_500) };
    expect(moneyAfter(level, { ...money, owes: dollars(1_800) })).toEqual([
      'At the table you lost $1,500.',
      'Earl lent you $1,000 on the way.',
      'You have $1,500.',
      'You owe Earl $1,800.',
    ]);
    expect(moneyAfter(level, { won: 750, lent: 0, has: 200_750, owes: 0 })).toEqual([
      'At the table you won $7.50.',
      'You have $2,007.50.',
    ]);
    expect(moneyAfter(findLevel(1), { won: 0, lent: 0, has: 100, owes: 0 })).toEqual([
      'At the table you came out even.',
    ]);
    expect(moneyAfter(findLevel(1), { won: 300, lent: 5, has: 100, owes: 0 })).toEqual([
      'At the table you won 3 matchsticks.',
    ]);
  });
});

describe('what went wrong', () => {
  test('is said with what was right: a count', () => {
    const decks = check(false, 'decks left');
    const half: Note = { ...decks, grade: { right: false, answer: 3, best: 1.5 } };
    expect(wrong(8, check(false), check(false, 'true count'), half)).toEqual([
      'Running count: you said +5, and it was +4.',
      'True count: you said +5, and it was +4.',
      'Decks left: you said 3, and it was 1½.',
    ]);
  });

  test('is said with what was right: a bet', () => {
    const [five, six] = [findLevel(5), findLevel(6)];
    expect(wrong(5, bet(five, 1, 3))).toEqual([
      'You bet $5 at a running count of +3. That’s a good count: $10 or more.',
    ]);
    expect(wrong(6, bet(six, 8, -2), bet(six, 1.4, 5))).toEqual([
      'You bet $200 at a true count of −2. The smallest bet was right: $25.',
      'You bet $35 at a true count of +5. That’s a good count: $50 or more.',
    ]);
    // Where two readings of the tray put the count on both sides, neither end is wrong.
    const either = bet(six, 1.4, 2);
    if (either.type === 'bet') Object.assign(either.grade, { smallestIsRight: true });
    expect(wrong(6, either)).toEqual([
      'You bet $35 at a true count of +2. Right: $25, or $50 or more.',
    ]);
  });

  test('is said with what was right: a play, and why when it’s the count', () => {
    const [four, eight] = [findLevel(4), findLevel(8)];
    const soft = { hand: 'A 8', dealer: '8' };
    const ace = { hand: '10 9', dealer: 'A' };
    expect(
      wrong(4, play(four, 'hit', EASY), play(four, 'hit', soft), play(four, 'hit', ace)),
    ).toEqual([
      'You hit 20 against a 6. Right: stand.',
      'You hit soft 19 against an 8. Right: stand.',
      'You hit 19 against an ace. Right: stand.',
    ]);
    expect(wrong(8, play(eight, 'hit', SIXTEEN, 5), play(eight, 'stand', SIXTEEN, -5))).toEqual([
      'You hit 16 against a 10. Right: stand, because the true count was 0 or more.',
      'You stood on 16 against a 10. Right: hit, because the true count was below 0.',
    ]);
  });

  test('is said with both plays that were right, where the count is on either side of the line', () => {
    // With 65 cards left, 5 is a true count of 4 by a deck and a quarter, and of 3 by one and a half.
    const FIFTEEN = { hand: '10 5', dealer: '10', inShoe: 65 };
    const level = findLevel(8);
    const note = play(level, 'stand', FIFTEEN, 5);
    if (note.type === 'play') Object.assign(note.grade, { right: false, answer: 'double' });
    expect(wrong(8, note)).toEqual([
      'You doubled 15 against a 10. Right: hit or stand, because the true count was close to +4.',
    ]);
  });

  test('is said with both plays that were right, where two charts disagree', () => {
    const six = findLevel(6);
    const sixes = { hand: '6 6', dealer: '2' };
    expect(wrong(6, play(six, 'stand', sixes))).toEqual([
      'You stood on 12 against a 2. Right: hit or split.',
    ]);
  });

  test('is said with what was right: insurance, before the count matters and after', () => {
    const [seven, eight] = [findLevel(7), findLevel(8)];
    expect([
      ...wrong(7, insurance(seven, true, 5)),
      ...wrong(8, insurance(eight, true, 0), insurance(eight, false, 5)),
    ]).toEqual([
      'You took insurance. By the chart you never do.',
      'You took insurance. It takes a true count of +3.',
      'You turned down insurance. From a true count of +3 you take it.',
    ]);
  });
});

test('nothing that’s said around a level gives the player a gender', () => {
  const all: Aid[] = ['running count', 'true count', 'bet advice', 'play advice'];
  const card = newReportCard();
  for (const aid of all) card.requests[aid] = 1;
  const said = [
    ...LEVELS.flatMap((level) => marksText(level)),
    ...[...LEVELS, LAST_NIGHT].flatMap((level) => [
      level.skill,
      placeText(level),
      ...helpText(level, []),
      ...helpText(level, all),
      ...moneyBefore(level, 100, 100, 100),
      ...moneyAfter(level, { won: -100, lent: 100, has: 100, owes: 100 }),
      loanText(100, 100),
      moreMatchesText(100),
      ...meantimeAfter(level.level).lines,
      meantimeAfter(level.level).brings('$100'),
      ...failedText({ ...card, bets: { right: 0, asked: 9 } }, level),
      ...backText(level, all),
    ]),
    ...[5, 6, 7, 8, 9]
      .map(comingAfter)
      .flatMap((coming) => [
        coming.title,
        ...coming.lines,
        coming.meanwhile,
        ...waitingText(coming, 100, 100, 'for a week'),
      ]),
    ...askedText(card),
    goesOnText(0),
    goesOnText(2),
    notCountedText(findLevel(9), all) ?? '',
  ];
  const earl = (text: string) => (genderedWords(text).length > 0 ? 'earl' : undefined);
  expect(said.flatMap((text) => playerProblems(text, earl(text)))).toEqual([]);
  // The only one who's ever "him" is Earl, right after he's been named.
  const his = said.filter((text) => genderedWords(text).length > 0);
  expect(new Set(his.map((text) => text.replace(/[\d$,.]+/g, '')))).toEqual(
    new Set(['Earl lent you  You owe him  and your grades stay as they are']),
  );
});
