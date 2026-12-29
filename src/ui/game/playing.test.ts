import { expect, test } from 'vitest';
import { decksOf } from '../../engine/card.ts';
import { dollars } from '../../engine/money.ts';
import { DEALT_BEFORE_SHUFFLE, LAS_VEGAS, RENO } from '../../engine/rules.ts';
import { heatAt, STAGES, stageOf } from '../../heat/heat.ts';
import { findLevel } from '../../progress/levels.ts';
import { CHECK_CHOICES, gameFrom, nextTable, type Chosen } from './playing.ts';

const ONE_DECK = { decks: 1, dealtBeforeShuffle: DEALT_BEFORE_SHUFFLE[1] };

test('without anything in the address it is a table in Reno, dealt from another shoe each time', () => {
  const shoes = [0.1, 0.2].map((chance) => {
    const { options } = gameFrom('', () => chance);
    expect(options).toMatchObject({ rules: RENO, smallestBet: dollars(25), others: 2 });
    return options
      .shuffle(decksOf(2))
      .map(({ rank, suit }) => rank + suit)
      .join(' ');
  });
  expect(shoes[0]).not.toBe(shoes[1]);
});

test('the address can set everything about the table', () => {
  const { options, pace, checks, reduceMotion } = gameFrom(
    '?town=las-vegas&others=9&cash=300&smallest=50&aids=a,o,g,a,o&pace=slow&checks=now-and-then&motion=reduced',
    () => 0,
  );
  expect(options).toMatchObject({
    rules: LAS_VEGAS,
    others: 4,
    cash: dollars(300),
    smallestBet: dollars(50),
    playsBy: 'chart and count',
    aids: {
      'card values': 'always',
      'running count': 'on request',
      'true count': 'gone',
      'bet advice': 'always',
      'play advice': 'on request',
    },
    checks: { every: 4, atRandom: true },
  });
  expect([pace, checks, reduceMotion]).toEqual(['slow', 'now and then', true]);
  // And each of those can be something else.
  const other = gameFrom('?decks=1&motion=full&checks=never', () => 0);
  expect([other.pace, other.checks, other.reduceMotion]).toEqual(['medium', 'never', false]);
  expect(other.options).toMatchObject({ rules: { ...RENO, ...ONE_DECK }, checks: null });
  expect(gameFrom('', () => 0)).toMatchObject({
    checks: 'every other hand',
    reduceMotion: null,
    options: { checks: { every: 2, atRandom: false } },
  });
});

test('a level in the address brings that level’s checks, and what it judges by', () => {
  const at = (level: number) => {
    const { judging, betTable, playsBy, checks } = gameFrom(`?level=${level}`, () => 0).options;
    expect(checks).toEqual(findLevel(level).checks);
    return [judging.marks, judging.within, betTable.by, playsBy];
  };
  // The last night is one too, and there's nothing after it.
  const [last, beyond] = [10, 12].map((level) => gameFrom(`?level=${level}`, () => 0).options);
  expect(last).toMatchObject({ judging: { marks: 'half', within: 0 }, checks: { every: 5 } });
  expect(beyond!.checks).toEqual(last!.checks);
  expect(gameFrom('?level=0', () => 0).options.checks).toBeNull();
  expect([5, 6, 8].map(at)).toEqual([
    ['whole', 1, 'running', 'chart'],
    ['whole', 1, 'true', 'chart'],
    ['half', 0, 'true', 'count-based plays'],
  ]);
});

test('the first shoe can be chosen, after the card that is burned, and the same seed deals the same', () => {
  const deal = () => {
    const { options } = gameFrom('?shoe=A,10 6&seed=4', () => 0);
    return [1, 2].map(() => options.shuffle(decksOf(2)).map(({ rank, suit }) => rank + suit));
  };
  const [first, second] = deal();
  expect(first!.slice(1, 4).map((card) => card.slice(0, -1))).toEqual(['A', '10', '6']);
  expect(first!.toSorted()).toEqual(
    decksOf(2)
      .map(({ rank, suit }) => rank + suit)
      .toSorted(),
  );
  expect(second!.slice(1, 4).map((card) => card.slice(0, -1))).not.toEqual(['A', '10', '6']);
  expect(deal()).toEqual([first, second]);
  const [one, other] = [1, 2].map((seed) =>
    gameFrom(`?seed=${seed}`, () => 0).options.shuffle(decksOf(2)),
  );
  expect(one).not.toEqual(other);
  expect(() => gameFrom('?shoe=A,1', () => 0)).toThrow('"1" isn\'t a card');
});

test('the address says who is in the pit, whether they watch, and where they start', () => {
  const at = (search: string) => {
    const { boss, heat, remembered } = gameFrom(search, () => 0).options;
    return [boss, heat, remembered && stageOf(remembered)];
  };
  expect(['', '?town=hot-springs', '?town=las-vegas', '?heat=off'].map(at)).toEqual([
    ['gus', true, undefined],
    ['dub', true, undefined],
    ['pruitt', true, undefined],
    ['gus', false, undefined],
  ]);
  expect(STAGES.map((stage) => at(`?heat=${stage.replaceAll(' ', '-')}`)[2])).toEqual([...STAGES]);
  // Nobody's watched before level 7, unless the address asks for it.
  expect(['?level=6', '?level=7', '?level=5&heat=closer'].map(at)).toEqual([
    ['gus', false, undefined],
    ['gus', true, undefined],
    ['gus', true, 'closer'],
  ]);
});

test('what the stranger says is up to chance too, but never moves a card or a count check', () => {
  const numbers = (which: 'chatter' | 'random') => {
    const { options } = gameFrom('?seed=4', () => 0);
    return Array.from({ length: 5 }, options[which]);
  };
  expect(numbers('chatter')).toEqual(numbers('chatter'));
  expect(numbers('chatter')).not.toEqual(numbers('random'));
});

test('each town has the sound of its own room, and it’s Reno if the address says nothing', () => {
  const at = (search: string) => gameFrom(search, () => 0).place;
  expect(['', '?town=reno', '?town=hot-springs', '?town=las-vegas', '?town=paris'].map(at)).toEqual(
    ['reno', 'reno', 'club', 'stripCasino', 'reno'],
  );
});

test('the next table is the same again, but for what the player brings and has chosen since', () => {
  // A table where nothing is as usual, so that anything that's lost on the way shows.
  const search =
    '?town=las-vegas&decks=6&level=9&others=4&cash=300&smallest=50&aids=a,o,g,a,o&heat=closer&seed=5';
  const game = gameFrom(search, () => 0);
  const brings = { cash: dollars(1_234), remembered: heatAt('glancing') };
  const { aids, heat } = game.options;
  const same: Chosen = { pace: game.pace, aids, checks: game.checks, heat };
  expect(nextTable(game, same, brings)).toEqual({
    ...game.options,
    brings: brings.cash,
    remembered: brings.remembered,
  });
  // The level's own checks, and not the choice that the settings show in their place.
  expect(nextTable(game, same, brings).checks).toEqual(findLevel(9).checks);

  const others: Chosen = {
    pace: 'tap',
    aids: { ...aids, 'running count': 'gone', 'true count': 'always' },
    checks: 'every hand',
    heat: false,
  };
  expect(nextTable(game, others, brings)).toEqual({
    ...game.options,
    brings: brings.cash,
    remembered: brings.remembered,
    aids: others.aids,
    checks: CHECK_CHOICES['every hand'],
    heat: false,
  });
});
