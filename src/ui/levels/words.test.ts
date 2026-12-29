import { describe, expect, test } from 'vitest';
import { dollars } from '../../engine/money.ts';
import type { Aid } from '../../progress/aids.ts';
import { findLevel, LAST_NIGHT, LEVELS, SKILL_LINES } from '../../progress/levels.ts';
import { addNote, gradesOf, newReportCard } from '../../progress/report-card.ts';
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
} from '../../progress/testing/notes.ts';
import { genderedWords, playerProblems } from '../../story/player-words.ts';
import {
  backText,
  brokeChanceText,
  brokeText,
  failedText,
  helpText,
  marksText,
  moneyAfter,
  moneyBefore,
  percent,
  placeText,
  progressText,
  tallyText,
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
    expect([1, 3, 9].map((level) => placeText(findLevel(level)))).toEqual([
      'Earl’s kitchen table. One deck. Played for matchsticks.',
      'A club in Hot Springs. One deck. The smallest bet is $5.',
      'The Las Vegas Strip. Four decks. The smallest bet is $50.',
    ]);
  });

  test('it says what it takes, with nothing that isn’t graded', () => {
    expect(marksText(findLevel(1))).toEqual(['Plays: 90% right']);
    expect(marksText(findLevel(8))).toEqual([
      'Count: 95% right',
      'Bets: 95% right',
      'Plays: 98% right',
      'The true count, where dividing matters: at least half',
      'Raising your bet at a good count: at least half',
      'Plays only the count gets right: at least half',
    ]);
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
    expect(help(6)).toEqual(['Always there: true count and bet advice.']);
    expect(help(9)).toEqual(['None. It’s only you and the cards.']);
    expect(help(9, ['running count', 'bet advice', 'play advice'])).toEqual([
      'There for 20 hands, then only when you ask: running count, bet advice and play advice.',
      asking,
    ]);
    // One that comes back isn't there twice, and one that never went doesn't come back.
    expect(help(7, ['true count'])).toEqual([
      'There for 20 hands, then only when you ask: true count.',
      'When you ask: bet advice.',
      asking,
    ]);
    expect(help(6, ['bet advice'])).toEqual(help(6));
  });

  test('it says what the player has, what’s missing, and what they owe with that', () => {
    const [level, some] = [findLevel(6), dollars(1_200)];
    expect(moneyBefore(level, dollars(2_000), 0, 0)).toEqual([
      'You have $2,000. This level takes $2,000.',
    ]);
    expect(moneyBefore(level, some, dollars(800), 0)).toEqual([
      'You have $1,200. This level takes $2,000.',
      'Earl lends you the $800 that’s missing.',
      'You owe him $800.',
    ]);
    expect(moneyBefore(level, dollars(2_500), 0, some).at(-1)).toBe('You owe him $1,200.');
    expect(moneyBefore(level, some, dollars(800), some).at(-1)).toBe('You owe him $2,000.');
    expect(moneyBefore(findLevel(1), some, 0, 0).join()).not.toContain('$');
  });
});

describe('in the middle of a level', () => {
  test('it says how far along it is, and what it’s waiting for when it takes longer', () => {
    const level = findLevel(8);
    const card = withSkills(level, newReportCard());
    const after = (hands: number) => progressText({ ...card, hands }, level);
    expect(after(59)).toBe('Hand 59 of at least 60. It ends at a shuffle.');
    expect(after(60)).toBe('Hand 60. It ends at the next shuffle.');
    card.skills['count-based plays'] = { right: 0, asked: 0 };
    expect(after(59)).toBe('Hand 59 of at least 60. It ends at a shuffle.');
    expect(after(71)).toBe(
      'Hand 71. It goes on until this has come up: plays only the count gets right.',
    );
  });

  test('going broke says what’s lent and what’s owed then, and matchsticks cost nothing', () => {
    expect(brokeText(findLevel(6), dollars(1_000), dollars(500))).toEqual([
      'Earl lends you $1,000, and the level goes on. Your grades stay as they are.',
      'You’ll owe him $1,500.',
    ]);
    expect(brokeText(findLevel(1), dollars(200), 0)).toEqual([
      'Here are 200 matchsticks more. They cost you nothing.',
    ]);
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

  test('says which grades weren’t enough, and whether it was what the level is about', () => {
    expect([
      failedText(['counts']),
      failedText(['counts', 'bets', 'plays']),
      failedText(['raised bets', 'true counts']),
      failedText(['bets', 'raised bets']),
    ]).toEqual([
      'Not good enough yet: your count.',
      'Not good enough yet: your count, your bets and your plays.',
      'Not good enough yet: what this level is about.',
      'Not good enough yet: your bets and what this level is about.',
    ]);
  });

  test('says what help comes back, or that it never went', () => {
    expect(backText(findLevel(8), ['running count'])).toBe(
      'On the next try, the running count is there for the first 20 hands.',
    );
    expect(backText(findLevel(8), ['running count', 'bet advice'])).toBe(
      'On the next try, the running count and bet advice are there for the first 20 hands.',
    );
    expect(backText(findLevel(6), ['bet advice'])).toBe(
      'The bet advice is there to help, as before.',
    );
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
      'You hit 16 against a 10. Right: stand. From a true count of 0 it stands.',
      'You stood on 16 against a 10. Right: hit. From a true count of 0 it stands.',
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
  const said = [...LEVELS, LAST_NIGHT].flatMap((level) => [
    level.skill,
    placeText(level),
    ...marksText(level),
    ...helpText(level, []),
    ...helpText(level, all),
    ...moneyBefore(level, 100, 100, 100),
    ...moneyAfter(level, { won: -100, lent: 100, has: 100, owes: 100 }),
    ...brokeText(level, 100, 100),
    failedText(['counts', ...SKILL_LINES]),
  ]);
  const earl = (text: string) => (genderedWords(text).length > 0 ? 'earl' : undefined);
  expect(said.flatMap((text) => playerProblems(text, earl(text)))).toEqual([]);
  // The only one who's ever "him" is Earl, right after he's been named.
  const his = said.filter((text) => genderedWords(text).length > 0);
  expect(new Set(his.map((text) => text.replace(/[\d$,.]+/g, '')))).toEqual(
    new Set(['You owe him ', 'You’ll owe him ']),
  );
});
