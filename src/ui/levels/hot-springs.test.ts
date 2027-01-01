import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { hiLoValue } from '../../counting/hi-lo.ts';
import { decksOf, RANKS, type Rank } from '../../engine/card.ts';
import { dollars } from '../../engine/money.ts';
import { AIDS, type Aid } from '../../progress/aids.ts';
import { findLevel } from '../../progress/levels.ts';
import { SaveSlot, UPGRADES } from '../../progress/save.ts';
import { newStory } from '../../progress/story.ts';
import { newStreak } from '../../progress/streak.ts';
import { SCENES } from '../../story/scenes.ts';
import { TALK } from '../game/dealer-words.ts';
import { LESSONS } from '../lessons/lessons.ts';
import { inDigits } from '../lessons/testing/numbers.ts';
import { lessonsUpTo, PARTS, partsFor, type Part } from './parts.ts';
import type { Game } from './playthrough.ts';
import { Memory, Player } from './testing/robot.ts';
import { meantimeAfter } from './words.ts';

const PLAYING = { straight: false, before: null, from: null };
const ACT = [3, 4, 5] as const;

/** What each part is, in a word. */
const named = (parts: readonly Part[]) =>
  parts.map((part) =>
    'scene' in part ? `scene ${part.scene}` : 'lesson' in part ? `lesson ${part.lesson}` : 'screen',
  );

/** The Sunday after the first full moon of spring, by the rule that every calendar is made with. */
function easter(year: number): string {
  const [golden, century, rest] = [year % 19, Math.floor(year / 100), year % 100];
  const skipped = century - Math.floor(century / 4) - Math.floor((8 * century + 13) / 25);
  const moon = (19 * golden + skipped + 15) % 30;
  const full = moon - Math.floor((golden + 11 * moon) / 319);
  const toSunday = (2 * (century % 4) + 2 * Math.floor(rest / 4) - (rest % 4) - full + 32) % 7;
  const month = Math.floor((full + toSunday + 90) / 25);
  return `${month}-${(full + toSunday + month + 19) % 32}`;
}

/** Everything that's said in a scene, with every reply. */
const saidIn = (id: string) =>
  SCENES.get(id)!
    .panels.flatMap(({ steps }) =>
      steps.flatMap((step) =>
        'replies' in step ? step.replies.flatMap(({ say, then }) => [{ say }, ...then]) : step,
      ),
    )
    .map(({ say }) => say)
    .join(' ');

