import { describe, expect, test } from 'vitest';
import { LAST_NIGHT, LEVELS, MONEY_LEVELS } from '../../progress/levels.ts';
import { stakeAt } from '../../progress/story.ts';
import { withLoan } from '../../story/loans.ts';
import { next, resume, start, type Bookmark } from '../../story/reader.ts';
import { SCENES } from '../../story/scenes.ts';
import { amountText } from '../../table/words.ts';
import { BROKE, brokeScene } from './broke.ts';
import { Player } from './testing/robot.ts';

const LOAN = { stake: '$1,000', owed: '$3,456', shuffled: false };
const played = Object.values(BROKE).flatMap((scenes) => scenes ?? []);
const lines = (scene: string, loan = LOAN) => {
  const { panels } = withLoan(SCENES.get(scene)!, loan);
  return panels.flatMap(({ steps }) =>
    steps.flatMap((step) => ('replies' in step ? step.replies.flatMap(({ then }) => then) : step)),
  );
};
/** How many presses it takes to get to the end, answering whatever is asked first. */
const presses = (id: string) =>
  SCENES.get(id)!.panels.reduce(
    (sum, { steps }) =>
      sum +
      steps.reduce(
        (more, step) => more + ('replies' in step ? 1 + step.replies[0]!.then.length : 1),
        0,
      ),
    0,
  );

describe('a word with Earl', () => {
  test('is there at every level that’s played for money, in every town, and not in the kitchen', () => {
    const at = [...LEVELS, LAST_NIGHT].map(({ level, place }) => {
      const scene = brokeScene(place, 0);
      return [level, scene && SCENES.get(scene)!.panels[0]!.place];
    });
    expect(at).toEqual([
      [1, null],
      [2, null],
      ...[3, 4, 5].map((level) => [level, 'club']),
      ...[6, 7, 8].map((level) => [level, 'reno']),
      // No door in Las Vegas is open to him, so it's out on the street.
      [9, 'strip'],
      [10, 'strip'],
    ]);
  });

  test('gets shorter after the first time, and isn’t the same one twice in a row', () => {
    for (const { place } of MONEY_LEVELS) {
      const times = Array.from({ length: 7 }, (_, before) => brokeScene(place, before)!);
      expect(presses(times[0]!)).toBeGreaterThan(3);
      expect(presses(times[0]!)).toBeLessThan(8);
      expect(times.slice(1).map(presses)).toEqual([2, 1, 2, 1, 2, 1]);
      times.slice(1).forEach((scene, at) => expect(scene).not.toBe(times[at]));
    }
  });

  test('always says what he lends and what that comes to, and what has become of the count', () => {
    expect(new Set(played).size).toBe(9);
    const same = /the count hasn’t moved|same count/i;
    const over = /so the count’s back to zero|the count is zero/i;
    for (const id of played) {
      for (const shuffled of [false, true]) {
        const said = lines(id, { ...LOAN, shuffled })
          .map(({ say }) => say)
          .join(' ');
        const which = `${id}, ${shuffled ? 'right after a shuffle' : 'in the middle of a deck'}`;
        expect(said, which).toContain(LOAN.stake);
        expect(said, which).toContain(LOAN.owed);
        expect(said, which).not.toMatch(/[{}]/);
        expect([same.test(said), over.test(said)], which).toEqual([!shuffled, shuffled]);
        // He can't know how a hand came out, or whether the player's count was any good.
        expect(said, which).not.toMatch(/mistake|you should|you shouldn’t|grade|your count/i);
      }
    }
  });

  test('has the right amount in each place: what he hands over, and what he’s owed with it', () => {
    // Every sentence with money in it, read by somebody. The other way around, it's another debt.
    const SAID: Record<string, string[]> = {
      'broke-club': ['Here’s $1,000.', 'That makes $3,456 you owe me, and you never saw me.'],
      'broke-club-again': ['$1,000, so that’s $3,456.'],
      'broke-club-more': ['Earl already has $1,000 in his hand.', 'You owe him $3,456 now.'],
      'broke-reno': ['There’s $1,000 in that newspaper.', 'That’s $3,456 you owe me, all told.'],
      'broke-reno-again': ['$1,000, so that’s $3,456.'],
      'broke-reno-more': [
        'A newspaper lands on the next chair, with $1,000 in it.',
        'You owe Earl $3,456.',
      ],
      'broke-strip': ['Here’s $1,000.', 'That’s $3,456, and I know where you’ll be sitting.'],
      'broke-strip-again': ['$1,000.', 'That’s $3,456.'],
      'broke-strip-more': [
        'Earl holds out $1,000 before you’ve said a thing.',
        'You owe him $3,456 now.',
      ],
    };
    for (const shuffled of [false, true]) {
      const said = played.map((id) => {
        const sentences = lines(id, { ...LOAN, shuffled }).flatMap(({ say }) =>
          say.split(/(?<=[.?!]) /),
        );
        return [id, sentences.filter((one) => one.includes('$'))] as const;
      });
      expect(Object.fromEntries(said)).toEqual(SAID);
    }
  });

  test('is picked up at the same line after closing the page', () => {
    for (const id of played) {
      const scene = withLoan(SCENES.get(id)!, LOAN);
      for (let at: Bookmark | null = start(scene); at;) {
        const kept = JSON.parse(JSON.stringify(at)) as unknown;
        expect(resume(scene, kept)).toEqual(at);
        const following = next(scene, at);
        // A question stays there until it's answered.
        if (following && JSON.stringify(following) === JSON.stringify(at)) break;
        at = following;
      }
    }
  });
});

