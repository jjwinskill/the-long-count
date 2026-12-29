import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { problemsIn, readScene } from './read.ts';

/** A small scene that's right, to be spoiled one way at a time. */
const good = () => ({
  title: 'A small scene',
  panels: [
    {
      place: 'kitchen',
      people: [{ who: 'earl', pose: 'deal', at: 40 }],
      steps: [
        { who: 'earl', say: 'Sit, {name}.' },
        {
          replies: [
            { say: 'Fine.', then: [{ who: 'earl', say: 'Good.' }] },
            { say: 'No.', then: [{ who: 'earl', say: 'Stand, then.' }] },
          ],
        },
        { say: 'He deals.', about: 'earl' },
      ],
    },
  ],
});

type Loose = Record<string, unknown>;

/** The first problem with a scene that has been spoiled like this. */
function spoiled(change: (parts: { scene: Loose; panel: Loose; steps: Loose[] }) => void) {
  const scene = good() as unknown as Loose;
  const panel = (scene.panels as Loose[])[0]!;
  change({ scene, panel, steps: panel.steps as Loose[] });
  return problemsIn(scene);
}

const reply = (steps: Loose[]) => (steps[1]!.replies as Loose[])[0]!;

test('a scene that’s right has nothing wrong with it', () => {
  expect(problemsIn(good())).toEqual([]);
});

test('a reply has nowhere to lead: it can only be followed by lines', () => {
  const line = { who: 'earl', say: 'Good.' };
  const attempts: Record<string, string[]> = {
    'a jump to another scene': spoiled(({ steps }) => (reply(steps).goto = 'reno-meeting')),
    'a jump written on the line after it': spoiled(
      ({ steps }) => (reply(steps).then = [{ ...line, goto: 'reno-meeting' }]),
    ),
    'a result': spoiled(({ steps }) => (reply(steps).result = 'angry')),
    'more replies': spoiled(
      ({ steps }) => (reply(steps).then = [{ replies: structuredClone(steps[1]!.replies) }]),
    ),
    'another picture': spoiled(({ steps, panel }) => (reply(steps).then = [panel])),
    'a scene that ends there': spoiled(({ steps }) => (reply(steps).then = 'end')),
    'a condition on a later line': spoiled(({ steps }) => (steps[2]!.if = 'Fine.')),
    'a jump beside the replies': spoiled(({ steps }) => (steps[1]!.next = 0)),
  };
  const allowed = Object.entries(attempts).filter(([, problems]) => problems.length === 0);
  expect(allowed).toEqual([]);
});

test('every word in a scene is checked, wherever it’s written', () => {
  const places: Record<string, string[]> = {
    'the title': spoiled(({ scene }) => (scene.title = 'Good evening, sir')),
    'a line': spoiled(({ steps }) => (steps[0]!.say = 'Sit, son.')),
    'a voice': spoiled(({ steps }) => (steps[2] = { voice: 'A man', say: 'Psst.' })),
    'a reply': spoiled(({ steps }) => (reply(steps).say = 'I’m your man.')),
    'a line after a reply': spoiled(({ steps }) => (reply(steps).then = [{ say: 'Attaboy.' }])),
    'what the picture shows': spoiled(({ panel }) => (panel.shows = 'A lady at a table.')),
  };
  const missed = Object.entries(places).filter(
    ([, problems]) => !problems.some((problem) => problem.includes('the player')),
  );
  expect(missed).toEqual([]);
});