describe('what comes before the levels at the club', () => {
  test('is two lessons at Earl’s, the first night out and the rule card, and then one thing at a time', () => {
    const before = ACT.map((level) => named(PARTS[level]!.before!));
    expect(before).toEqual([
      ['lesson two-at-a-time', 'lesson a-whole-hand', 'scene the-club', 'screen'],
      ['scene the-whole-deck', 'screen', 'scene after-the-deck', 'lesson to-the-shuffle'],
      ['scene closing-time', 'lesson why-bet-more', 'lesson how-much'],
    ]);
    // Earl teaches at his own table, and not at one that belongs to Dub.
    const lessons = before.flat().flatMap((name) => /^lesson (.+)/.exec(name)?.[1] ?? []);
    expect(lessons.map((name) => LESSONS.get(name)!.kitchen)).toEqual([
      'matchsticks',
      'matchsticks',
      'matchsticks',
      'dollars',
      'dollars',
    ]);
  });

  test('is only the lessons on another try, so nobody gets the rule card or a scene twice', () => {
    for (const level of ACT) {
      const again = { ...newStory({ name: 'Sam', seed: 1 }, level), triesBefore: 1 };
      const names = named(partsFor(again, PLAYING));
      expect(names.length).toBeGreaterThan(0);
      expect(names.filter((name) => !name.startsWith('lesson'))).toEqual([]);
    }
  });

  test('has the last card right: a whole deck comes to zero, and so does the one that Earl holds', () => {
    const deck = decksOf(1);
    const said = inDigits(saidIn('the-whole-deck'));
    const [, down] = /(\d+) down,/.exec(said)!;
    const [, before, after] =
      /at plus (\d+)\. Now, a whole deck comes to 0\. So the last card has to count minus (\d+)/.exec(
        said,
      )!;
    const [, rank] = /(Jack|Queen|King|Ace) of clubs\./.exec(said)!;
    expect([Number(down), Number(before)]).toEqual([deck.length - 1, Number(after)]);
    expect(deck.reduce((sum, card) => sum + hiLoValue(card.rank), 0)).toBe(0);
    expect(hiLoValue(rank![0] as Rank)).toBe(-Number(after));
    // Both answers there are to the question are right.
    const [question] = SCENES.get('the-whole-deck')!.panels[0]!.steps.slice(-1);
    const answers = 'replies' in question! ? question.replies.map(({ say }) => say) : [];
    expect(answers).toEqual(['A ten, a face or an ace.', 'A high one.']);
    const highs = RANKS.filter((one) => hiLoValue(one) === -Number(after));
    expect(highs).toEqual(expect.arrayContaining(['10', 'J', 'Q', 'K', 'A']));
    expect(highs).toHaveLength(5);
  });

  test('has nothing after the deck that says how it went, because it may have been skipped', () => {
    const { before } = PARTS[4]!;
    const names = named(before!);
    expect(names.indexOf('scene after-the-deck')).toBe(names.indexOf('screen') + 1);
    // Neither "All right" nor "right up to" is about the count.
    const said = saidIn('after-the-deck').replace('All right.', '').replace('right up to', '');
    // Neither praise nor blame, and nothing about a time or a count.
    expect(said).not.toMatch(
      /\b(?:right|wrong|count\w*|fast\w*|slow\w*|quick\w*|seconds?|minutes?|time|best|good|well|got to the end|plus|minus|zero)\b/i,
    );
    // And what comes before it promises nothing about it either.
    const last = SCENES.get('the-whole-deck')!.panels.at(-1)!.steps.at(-1)!;
    expect('say' in last && last.say).toBe('Your turn. Don’t hurry for my sake.');
  });

  test('has its days in order, from the second Saturday in March to the first of April', () => {
    // March 14, 21 and 28 of 1964 were Saturdays, and so was the last night there really was.
    const days = [14, 21, 28].map((day) => new Date(Date.UTC(1964, 2, day)).getUTCDay());
    expect(days).toEqual([6, 6, 6]);
    expect(saidIn('opening')).toContain('The first week of March, 1964.');
    expect(saidIn('the-club')).toContain('The second Saturday in March.');
    // And no other month before April.
    const months = [3, 4, 5].flatMap((level) => Object.values(TALK[level]!).flat().join(' '));
    expect(months.join(' ')).not.toMatch(/\b(?:January|February|April|June|July|August)\b/);
    expect([saidIn('the-whole-deck'), meantimeAfter(3).title].join()).toMatch(
      /A week later.*A week of play/,
    );
    expect(meantimeAfter(4).title).toBe('A week of play');
    expect(saidIn('closing-time')).toMatch(/Saturday, March 28th.*after tonight/);
    expect(saidIn('last-night')).toContain('Four days later.');
    // From the first of those Saturdays to the last.
    expect(meantimeAfter(5).lines[0]).toContain('for two weeks');
    // Easter was on the Sunday right after that night.
    expect(easter(1964)).toBe('3-29');
    expect(TALK[5]!.lines.filter((line) => /Easter/.test(line))).toEqual([
      expect.stringMatching(/^Tomorrow’s Easter\./),
    ]);
    // The calendar on the wall goes along.
    const places = ['after-the-deck', 'closing-time', 'last-night'].map(
      (id) => SCENES.get(id)!.panels.at(-1)!.place,
    );
    expect(places).toEqual(['kitchenInMidMarch', 'kitchenInLateMarch', 'kitchenInApril']);
  });
});

