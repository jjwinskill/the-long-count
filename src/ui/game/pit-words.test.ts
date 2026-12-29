import { describe, expect, test } from 'vitest';
import { LEVERS, STAGES, type Reason } from '../../heat/heat.ts';
import { dollars } from '../../engine/money.ts';
import { genderedWords, playerProblems } from '../../story/player-words.ts';
import {
  BOSS_NAMES,
  BOSSES,
  CHATTER,
  endingText,
  GAVE_YOU_AWAY,
  LEVER_DETAILS,
  LEVER_NAMES,
  NOT_NOW_WORDS,
  pitText,
} from './pit-words.ts';
import { everythingSaid } from './testing/everything-said.ts';

/** Everything the pit can ever say, with who it's about, and how it all ends. */
function fromThePit() {
  const endings = BOSSES.flatMap((boss) =>
    (Object.keys(GAVE_YOU_AWAY) as Reason[]).flatMap((reason) =>
      (['walked', 'thrown out'] as const).flatMap((how) =>
        (['after a shuffle', 'soon', null] as const).flatMap((hurry) =>
          endingText(boss, { how, reason, hurry, cash: dollars(2_000), won: -5_000 }).map(
            (text) => ({ boss, text }),
          ),
        ),
      ),
    ),
  );
  return [...everythingSaid(), ...endings];
}

test('nothing that is said at the table gives the player a gender', () => {
  const plain = [
    ...CHATTER,
    ...Object.values(LEVER_NAMES),
    ...Object.values(LEVER_DETAILS),
    ...Object.values(NOT_NOW_WORDS),
  ];
  const problems = [
    ...plain.flatMap((text) => playerProblems(text).map((problem) => `${text} ${problem}`)),
    // "He" is allowed there, because it's about the pit boss. Nothing may be said to somebody.
    ...fromThePit().flatMap(({ boss, text }) =>
      playerProblems(text, genderedWords(text).length > 0 ? boss : undefined).map(
        (problem) => `${text} ${problem}`,
      ),
    ),
  ];
  expect(problems).toEqual([]);
  // There's something to read, wherever there should be.
  expect(plain.length).toBeGreaterThan(30);
  expect([...plain, ...fromThePit().map(({ text }) => text)].filter((text) => !text)).toEqual([]);
  // And nothing but "he" and "his", or "Gus likes a man who tips" would get through.
  const others = fromThePit().flatMap(({ text }) => genderedWords(text).map(({ word }) => word));
  expect(others.filter((word) => !/^(?:he|his|him|himself)(?:'s)?$/.test(word))).toEqual([]);
});

test('what the pit boss does is never put as a number, or as anything that sounds like a meter', () => {
  const said = fromThePit().map(({ text }) => text.replace(/\$[\d,]+/g, ''));
  expect(said.length).toBeGreaterThan(300);
  const telling = /\d|percent|level|meter|points?\b|stage|suspici|\bheat\b|count/i;
  expect(said.filter((text) => telling.test(text))).toEqual([]);
  // The stranger may say any number, but never one that looks like a count.
  expect(CHATTER.filter((line) => /[+−-]\s*\d|\b(?:plus|minus|count is)\b/i.test(line))).toEqual(
    [],
  );
});

describe('the words beside the picture', () => {
  test('tell every stage from the others, for every pit boss', () => {
    for (const boss of BOSSES) {
      for (const moved of ['closer', 'back', null] as const) {
        const words = STAGES.map((stage) =>
          pitText({ boss, stage, moved, nearlyOut: null, happened: null, levers: LEVERS }),
        );
        expect(new Set(words).size).toBe(STAGES.length);
        for (const text of words) expect(text).toContain(BOSS_NAMES[boss]);
      }
    }
  });

  test('have what happened first, then what came of it, and leave out what has not changed', () => {
    const say = (change: Partial<Parameters<typeof pitText>[0]>) =>
      pitText({
        boss: 'gus',
        stage: 'closer',
        moved: null,
        nearlyOut: null,
        happened: null,
        levers: LEVERS,
        ...change,
      });
    expect([
      say({}),
      say({ moved: 'closer', happened: 'jump' }),
      say({ happened: 'jump again' }),
      say({ happened: 'tip' }),
      say({ moved: 'back', happened: 'tip again' }),
      say({ stage: 'on the phone', happened: 'tip again' }),
      say({ stage: 'on the phone', nearlyOut: 'one more hand', happened: 'jump' }),
      say({ nearlyOut: 'one more hand', levers: ['walk away', 'tip', 'drink'] }),
      say({ nearlyOut: 'one more hand', levers: ['walk away'] }),
      say({ stage: 'on the phone', nearlyOut: 'this hand' }),
      say({ stage: 'on the phone', nearlyOut: 'this hand', happened: 'jump again' }),
    ]).toEqual([
      'Gus is close enough to hear you.',
      'That was a big jump. Gus is walking this way.',
      'Another big jump. Gus is close enough to hear you.',
      'The dealer vouches for you. That helps a little.',
      'The dealer vouches again, more quietly. Gus takes a step back.',
      'The dealer vouches again, more quietly. Gus is still on the phone.',
      'One more hand and you’re out. Tip, drink, sit out or walk, now.',
      'One more hand and you’re out. Tip, drink or walk, now.',
      'One more hand and you’re out. Walk, now.',
      'This is your last hand here.',
      'Another big jump. This is your last hand here.',
    ]);
  });
});

test('the end says what the player leaves with, and what to do better, but only where there is something', () => {
  const end = (change: Partial<Parameters<typeof endingText>[1]>) =>
    endingText('gus', {
      how: 'walked',
      cash: dollars(2_350),
      won: dollars(350),
      reason: 'jump',
      hurry: null,
      ...change,
    });
  expect(end({})).toEqual([
    'You pick up your chips and walk. Nobody stops you.',
    'You have $2,350, up $350.',
  ]);
  expect(end({ won: 0 }).slice(1)).toEqual(['You have $2,350.']);
  expect(end({ won: -dollars(12.5) })[1]).toBe('You have $2,350, down $12.50.');
  expect(end({ hurry: 'after a shuffle' })[2]).toContain('right after the shuffle');
  expect(end({ hurry: 'soon' })[2]).toContain('You hardly sat down.');
  const out = end({ how: 'thrown out', hurry: 'soon' });
  expect(out[0]).toMatch(/^Gus hangs up/);
  expect(out[1]).toBe('You keep all of your cash: $2,350, up $350.');
  expect(out[2]).toContain('Doubling them and no more is just as right');
  expect(out).toHaveLength(3);
  expect(end({ how: 'thrown out', reason: null })).toHaveLength(2);
  // At the end of a level nobody has done anything wrong, whatever the pit boss saw.
  expect(end({ how: 'done', hurry: 'after a shuffle' })).toEqual([
    'The dealer shuffles, and that’s enough for tonight.',
    'You have $2,350, up $350.',
  ]);
});