describe('going broke in the middle of a level', () => {
  /** Somebody who bets everything, at the moment their last chip is gone. */
  const broke = (level: number, seed = 41) => {
    const player = new Player({ allIn: true }, level, seed);
    player.playToTable('broke');
    return player;
  };
  const table = ({ story }: Player) => {
    const { sitting, drawn } = story.seat!;
    const { shoe, next: at } = sitting.table;
    return { shoe: shoe.slice(at), count: sitting.count, checks: sitting.checks, drawn };
  };

  test('leads back to the same table, the same shoe and the same count, at every level', () => {
    for (const { level } of MONEY_LEVELS) {
      const player = broke(level);
      const [before, card] = [table(player), structuredClone(player.story.card)];
      const { owes, cash } = player.story;
      const stake = stakeAt(LEVELS[level - 1]!);
      // Closing the page in the middle of the scene, and again right after it.
      const bookmark = { scene: 'broke-club', panel: 0, step: 1 };
      player.through.setPlace(0, bookmark);
      player.reopen();
      expect(player.sitBack().step).toBe('broke');
      expect(player.story.at.bookmark).toEqual(bookmark);
      expect([table(player), player.story.card]).toEqual([before, card]);
      player.playUntil(() => !player.isAt('broke'));
      player.reopen();
      const { story } = player;
      expect(player.sitBack()).toMatchObject({ step: 'bet', cash: stake });
      expect(table(player)).toEqual(before);
      expect(story).toMatchObject({ card, cash, owes: owes + stake, lent: stake });
      // The next time begins at its beginning.
      expect(story.at.bookmark).toBeNull();
    }
  });

  test('is known to be right after a shuffle when it is, and only then', () => {
    const seen = { fresh: 0, not: 0 };
    for (const { level } of MONEY_LEVELS) {
      for (let seed = 1; seed <= 20; seed++) {
        const { sitting, story } = broke(level, seed);
        const { table, count } = story.seat!.sitting;
        // The burn card has gone, and no other.
        const isFresh = table.next === 1;
        expect(sitting!.isFreshDeck, `level ${level}, seed ${seed}`).toBe(isFresh);
        if (isFresh) expect(count.running).toBe(0);
        seen[isFresh ? 'fresh' : 'not'] += 1;
      }
    }
    // Otherwise it would prove nothing.
    expect(Math.min(seen.fresh, seen.not)).toBeGreaterThan(5);
  });

  test('is a loan each time, however often it happens and however often the page is closed', () => {
    const [stays, leaves] = [0, 0.4].map((often) => {
      const player = new Player({ allIn: true, leaves: often }, 3, 7);
      player.playTo('report card');
      return player.story;
    });
    expect(leaves).toEqual(stays);
    const stake = stakeAt(LEVELS[2]!);
    expect(stays!.lent / stake).toBeGreaterThan(3);
    expect(stays!.owes).toBe(stays!.lent);
    expect(amountText(stake)).toBe('$200');
  });
});