test('a mistake is named, with where it is', () => {
  const mistakes: [string[], RegExp][] = [
    [spoiled(({ panel }) => (panel.place = 'atlantic-city')), /Panel 1, place: .*atlantic-city/],
    [spoiled(({ panel }) => (panel.people = [{ who: 'earl', pose: 'dance', at: 40 }])), /dance/],
    [spoiled(({ panel }) => (panel.people = [{ who: 'earl', pose: 'deal', at: 140 }])), /0 to 100/],
    [
      spoiled(({ panel }) => (panel.people = [{ who: 'lorraine', pose: 'drive', at: 52 }])),
      /only be "drive" at road/,
    ],
    [spoiled(({ panel }) => (panel.on = 'gus')), /gus.*isn't in the picture/],
    [spoiled(({ steps }) => (steps[0]!.doing = { gus: 'phone' })), /gus isn't in the picture/],
    [spoiled(({ steps }) => (steps[0]!.say = 'Hello, {nmae}.')), /\{nmae\}/],
    [spoiled(({ steps }) => (steps[2] = { voice: '{name}', say: 'Psst.' })), /only in a line/],
    [spoiled(({ steps }) => (steps[0]!.say = '')), /step 1: should be words/],
    [spoiled(({ steps }) => (steps[0]!.say = 'word '.repeat(30))), /120 is the most/],
    [spoiled(({ steps }) => (steps[0]!.voice = 'The radio')), /both "who" and "voice"/],
    [spoiled(({ steps }) => (steps[1]!.replies = [reply(steps)])), /2 to 3/],
    [spoiled(({ panel }) => (panel.steps = [])), /at least 1/],
  ];
  const unnamed = mistakes.filter(([problems, says]) => !says.test(problems.join('\n')));
  expect(unnamed).toEqual([]);
});

test('a loan is only talked about in a scene that lends, with both amounts and with what a shuffle does', () => {
  const owe = 'Here’s {stake}. You owe me {owed}.';
  const lends = (say: string, more: Loose = { lends: true }) =>
    spoiled(({ scene, steps }) => {
      Object.assign(scene, more);
      steps[0]!.say = say;
      if (more.lends) steps[0]!.shuffled = 'Back to zero.';
    });
  expect(lends(owe)).toEqual([]);
  expect(lends(owe, {}).join()).toContain('has {stake}. Only {name} can be filled in');
  expect(lends('Here’s {stake}.').join()).toContain('has to say {stake} and {owed}');
  // As long as they are with the biggest amounts there can be.
  const long = 'word '.repeat(19).trim();
  expect(lends(`{stake} {owed} ${long}.`)).toEqual([]);
  expect(lends(`{stake} {owed} ${long} word word.`).join()).toContain('120 is the most');
  // What's said instead after a shuffle is read like any other line, and has to be there.
  const after = (shuffled: string | undefined, more: Loose = { lends: true }) =>
    spoiled(({ scene, steps }) => {
      Object.assign(scene, more);
      Object.assign(steps[0]!, { say: owe, shuffled });
    }).join();
  expect(after('Back to zero.')).toBe('');
  expect(after(undefined)).toContain('needs a "shuffled"');
  expect(after('Back to zero, son.')).toContain('"son"');
  expect(after(`${long} ${long}.`)).toContain('120 is the most');
  expect(after('Back to zero.', {})).toContain('can\'t have "shuffled"');
});

test('what plays is what was checked, whatever the script does afterward', () => {
  const script = good();
  let asked = 0;
  // Another answer every time somebody looks.
  Object.defineProperty(script.panels[0]!.steps[2], 'say', {
    enumerable: true,
    get: () => (asked++ === 0 ? 'Earl deals.' : 'Your deal, sir.'),
  });
  Object.assign(script.panels[0]!.steps[2]!, { about: undefined });
  const scene = readScene('changing', script);
  const lines = () => scene.panels[0]!.steps.map((step) => ('say' in step ? step.say : 'replies'));
  expect(lines()).toEqual(['Sit, {name}.', 'replies', 'Earl deals.']);
  script.panels[0]!.steps[0]!.say = 'Sit, son.';
  expect(lines()[0]).toBe('Sit, {name}.');
  expect(() => Object.assign(scene.panels[0]!, { place: 'alley' })).toThrow(TypeError);
  // Things that look written and aren't there.
  expect(problemsIn({ title: 'Nothing', panels: undefined })).not.toEqual([]);
  expect(() => readScene('holes', { title: 'Holes', panels: Array(2) })).toThrow();
});

test('a scene with something wrong can’t be played at all', () => {
  const wrong = good();
  wrong.panels[0]!.steps[0]!.say = 'Sit, son.';
  expect(() => readScene('wrong', wrong)).toThrow(/"wrong" can't be played.*"son"/s);
  expect(readScene('right', good())).toMatchObject({ id: 'right' });
});

test('scenes are written in the scenes folder and nowhere else', () => {
  const outside = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .filter((file) => !/^story\/(scenes\/|scenes\.ts|read\.ts|script\.ts)/.test(file))
    .filter((file) => /\bSceneScript\b|\breadScene\(/.test(readFileSync(`src/${file}`, 'utf8')));
  expect(outside).toEqual([]);
});
