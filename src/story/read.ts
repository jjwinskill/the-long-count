import { PEOPLE, type Pose } from './art/people/index.ts';
import { PLACES } from './art/places/index.ts';
import { LONGEST_NAME, letters } from './name.ts';
import { playerProblems } from './player-words.ts';
import type { About, SceneScript } from './script.ts';

/** A scene that has been read and found right. Only `readScene` makes one. */
export type Scene = SceneScript & { readonly id: string; readonly [checked]: true };
declare const checked: unique symbol;

/** What a line can count on: where it is, and who's there. */
interface Here {
  place: unknown;
  people: readonly unknown[];
}

/** As long as a line can be and still fit under the picture on a small phone. */
export const LONGEST_LINE = 120;
export const LONGEST_REPLY = 48;
const LONGEST_VOICE = 30;
/** What `{stake}` or `{owed}` can come to. */
const LONGEST_AMOUNT = '$100,000';

/**
 * Reads a scene, or refuses it and says everything that's wrong with it. Nothing else makes a
 * scene that can be played, so no line gets past the checks, wherever it was written.
 */
export function readScene(id: string, script: unknown): Scene {
  // What's checked is a copy, and it's the copy that plays. Nothing can change it afterward.
  const copy = plainCopy(script);
  const problems = problemsIn(copy);
  if (problems.length > 0) {
    throw new Error(`The scene "${id}" can't be played:\n- ${problems.join('\n- ')}`);
  }
  return frozen({ ...(copy as SceneScript), id }) as Scene;
}

/** Only the data: whatever was clever about it is gone. */
function plainCopy(script: unknown): unknown {
  return JSON.parse(JSON.stringify(script) ?? 'null');
}

function frozen<Value>(value: Value): Value {
  if (typeof value === 'object' && value !== null) Object.values(value).forEach(frozen);
  return Object.freeze(value);
}

