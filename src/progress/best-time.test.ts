import { describe, expect, test } from 'vitest';
import { BestTime, TRIAL_TIME_KEPT_AS } from './best-time.ts';
import type { DeckResult } from './deck-clock.ts';

/** Another name would lose everybody's best time. */
const PLACE = 'the-long-count.best-time';

/** The browser's storage, which can be full, or gone. */
class Drawer {
  text: string | null;
  broken = false;
  constructor(text: string | null = null) {
    this.text = text;
  }
  getItem(key: string): string | null {
    if (this.broken) throw new Error('It can’t be read.');
    return key === PLACE ? this.text : null;
  }
  setItem(key: string, text: string): void {
    if (this.broken) throw new Error('There’s no room.');
    if (key === PLACE) this.text = text;
  }
}

const took = (seconds: number, right = true): DeckResult => ({
  tenths: Math.round(10 * seconds),
  right,
  last: { rank: 'J', suit: '♣' },
});

describe('the best time', () => {
  test('is the fastest deck with both counts right, and it’s there for the next page', () => {
    const drawer = new Drawer();
    const page = new BestTime(drawer);
    // Nobody is told that nothing can be kept before that has been tried.
    expect([page.best, page.isKept]).toEqual([null, true]);
    const standings = [took(20, false), took(48), took(50), took(41.3), took(41.3), took(9, false)];
    expect(standings.map((result) => page.offer(result))).toEqual([
      'not right',
      'first',
      'slower',
      'best',
      'same',
      'not right',
    ]);
    expect([page.best, page.isKept]).toEqual([413, true]);
    expect(new BestTime(drawer).best).toBe(413);
  });

  test('can’t be undone by another page that knows an older one, or none', () => {
    const drawer = new Drawer();
    const [one, other] = [new BestTime(drawer), new BestTime(drawer)];
    one.offer(took(30));
    // This one was opened before there was any, and hasn't been told since.
    expect(other.best).toBeNull();
    expect(other.offer(took(45))).toBe('slower');
    expect([other.best, new BestTime(drawer).best]).toEqual([300, 300]);
    // The other way around it's the better one that stays too.
    expect(other.offer(took(25))).toBe('best');
    expect(one.offer(took(28))).toBe('slower');
    one.readAgain();
    expect([one.best, new BestTime(drawer).best]).toEqual([250, 250]);
  });

  test('is there for as long as the page is, where nothing can be kept', () => {
    const drawer = new Drawer();
    drawer.broken = true;
    for (const page of [new BestTime(null), new BestTime(drawer)]) {
      expect(page.offer(took(33))).toBe('first');
      expect([page.best, page.isKept]).toEqual([330, false]);
      page.readAgain();
      expect([page.offer(took(35)), page.best]).toEqual(['slower', 330]);
    }
    // Once there's room again, the better of the two is kept.
    const page = new BestTime(drawer);
    page.offer(took(33));
    drawer.broken = false;
    drawer.text = JSON.stringify({ version: 1, tenths: 400 });
    page.readAgain();
    expect(page.best).toBe(330);
    page.offer(took(32));
    expect([page.isKept, new BestTime(drawer).best]).toEqual([true, 320]);
  });

  test('is none when what’s kept is damaged, and what a later version keeps beside it stays', () => {
    const nonsense = ['', '{', 'null', '7', '[]', '{"tenths":"300"}', '{"tenths":-5}'];
    for (const text of [...nonsense, '{"tenths":0}', '{"tenths":30.5}']) {
      expect([text, new BestTime(new Drawer(text)).best]).toEqual([text, null]);
    }
    const drawer = new Drawer(JSON.stringify({ version: 2, tenths: 300, decks: 'two' }));
    new BestTime(drawer).offer(took(28));
    expect(JSON.parse(drawer.text!)).toEqual({ version: 1, tenths: 280, decks: 'two' });
  });

  test('is apart from the one of somebody who tries out a level', () => {
    const texts = new Map<string, string>();
    const drawer = {
      getItem: (key: string) => texts.get(key) ?? null,
      setItem: (key: string, text: string) => void texts.set(key, text),
    };
    new BestTime(drawer).offer(took(60));
    const trial = new BestTime(drawer, TRIAL_TIME_KEPT_AS);
    expect([trial.best, trial.offer(took(4))]).toEqual([null, 'first']);
    expect([...texts.keys()]).toEqual([PLACE, 'the-long-count.trial-best-time']);
    const page = new BestTime(drawer);
    expect(page.best).toBe(600);
    // Each only hears about its own, and about somebody clearing everything.
    expect([PLACE, TRIAL_TIME_KEPT_AS, null].map((key) => page.isAt(key))).toEqual([
      true,
      false,
      true,
    ]);
    expect(trial.isAt(PLACE)).toBe(false);
  });

  test('tells whoever is listening when it changes, and only then', () => {
    const drawer = new Drawer();
    const page = new BestTime(drawer);
    let heard = 0;
    const stop = page.subscribe(() => (heard += 1));
    page.offer(took(40));
    page.offer(took(41));
    page.offer(took(5, false));
    page.readAgain();
    expect(heard).toBe(1);
    new BestTime(drawer).offer(took(39));
    page.readAgain();
    expect([heard, page.best]).toEqual([2, 390]);
    stop();
    page.offer(took(38));
    expect(heard).toBe(2);
  });
});
