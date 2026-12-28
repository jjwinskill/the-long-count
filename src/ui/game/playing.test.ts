import { expect, test } from 'vitest';
import { decksOf } from '../../engine/card.ts';
import { dollars } from '../../engine/money.ts';
import { LAS_VEGAS, RENO } from '../../engine/rules.ts';
import { STAGES, stageOf } from '../../heat/heat.ts';
import { checksAt } from '../../progress/count-check.ts';
import { gameFrom } from './playing.ts';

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
});

test('a level in the address brings that level’s checks, and what it judges by', () => {
  const at = (level: number) => {
    const { judging, betTable, playsBy, checks } = gameFrom(`?level=${level}`, () => 0).options;
    expect(checks).toEqual(checksAt(level));
    return [judging.marks, judging.within, betTable.by, playsBy];
  };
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