/** Everything that's wrong with a scene, in words its writer can use. */
export function problemsIn(script: unknown): string[] {
  const problems: string[] = [];
  const say = (where: string, what: string) => problems.push(`${where}: ${what}`);
  const lends = (script as { lends?: unknown } | null)?.lends === true;
  /** What can be filled in besides the name. */
  const amounts = lends ? ['{stake}', '{owed}'] : [];

  /** Only what's in `may` can be written here. It's what keeps a reply from leading anywhere. */
  function object(value: unknown, where: string, must: string[], may: string[] = []) {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      say(where, 'should be written as { … }.');
      return null;
    }
    for (const key of Object.keys(value)) {
      if (![...must, ...may].includes(key)) say(where, `can't have "${key}".`);
    }
    for (const key of must) {
      if ((value as Record<string, unknown>)[key] === undefined) say(where, `has no "${key}".`);
    }
    return value as Record<string, unknown>;
  }

  function list(value: unknown, where: string, least: number, most: number): unknown[] {
    if (Array.isArray(value) && value.length >= least && value.length <= most) return value;
    if (value !== undefined) {
      say(
        where,
        `should be a list of ${most === Infinity ? `at least ${least}` : `${least} to ${most}`}.`,
      );
    }
    return [];
  }

  function oneOf(value: unknown, choices: readonly string[], where: string) {
    if (value === undefined || choices.includes(value as string)) return;
    say(where, `can't be ${JSON.stringify(value)}. It can be ${choices.join(', ')}.`);
  }

  /** Plain words, no longer than this, with nothing to fill in but the name. */
  function words(value: unknown, where: string, longest: number, slots: string[] = []) {
    if (value === undefined) return;
    if (typeof value !== 'string' || value.trim() === '') {
      say(where, 'should be words.');
      return;
    }
    for (const [slot] of value.matchAll(/\{[^}]*\}?/g)) {
      if (!slots.includes(slot)) {
        say(where, `has ${slot}. Only {name} can be filled in, and only in a line or a reply.`);
      }
    }
    const filled = value
      .replaceAll('{name}', 'M'.repeat(LONGEST_NAME))
      .replace(/\{(?:stake|owed)\}/g, LONGEST_AMOUNT);
    const length = letters(filled).length;
    if (length > longest) say(where, `is ${length} letters long, and ${longest} is the most.`);
    if (/[<>]/.test(value)) say(where, 'has a < or a >. Lines are plain words.');
  }

  /** Words that don't give the player a gender. */
  function aboutOthers(value: unknown, where: string, { about, to }: Record<string, unknown> = {}) {
    if (typeof value !== 'string') return;
    for (const [key, who] of Object.entries({ about, to })) {
      for (const one of Array.isArray(who) ? (who as unknown[]) : [who]) {
        oneOf(one, [...Object.keys(PEOPLE), 'someone', 'nobody'], `${where}, ${key}`);
      }
    }
    for (const problem of playerProblems(value, about as About, to as About)) say(where, problem);
  }

  /** Which pose, and whether it can be struck here: nobody drives a kitchen. */
  function pose(who: unknown, value: unknown, where: string, place: unknown) {
    const poses: Readonly<Record<string, Pose>> | undefined =
      PEOPLE[who as keyof typeof PEOPLE]?.poses;
    if (!poses) return;
    oneOf(value, Object.keys(poses), where);
    const onlyAt = poses[value as string]?.onlyAt;
    if (onlyAt && onlyAt !== place) say(where, `can only be "${String(value)}" at ${onlyAt}.`);
  }

  function line(value: unknown, where: string, here: Here) {
    const may = ['who', 'voice', 'doing', 'about', 'to', ...(lends ? ['shuffled'] : [])];
    const read = object(value, where, ['say'], may);
    if (!read) return;
    oneOf(read.who, Object.keys(PEOPLE), `${where}, who`);
    if (read.who !== undefined && read.voice !== undefined) {
      say(where, 'has both "who" and "voice". Only one can say it.');
    }
    for (const said of [read.say, read.shuffled]) {
      words(said, where, LONGEST_LINE, ['{name}', ...amounts]);
    }
    words(read.voice, `${where}, voice`, LONGEST_VOICE);
    // "A man at the bar" says who he is by his voice, so that needs `about` too.
    aboutOthers([read.voice, read.say].filter(Boolean).join(': '), where, read);
    aboutOthers(read.shuffled, where, read);
    if (read.doing !== undefined) {
      for (const [who, does] of Object.entries(
        object(read.doing, `${where}, doing`, [], Object.keys(PEOPLE)) ?? {},
      )) {
        if (!here.people.includes(who))
          say(where, `has ${who} doing something, but ${who} isn't in the picture.`);
        pose(who, does, `${where}, doing, ${who}`, here.place);
      }
    }
  }

  function step(value: unknown, where: string, here: Here) {
    if (typeof value !== 'object' || value === null || !('replies' in value)) {
      line(value, where, here);
      return;
    }
    const read = object(value, where, ['replies']);
    list(read?.replies, `${where}, replies`, 2, 3).forEach((reply, index) => {
      const at = `${where}, reply ${index + 1}`;
      const said = object(reply, at, ['say', 'then'], ['about', 'to']);
      if (!said) return;
      words(said.say, at, LONGEST_REPLY, ['{name}']);
      aboutOthers(said.say, at, said);
      // Lines and nothing else: no more replies, no other picture, no other scene.
      list(said.then, `${at}, then`, 1, 4).forEach((after, number) =>
        line(after, `${at}, line ${number + 1}`, here),
      );
    });
  }

  function panel(value: unknown, where: string) {
    const read = object(
      value,
      where,
      ['place', 'steps'],
      ['people', 'shot', 'on', 'move', 'empty', 'shows', 'about'],
    );
    if (!read) return;
    oneOf(read.place, Object.keys(PLACES), `${where}, place`);
    oneOf(read.shot, ['wide', 'medium', 'close'], `${where}, shot`);
    oneOf(read.move, ['closer', 'left', 'right', 'still'], `${where}, move`);
    if (read.empty !== undefined && typeof read.empty !== 'boolean')
      say(where, 'has an "empty" that isn\'t true or false.');
    words(read.shows, `${where}, shows`, 300);
    aboutOthers(read.shows, where, read);
    const people = list(read.people, `${where}, people`, 0, 5).map((standing, index) => {
      const at = `${where}, person ${index + 1}`;
      const one = object(standing, at, ['who', 'pose', 'at'], ['facing', 'enters']);
      oneOf(one?.who, Object.keys(PEOPLE), `${at}, who`);
      pose(one?.who, one?.pose, `${at}, pose`, read.place);
      oneOf(one?.facing, ['left', 'right'], `${at}, facing`);
      oneOf(one?.enters, ['left', 'right'], `${at}, enters`);
      if (one && !(typeof one.at === 'number' && one.at >= 0 && one.at <= 100)) {
        say(at, 'should be at a number from 0 to 100.');
      }
      return one ?? {};
    });
    const present = people.map(({ who }) => who);
    if (new Set(present).size < present.length) say(where, 'has somebody in it twice.');
    if (read.on !== undefined && !present.includes(read.on)) {
      say(where, `looks at ${JSON.stringify(read.on)}, who isn't in the picture.`);
    }
    if (read.shot !== undefined && read.shot !== 'wide' && present.length === 0) {
      say(where, 'is a closer shot with nobody in it to look at.');
    }
    list(read.steps, `${where}, steps`, 1, Infinity).forEach((value, index) =>
      step(value, `${where}, step ${index + 1}`, { place: read.place, people: present }),
    );
  }

  if (lends && !['{stake}', '{owed}'].every((slot) => JSON.stringify(script).includes(slot))) {
    say('The scene', 'lends money, so it has to say {stake} and {owed}.');
  }
  if (lends && !JSON.stringify(script).includes('"shuffled":')) {
    say('The scene', 'lends money, so one line needs a "shuffled" for when the count is zero.');
  }
  const scene = object(script, 'The scene', ['title', 'panels'], ['lends']);
  words(scene?.title, 'The title', 60);
  aboutOthers(scene?.title, 'The title');
  list(scene?.panels, 'The scene’s panels', 1, Infinity).forEach((value, index) =>
    panel(value, `Panel ${index + 1}`),
  );
  return problems;
}