describe('the last night', () => {
  /** Somebody who has just passed level 5, with this much in their pocket. */
  const passed = (cash: number) => {
    const player = new Player({}, 5, 5);
    player.playTo('report card');
    Object.assign(player.story, { cash: dollars(cash) });
    player.playTo('montage');
    return player;
  };

  test('comes for everybody who passes level 5, whatever they won or lost, and before anything else', () => {
    // From a very bad night to a very good one.
    for (const cash of [0, 3, 400, 1_000, 1_650, 48_000]) {
      const { story } = passed(cash);
      expect([story.level, story.at.part]).toEqual([6, 0]);
      expect(named(partsFor(story, PLAYING))).toEqual(['scene last-night']);
      // Also for somebody who's only trying the levels out.
      expect(named(partsFor(story, { ...PLAYING, from: 5, straight: true }))).toHaveLength(1);
    }
    // And after no other level but the one where they're thrown out again.
    const others = Object.entries(PARTS).filter(([, { after }]) => after);
    expect(others.map(([level]) => level)).toEqual(['5', '8']);
  });

  test('costs nobody a cent, played or skipped, and however often the page is closed', () => {
    for (const cash of [3, 1_650]) {
      const player = passed(cash);
      const before = structuredClone(player.story);
      for (const bookmark of [{ scene: 'last-night', panel: 3, step: 1 }, null]) {
        player.through.setPlace(0, bookmark);
        player.reopen();
        expect(player.story).toEqual({ ...before, at: { part: 0, bookmark } });
      }
      player.through.finishPart(0);
      player.reopen();
      // The page with the money, and it's the same money.
      expect(player.story).toEqual({ ...before, at: { part: 1, bookmark: null } });
      player.playTo('lesson');
      expect(player.story).toMatchObject({ level: 6, cash: before.cash, owes: before.owes });
      expect(before.cash).toBeGreaterThanOrEqual(findLevel(6).minimumCash);
    }
  });

  test('never says that anybody won or lost, because it can be either', () => {
    const said = saidIn('last-night').replace('you lose your place', '');
    expect(said).not.toMatch(/\b(?:won|win|winning|winnings|lost|lose|losing|ahead|broke)\b/i);
    // What gives the player away is how they bet, and that's what the level takes.
    expect(said).toMatch(/Up a little, down a little/);
    expect(findLevel(5).skillLines).toEqual(['raised bets']);
    // And nobody has to wonder where their money went.
    expect(said).toContain('They left you every dollar.');
  });
});

describe('the help at the club', () => {
  /** The table in docs/game-design.md, row by row. */
  const design = readFileSync('docs/game-design.md', 'utf8')
    .split('## Aids\n')[1]!
    .split('\n## ')[0]!;
  const rowOf = (level: number) =>
    design
      .split('\n')
      .find((line) => line.startsWith(`| ${level} |`))!
      .split('|')
      .slice(2, -1)
      .map((cell) => cell.trim());

  /** What should be on the table by then, and what the player can ask for. */
  const should = (level: number, dealt: number) => {
    const now = AIDS.map((aid, column): [Aid, string] => {
      const cell = rowOf(level)[column]!;
      if (/^Always, then request$/.test(cell)) return [aid, dealt < 20 ? 'there' : 'on request'];
      if (/^Always/.test(cell)) return [aid, 'there'];
      return [aid, cell === 'Request' ? 'on request' : 'gone'];
    });
    return Object.fromEntries(now);
  };

  /** Looks at the table before a hand and in the middle of it, at all of these hands of a level. */
  const fades = (level: number) => () => {
    const player = new Player({}, level, 12);
    const looked: number[] = [];
    player.playTo('table');
    player.sitBack();
    for (const dealt of [0, 1, 19, 20, 21, 38]) {
      const isThen = () => player.story.card.dealt === dealt;
      const isPlaying = () => player.isAt('play') || player.isAt('insurance');
      if (!isThen() || !player.isAt('bet')) player.playUntil(() => isThen() && player.isAt('bet'));
      const betting = player.sitBack();
      player.playUntil(isPlaying);
      const playing = player.sitBack();
      const { aids } = betting;
      const isThere: Record<Aid, boolean> = {
        'card values': aids.cardValues,
        'running count': aids.running !== null,
        'true count': aids.trueCount !== null,
        'bet advice': aids.bet !== null,
        'play advice': (playing.aids.play ?? playing.aids.insurance) !== null,
      };
      const now = AIDS.map((aid) => {
        const canAsk = (aid === 'play advice' ? playing : betting).canAskFor.includes(aid);
        return [aid, isThere[aid] ? 'there' : canAsk ? 'on request' : 'gone'];
      });
      // Whoever is dealt a blackjack plays nothing, so it may be a hand or two later.
      const at = player.story.card.dealt;
      const wanted = { ...should(level, dealt), 'play advice': should(level, at)['play advice'] };
      expect([level, dealt, Object.fromEntries(now)]).toEqual([level, dealt, wanted]);
      looked.push(dealt);
    }
    expect(looked).toHaveLength(6);
  };

  // Each by itself, so that a wrong one at any of the three has a name.
  test('fades at level 3 hand by hand, the way the design says', fades(3));
  test('fades at level 4 hand by hand, the way the design says', fades(4));
  test('fades at level 5 hand by hand, the way the design says', fades(5));
});

