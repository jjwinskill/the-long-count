import { describe, expect, test } from 'vitest';
import { dollars } from '../../engine/money.ts';
import { findLevel, FINISHED_LEVEL } from '../../progress/levels.ts';
import { goOn, isWaiting, newStory, storyFromReno } from '../../progress/story.ts';
import { SCENES } from '../../story/scenes.ts';
import { TALK } from '../game/dealer-words.ts';
import { LESSONS } from '../lessons/lessons.ts';
import { textsIn } from '../lessons/problems.ts';
import { Student } from '../lessons/testing/student.ts';
import { BROKE } from './broke.ts';
import { PARTS, partsFor, type Part } from './parts.ts';
import { Player } from './testing/robot.ts';
import { meantimeAfter, RENO_BRINGS } from './words.ts';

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
/** The same without the replies and what comes of them, so what everybody gets to hear. */
function alwaysSaidIn(id: string) {
  return SCENES.get(id)!.panels.flatMap(({ steps }) =>
    steps.flatMap((step) => ('say' in step ? [{ who: step.who ?? null, say: step.say }] : [])),
  );
}
const lessonsIn = (level: number) =>
  named(PARTS[level]!.before!).flatMap((name) => /^lesson (.+)/.exec(name)?.[1] ?? []);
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
    const lessons = lessonsIn(6);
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

test('Lorraine teaches in Reno, in her room or at the table, and Earl only what he promised', () => {
  for (const [name, { who = 'earl', motel = false, kitchen }] of LESSONS) {
    const level = [1, 2, 3, 4, 5, 6, 7, 8].find((one) => lessonsIn(one).includes(name))!;
    const where = motel ? 'motel' : level > 5 ? 'casino' : 'before';
    const usual = level > 5 ? ['lorraine', 'motel'] : ['earl', 'before'];
    const others: Record<string, string[]> = {
      // Where Gus is, and nowhere else.
      gus: ['lorraine', 'casino'],
      'sit-or-walk': ['lorraine', 'casino'],
      'insurance-now': ['earl', 'motel'],
    };
    expect([name, who, where]).toEqual([name, ...(others[name] ?? usual)]);
    // Nobody in Reno has a kitchen.
    if (level > 5) expect([name, kitchen]).toEqual([name, undefined]);
  }
});

describe('what comes before level 7', () => {
  test('is why she’s still there, the tray, half decks, and what to do about Gus', () => {
    expect(named(PARTS[7]!.before!)).toEqual([
      'scene one-week',
      'lesson the-tray',
      'lesson half-decks',
      'lesson gus',
      'lesson sit-or-walk',
    ]);
    expect(linesOf('one-week').every(({ place }) => place === 'motel')).toBe(true);
  });

  test('takes up that she said one week, and gives a reason in her own words that isn’t a reply', () => {
    expect(linesOf('reno-meeting').at(-1)!.say).toContain('One week, {name}.');
    const always = alwaysSaidIn('one-week');
    expect(always[0]!.say).toContain('One week, she said. That was in April');
    expect(always[1]!.say).toContain('Her suitcase is still packed.');
    const hers = always.filter(({ who }) => who === 'lorraine').map(({ say }) => say);
    expect(hers.join(' ')).toContain(
      'The last time I took my eyes off you, the police had my card room by morning. I’ve had four years of wondering where you are. This time I’m staying where I can see you.',
    );
    // It's been weeks by then, as the page after level 6 says.
    expect(meantimeAfter(6).title).toBe('Weeks of play');
  });
});

describe('what comes before level 8', () => {
  test('is the truce, what Earl has to take back, and the other four plays', () => {
    expect(named(PARTS[8]!.before!)).toEqual([
      'scene the-truce',
      'lesson insurance-now',
      'lesson sixteen-fifteen',
      'lesson twelve',
      'lesson by-heart',
    ]);
    expect(linesOf('the-truce').every(({ place }) => place === 'motel')).toBe(true);
  });

  test('is a truce in which each of them still says that it was the other one', () => {
    const said = alwaysSaidIn('the-truce').map(({ say }) => say);
    expect(said.join(' ')).toContain('I still say it was you. You still say it was me.');
    expect(said.join(' ')).toContain('not one word about St. Louis');
    // Earl isn't told what it's about.
    const at = (text: string) => said.findIndex((say) => say.includes(text));
    expect(at('he goes to see about some ice')).toBeLessThan(at('St. Louis'));
    expect(at('he goes to see about some ice')).toBeGreaterThan(0);
  });

  test('has Earl say that “never take it” has changed, as he promised at level 1', () => {
    const texts = (name: string) => LESSONS.get(name)!.steps.flatMap(textsIn);
    expect(texts('insurance').at(-1)).toBe('Never take it. If that ever changes, I’ll tell you.');
    const first = LESSONS.get('insurance-now')!.steps[0]!;
    expect(first.say).toMatch(
      /^I said never take insurance, and that I’d tell you if that changed\./,
    );
    expect(first).toMatchObject({ ask: 'play', right: 'insurance' });
    // And before that, for whoever has skipped it there, in the scene.
    const earl = linesOf('the-truce').filter(({ who }) => who === 'earl');
    expect(earl.at(-1)!.say).toMatch(
      /I always say never take insurance\. That was before you could count\.$/,
    );
  });
});

