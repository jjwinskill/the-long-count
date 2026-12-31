import { describe, expect, test } from 'vitest';
import { hiLoValue } from '../../counting/hi-lo.ts';
import { BestTime } from '../../progress/best-time.ts';
import { DeckGame } from './deck-game.ts';

/** A deck with a clock that only goes on when a card is turned. */
function sitDown({
  seed = () => 5,
  best = new BestTime(null),
}: { seed?: () => number; best?: BestTime } = {}) {
  let now = 1_000;
  const game = new DeckGame({ drawSeed: seed, now: () => now, best });
  /** Turns cards at this pace until the count is asked for. */
  const turnOn = (each = 500) => {
    let turned = 0;
    for (; game.turn(); turned++) now += each;
    return turned;
  };
  const wait = (time: number) => (now += time);
  /** The whole deck, with these mistakes in the two counts. */
  const countDown = (each = 500, off: readonly [number, number] = [0, 0]) => {
    for (const mistake of off) {
      turnOn(each);
      game.answer(game.view.running + mistake);
      game.goOn();
    }
    return game.view.end!;
  };
  return { game, best, turnOn, wait, countDown };
}

const written = ({ view }: DeckGame) => view.faceUp.map(({ rank, suit }) => rank + suit).join(' ');

describe('a deck against the clock', () => {
  test('begins face down with the clock standing still, and turns one card for each press', () => {
    const { game, turnOn } = sitDown();
    expect(game.view).toMatchObject({
      faceUp: [],
      turns: true,
      runs: false,
      asks: null,
      end: null,
    });
    expect(game.turn()).toBe(true);
    expect(game.view).toMatchObject({ turns: true, runs: true, number: 1 });
    expect(game.view.faceUp).toHaveLength(1);
    const turned = 1 + turnOn();
    expect(game.view).toMatchObject({ turns: false, runs: false, asks: 'at the stop' });
    expect(game.view.faceUp).toHaveLength(turned);
    // Nothing goes on before there's an answer.
    expect(game.turn()).toBe(false);
    expect(game.view.faceUp).toHaveLength(turned);
  });

  test('goes on right away after a right count, and after a wrong one once the cards have been seen', () => {
    const right = sitDown();
    right.turnOn();
    right.game.answer(right.game.view.running);
    expect(right.game.view).toMatchObject({ turns: true, looksAgain: false, asks: null });

    const { game, turnOn } = sitDown();
    turnOn();
    game.answer(game.view.running + 1);
    expect(game.view).toMatchObject({ turns: false, looksAgain: true, asks: null });
    expect(game.view.verdict!.again!.steps).toHaveLength(game.view.faceUp.length);
    expect(game.turn()).toBe(false);
    game.goOn();
    expect(game.view).toMatchObject({ turns: true, looksAgain: false });
    // The last card only turns up once the player is done with looking.
    turnOn();
    game.answer(game.view.running + 1);
    expect([game.view.faceUp.length, game.view.end]).toEqual([51, null]);
    game.goOn();
    expect(game.view.faceUp).toHaveLength(52);
    expect(game.view.faceUp.reduce((sum, { rank }) => sum + hiLoValue(rank), 0)).toBe(0);
    expect(game.view).toMatchObject({ turns: false, end: { result: { right: false } } });
    expect(game.turn()).toBe(false);
  });

  test('says how it went next to the best one so far, and keeps a better one at once', () => {
    const { game, best, countDown } = sitDown();
    const all = [
      countDown(800),
      (game.shuffle(), countDown(500)),
      (game.shuffle(), countDown(600)),
      (game.shuffle(), countDown(100, [0, 1])),
      (game.shuffle(), countDown(100, [-1, 0])),
    ];
    // 51 cards, and the clock stands still between the one at the stop and the next.
    expect(all.map(({ result, standing, before }) => [result.tenths, standing, before])).toEqual([
      [392, 'first', null],
      [245, 'best', 392],
      [294, 'slower', 245],
      [49, 'not right', 245],
      [49, 'not right', 245],
    ]);
    expect(best.best).toBe(245);

    // At the moment of the last answer, before anything else is pressed.
    const other = sitDown();
    other.turnOn();
    other.game.answer(other.game.view.running);
    other.turnOn();
    expect(other.best.best).toBeNull();
    other.game.answer(other.game.view.running);
    expect(other.best.best).toBe(245);
  });

  test('has another order of cards every time, and the same ones for the same seed', () => {
    const decks = (seed: () => number) => {
      const { game, turnOn } = sitDown({ seed });
      return Array.from({ length: 6 }, () => {
        turnOn();
        const cards = written(game);
        game.shuffle();
        return cards;
      });
    };
    const first = decks(() => 7);
    expect(new Set(first).size).toBe(6);
    expect(decks(() => 7)).toEqual(first);
    let drawn = 100;
    expect(decks(() => (drawn += 50))).not.toEqual(first);
    // It asks for a new seed for every deck, or somebody could write the last one down.
    expect(drawn).toBe(100 + 7 * 50);
  });

  test('is put away when nobody can see it while the clock runs, and only then', () => {
    const { game, best, turnOn, wait, countDown } = sitDown();
    game.leave();
    expect(game.view).toMatchObject({ number: 1, wasGone: false });
    game.turn();
    game.turn();
    wait(60_000);
    game.leave();
    expect(game.view).toMatchObject({ number: 2, faceUp: [], runs: false, wasGone: true });
    // While the count is asked for, and after it, the clock stands still and there's nothing to gain.
    turnOn();
    game.leave();
    expect(game.view).toMatchObject({ number: 2, asks: 'at the stop', wasGone: false });
    game.answer(game.view.running);
    game.leave();
    expect(game.view).toMatchObject({ number: 2, turns: true });
    turnOn();
    game.answer(game.view.running);
    game.leave();
    expect(game.view.end!.standing).toBe('first');
    game.shuffle();
    expect(game.view).toMatchObject({ number: 3, end: null, wasGone: false });
    expect(countDown(400).standing).toBe('best');
    expect(best.best).toBe(196);
  });

  test('tells whoever is watching about every change, and nobody about a press that did nothing', () => {
    const { game } = sitDown();
    let heard = 0;
    const stop = game.subscribe(() => (heard += 1));
    game.turn();
    game.answer(3);
    game.leave();
    expect(heard).toBe(2);
    const { view } = game;
    game.leave();
    expect([heard, game.view === view]).toEqual([2, true]);
    stop();
    game.turn();
    expect(heard).toBe(2);
  });
});