test('Virgil deals at every level of the club and nowhere else, and knows who has been there before', () => {
  const says = (level: number, triesBefore: number) => {
    const player = new Player({}, level, 5);
    Object.assign(player.story, { triesBefore });
    player.through.goOn();
    return player.sitBack().dealer?.says ?? null;
  };
  expect(ACT.map((level) => says(level, 0))).toEqual(ACT.map((level) => TALK[level]!.hello));
  expect(ACT.map((level) => says(level, 2))).toEqual(ACT.map((level) => TALK[level]!.again));
  expect([1, 2, 6, 7, 9].map((level) => says(level, 0))).toEqual([null, null, null, null, null]);
});

describe('a game from before there was a club', () => {
  /** The same game as an older version of the page would have saved it. */
  const asSavedBy = (version: 1 | 2, game: Game): string => {
    const old = structuredClone(game);
    // Nobody talked at these tables then.
    if (old.seat) Object.assign(old.seat.sitting, { chatter: null, unsaid: [] });
    if (old.seat) old.seat.drawn.chatter = 0;
    Reflect.deleteProperty(old, 'streak');
    if (version === 1) Reflect.deleteProperty(old, 'known');
    const memory = new Memory();
    const upgrades = UPGRADES.slice(0, version - 1);
    new SaveSlot<Game>(memory, 'game', 'an-old-page', upgrades).take(old);
    return memory.getItem('the-long-count.game')!;
  };
  /** Every moment there is at a level, each as somebody who's just got there. */
  const MOMENTS: readonly [name: string, get: (player: Player) => void][] = [
    ['before it', () => {}],
    [
      'at a bet',
      (player) => player.playUntil(() => player.story.card.hands === 7 && player.isAt('bet')),
    ],
    [
      'in a hand',
      (player) => player.playUntil(() => player.story.card.hands === 9 && player.isAt('play')),
    ],
    ['at a count check', (player) => player.playToTable('check')],
    ['at the end', (player) => player.playToTable('over')],
    ['at the report card', (player) => player.playTo('report card')],
    ['after it', (player) => player.playTo('montage')],
  ];

  test('opens at every moment of levels 3 to 5, and goes on from there', () => {
    let opened = 0;
    for (const level of ACT) {
      for (const [moment, get] of MOMENTS) {
        const player = new Player({}, level, 20 + level);
        get(player);
        for (const version of [1, 2] as const) {
          const text = asSavedBy(version, player.story);
          expect(text.split(' ')[1]).toBe(String(version));
          const later = new Player({}, 1, 1);
          later.load(text);
          expect([moment, later.story]).toEqual([
            moment,
            { ...player.story, seat: later.story.seat, known: [], streak: newStreak() },
          ]);
          const { cash, step } = later.story;
          // Whatever the page would show now is there.
          expect(partsFor(later.story, PLAYING).every((part) => part)).toBe(true);
          if (step === 'table') later.sitBack();
          later.playTo(step === 'montage' ? 'lesson' : 'montage');
          expect(later.story.level).toBe(level + 1);
          expect(later.story.cash).toBeGreaterThanOrEqual(step === 'montage' ? cash : 1);
          opened += 1;
        }
      }
    }
    expect(opened).toBe(42);
  });

  test('opens at the moment somebody has gone broke, and Earl has a word with them', () => {
    const player = new Player({ allIn: true }, 4, 41);
    player.playToTable('broke');
    // What's left there from the parts before the table.
    Object.assign(player.story, { at: { part: 0, bookmark: null } });
    const later = new Player({}, 1, 1);
    later.load(asSavedBy(1, player.story));
    expect(later.sitBack().step).toBe('broke');
    later.playUntil(() => later.isAt('bet'));
    expect(later.story.lent).toBe(dollars(200));
  });
});

test('the lessons so far are all those of every level up to this one, and no others', () => {
  const upTo = (level: number) => lessonsUpTo(level).map((one) => [one.level, one.lessons.length]);
  expect(upTo(1)).toEqual([[1, 5]]);
  expect(upTo(3)).toEqual([
    [1, 5],
    [2, 2],
    [3, 2],
  ]);
  // Somebody at the end has reached every lesson there is.
  const all = lessonsUpTo(10);
  expect(all).toEqual(lessonsUpTo(8));
  expect(all.flatMap(({ lessons }) => lessons).toSorted()).toEqual([...LESSONS.keys()].toSorted());
});
