import { describe, expect, test } from 'vitest';
import { dollars } from '../../engine/money.ts';
import { findLevel, FINISHED_LEVEL } from '../../progress/levels.ts';
import { goOn, isWaiting, newStory, storyFromReno } from '../../progress/story.ts';
import { SCENES } from '../../story/scenes.ts';
import { TALK } from '../game/dealer-words.ts';
import { LESSONS } from '../lessons/lessons.ts';
import { Student } from '../lessons/testing/student.ts';
import { BROKE } from './broke.ts';
import { PARTS, partsFor, type Part } from './parts.ts';
import { Player } from './testing/robot.ts';
import { RENO_BRINGS } from './words.ts';

const PLAYING = { straight: false, before: null, from: null };

/** What each part is, in a word. */
const named = (parts: readonly Part[]) =>
  parts.map((part) =>
    'scene' in part ? `scene ${part.scene}` : 'lesson' in part ? `lesson ${part.lesson}` : 'screen',
  );

/** Every line of a scene with who says it, replies and all, in order. */
function linesOf(id: string) {
  return SCENES.get(id)!.panels.flatMap(({ place, steps }) =>
    steps.flatMap((step) =>
      ('replies' in step
        ? step.replies.flatMap(({ say, then }) => [
            { who: 'you' as const, say },
            ...then.map((line) => ({ who: line.who ?? null, say: line.say })),
          ])
        : [{ who: step.who ?? null, say: step.say }]
      ).map((line) => ({ ...line, place })),
    ),
  );
}
const saidIn = (id: string) =>
  linesOf(id)
    .map(({ say }) => say)
    .join(' ');

const IN_RENO = ['arriving-in-reno', 'reno-meeting'];

describe('what comes before level 6', () => {
  test('is a look at the place, its rule card, Lorraine, and then her four lessons', () => {
    expect(named(PARTS[6]!.before!)).toEqual([
      'scene arriving-in-reno',
      'screen',
      'scene reno-meeting',
      'lesson why-divide',
      'lesson round-down',
      'lesson the-new-bets',
      'lesson two-numbers',
    ]);
    // The card is the first thing after the place it's about, and nobody plays there before it.
    expect(linesOf('arriving-in-reno').every(({ place }) => place === 'reno')).toBe(true);
    // She teaches where nobody listens, and it's Earl who has taught everything before.
    const lessons = named(PARTS[6]!.before!).flatMap(
      (name) => /^lesson (.+)/.exec(name)?.[1] ?? [],
    );
    for (const [name, { who, motel }] of LESSONS) {
      const hers = lessons.includes(name);
      expect([name, who, motel]).toEqual([name, hers ? 'lorraine' : undefined, hers || undefined]);
    }
    expect(linesOf('reno-meeting').every(({ place }) => place === 'motel')).toBe(true);
    // Under three minutes, all of them together.
    const time = lessons.reduce((sum, name) => {
      return sum + new Student(LESSONS.get(name)!).finish().time;
    }, 0);
    expect(time / 60_000).toBeGreaterThan(2);
    expect(time / 60_000).toBeLessThan(3);
  });

  test('is only the lessons on another try', () => {
    const again = { ...newStory({ name: 'Sam', seed: 1 }, 6), triesBefore: 1 };
    const names = named(partsFor(again, PLAYING));
    expect(names).toHaveLength(4);
    expect(names.filter((name) => !name.startsWith('lesson'))).toEqual([]);
  });
});