describe('the second ejection', () => {
  const HEAT = [true, false];

  test('comes for everybody who passes level 8, with the pit boss switched off too, and for nobody else', () => {
    for (const heat of HEAT) {
      for (const cash of [0, 9_000, 250_000]) {
        const player = new Player({}, 8, 3, () => ({ heat, talk: true }));
        player.playTo('report card');
        Object.assign(player.story, { cash: dollars(cash) });
        player.playTo('montage');
        expect([player.story.level, player.sitting]).toEqual([9, null]);
        expect(named(partsFor(player.story, PLAYING, heat))).toEqual(['scene shown-out']);
      }
    }
    // Whoever fails only tries again.
    const failed = new Player({ neverRaises: true }, 8, 3);
    failed.playTo('report card');
    failed.playTo('lesson');
    expect(failed.story.level).toBe(8);
    expect(named(partsFor(failed.story, PLAYING))).not.toContain('scene shown-out');
  });

  test('never says how the night went, or that a bet gave the player away', () => {
    // It could have gone either way, and with the pit boss switched off nobody has looked at a bet.
    expect(saidIn('shown-out')).not.toMatch(/\b(?:won|winning|lucky|bets?|betting|jump\w*)\b/i);
    // Everybody who gets there has looked at the tray, or they'd have failed level 7.
    expect(findLevel(7).skillLines).toContain('decks left late');
    expect(saidIn('shown-out')).toContain('You look at the tray.');
  });

  test('is one that Lorraine could have walked away from, and didn’t', () => {
    const always = alwaysSaidIn('shown-out').map(({ say }) => say);
    const at = (text: string) => {
      const found = always.findIndex((say) => say.includes(text));
      expect([text, found >= 0]).toEqual([text, true]);
      return found;
    };
    expect(at('nobody has ever seen the two of you talk')).toBeLessThan(
      at('Lorraine could finish her drink and walk out the front.'),
    );
    expect(at('She puts it down.')).toBe(
      at('Lorraine could finish her drink and walk out the front.') + 1,
    );
    expect(at('I’ve been counting your cards since May, Gus.')).toBeGreaterThan(
      at('She puts it down.'),
    );
    expect(at('nobody in it knew that she could count')).toBeGreaterThan(
      at('I’ve been counting your cards'),
    );
    // And she hasn't changed her mind about anything.
    expect(at('I still say it was you, {name}.')).toBeGreaterThan(
      at('nobody in it knew that she could count'),
    );
  });

  test('sends them somewhere else for the weeks that the page after it pays for', () => {
    expect(saidIn('shown-out')).toContain('Up at Lake Tahoe there’s a whole street that hasn’t.');
    expect(meantimeAfter(8).title).toBe('Up at the lake');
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

  test('is never in the same picture as the player’s table there, once Gus has begun to ask', () => {
    // He told Gus that they had never met.
    expect(saidIn('one-week')).toContain('I said we’d never met.');
    const inThere = linesOf('shown-out').filter(({ place }) => place === 'reno');
    expect(inThere.filter(({ who }) => who === 'earl')).toEqual([]);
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
        /Calloway|Pruitt|set (?:you|us|them) up|neither of|same sum|wasn’t (?:her|you|me)|innocent|believe you|was wrong about/i.test(
          text,
        ),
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
  for (const level of [6, 7, 8]) expect(TALK[level]).toBeUndefined();
});

describe('the finished story', () => {
  test('goes on to the end of Reno, and waits there', () => {
    expect(FINISHED_LEVEL).toBe(8);
    const player = new Player({}, 6, 5);
    for (const next of [7, 8, 9]) {
      player.playTo('montage');
      // What it paid comes first.
      expect([player.story.level, isWaiting(player.story)]).toEqual([next, false]);
      player.playTo('lesson');
      expect([next, isWaiting(player.story)]).toEqual([next, next === 9]);
      expect(player.story.cash).toBeGreaterThanOrEqual(findLevel(next).minimumCash);
    }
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