describe('Earl in Reno', () => {
  test('may be in the casino, and says why: it’s Las Vegas that shuts its doors on him', () => {
    const lines = linesOf('arriving-in-reno');
    const gus = lines.filter(({ who }) => who === 'gus').map(({ say }) => say);
    expect(gus.join(' ')).toContain('You can have a drink, and you can stand around.');
    expect(gus.join(' ')).toContain('You don’t touch a card.');
    expect(saidIn('arriving-in-reno')).toContain('In Vegas they shut it.');
    // So whoever goes broke there gets the money inside, and in Las Vegas out on the street.
    const places = (scenes: readonly string[]) => [
      ...new Set(scenes.flatMap((id) => linesOf(id).map(({ place }) => place))),
    ];
    expect(places(BROKE.reno!)).toEqual(['reno']);
    expect(places(BROKE.stripCasino!)).toEqual(['strip']);
  });

  test('never touches a card, and is never seen to know the player', () => {
    expect(saidIn('arriving-in-reno')).toContain('you’ve never met');
    for (const id of BROKE.reno!) {
      const said = saidIn(id);
      expect([id, said]).toEqual([id, expect.stringMatching(/newspaper|Don’t turn around/)]);
      expect(said).not.toMatch(/\bhands you\b|\bdeals?\b/);
    }
    const poses = [...IN_RENO, ...BROKE.reno!].flatMap((id) =>
      SCENES.get(id)!.panels.flatMap(({ people = [], steps }) => [
        ...people.filter(({ who }) => who === 'earl').map(({ pose }) => pose),
        ...steps.flatMap((step) => ('doing' in step ? (step.doing?.earl ?? []) : [])),
      ]),
    );
    expect(new Set(poses)).toEqual(new Set(['out']));
  });

  test('says something else about Gus than he said about Dub', () => {
    const about = (id: string) => linesOf(id).filter(({ who }) => who === 'earl');
    const dub = about('the-club').map(({ say }) => say);
    expect(dub.join(' ')).toContain('So don’t give him one.');
    for (const { say } of about('arriving-in-reno')) {
      expect(dub).not.toContain(say);
      expect(say).not.toMatch(/don’t (?:give|show) him/i);
    }
  });
});

describe('Lorraine and the player', () => {
  const said = saidIn('reno-meeting');

  test('have a history that’s set up: a hustle, a bad end, and each sure that it was the other', () => {
    expect(said).toContain('a room and a little card game in St. Louis. Then the police had both.');
    expect(said).toContain('You say it was her, and she says it was you.');
    // What she thinks, she says herself.
    expect(said).toContain('Talked to any nice policemen lately?');
    // Whatever the player answers, all of it has been said: none of it is only in a reply.
    const always = SCENES.get('reno-meeting')!
      .panels.flatMap(({ steps }) => steps.flatMap((step) => ('say' in step ? step.say : [])))
      .join(' ');
    for (const part of ['nice policemen', 'St. Louis', 'Somebody had talked.', 'four years'])
      expect(always).toContain(part);
  });

  test('and not explained: nobody says who it really was, or that there’s more to it', () => {
    const everywhere = [...SCENES.keys()].map((id) => [id, saidIn(id)] as const);
    for (const [id, text] of everywhere) {
      if (id === 'opening') continue;
      expect([
        id,
        /Calloway|Pruitt|set (?:you|us|them) up|neither of|same sum|wasn’t her/i.test(text),
      ]).toEqual([id, false]);
    }
    // It's hers and the player's, so nobody else says a word about it, and Earl has no idea.
    const earl = linesOf('reno-meeting').filter(({ who }) => who === 'earl');
    expect(earl.map(({ say }) => say).at(-1)).toBe('So you two have met.');
    for (const { say } of earl) expect(say).not.toMatch(/St\. Louis|police|talked|years/);
  });
});

test('what’s said about the money before beginning in Reno is what happens to it', () => {
  const story = storyFromReno({ name: 'Sam', seed: 1 });
  expect(RENO_BRINGS.slice(0, 2)).toEqual([
    'You have $200, as everybody does at the beginning.',
    'Reno takes $2,000. Earl lends you the other $1,800, and you settle up at the end.',
  ]);
  expect([story.cash, story.owes]).toEqual([dollars(200), 0]);
  // They sit down with what Reno takes, and what was missing is owed.
  goOn(story);
  expect(story).toMatchObject({ step: 'table', cash: dollars(2_000), owes: dollars(1_800) });
});

test('nobody chats at the table in Reno, as the rule card says', () => {
  expect(TALK[6]).toBeUndefined();
});

describe('the finished story', () => {
  test('goes on to the end of level 6, and waits there', () => {
    expect(FINISHED_LEVEL).toBe(6);
    const player = new Player({}, 6, 5);
    player.playTo('montage');
    // What it paid comes first.
    expect([player.story.level, isWaiting(player.story)]).toEqual([7, false]);
    player.playTo('lesson');
    expect(isWaiting(player.story)).toBe(true);
    expect(player.story.cash).toBeGreaterThanOrEqual(findLevel(7).minimumCash);
  });

  test('has a scene and lessons before every level up to there, and none after it', () => {
    for (let level = 1; level <= FINISHED_LEVEL; level++) {
      const names = named(PARTS[level]?.before ?? []);
      expect([level, names.some((name) => name.startsWith('scene'))]).toEqual([level, true]);
      expect([level, names.some((name) => name.startsWith('lesson'))]).toEqual([level, true]);
    }
    expect(PARTS[FINISHED_LEVEL + 1]).toBeUndefined();
  });
});
