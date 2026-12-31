import { describe, expect, test } from 'vitest';
import { gradePlay } from '../../counting/grade.ts';
import type { Play } from '../../engine/events.ts';
import { HOT_SPRINGS } from '../../engine/rules.ts';
import { findLevel } from '../../progress/levels.ts';
import { paceAfter } from '../../progress/streak.ts';
import { PLAYS } from '../game/sitting.ts';
import { StandIn } from '../game/stand-in.ts';
import { aids, dealt } from '../game/testing/sit-down.ts';
import { answerAtOnce, lastAnswer } from './at-once.ts';
import { Player } from './testing/robot.ts';

/** A play that's allowed right now and wrong. Null when there's none. */
function wrongPlay(player: Player): Play | null {
  const { sitting } = player;
  const { plays } = sitting!.view;
  const { table } = sitting!.saved;
  return PLAYS.find((play) => plays![play] === null && !gradePlay(table, play, null).right) ?? null;
}

/** Somebody at this level who's about to make a mistake, once this many cards are out. */
function aboutToSlip(level: number, seed: number, cards = 0) {
  const player = new Player({}, level, seed);
  const isOut = () => player.sitting!.saved.count.seen.length >= cards;
  player.playUntil(() => player.isAt('play') && wrongPlay(player) !== null && isOut());
  return player;
}

describe('a word at once', () => {
  test('is there from the wrong play on until the cards of that hand are gone, at levels 1 to 3', () => {
    for (const level of [1, 2, 3]) {
      for (const seed of [1, 2, 3, 4]) {
        const player = aboutToSlip(level, seed);
        expect(lastAnswer(player.story.card)).toBeNull();
        const { sitting } = player;
        sitting!.play(wrongPlay(player)!);
        // Right away, before another card has moved.
        const words = lastAnswer(player.story.card);
        expect(words).toBe(answerAtOnce(player.story.card.wrong.at(-1)!.note));
        expect([typeof words, sitting!.view.inHand]).toEqual(['string', true]);
        // It's still there for somebody who closes the page and comes back.
        player.reopen();
        expect(player.sitBack().inHand).toBe(true);
        expect(lastAnswer(player.story.card)).toBe(words);
        // And heard again by whoever can't see it.
        expect(player.sitting!.view.says.words.startsWith(words!)).toBe(true);

        // A right play after it leaves it there, and then the hand is over.
        const { dealt } = player.story.card;
        player.playUntil(() => !player.sitting!.view.inHand);
        expect(player.story.card.dealt).toBe(dealt);
        // The count that's asked for then has nothing beside it that could be about it.
        expect(player.isAt('check')).toBe(level > 1);
        // And the next hand begins with nothing said.
        player.playUntil(() => player.story.card.dealt > dealt);
        expect(lastAnswer(player.story.card)).toBeNull();
      }
    }
  });

  test('isn’t heard any more by somebody who comes back once that hand is over, whenever that is', () => {
    const steps = new Set<string>();
    for (const level of [1, 2, 3]) {
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        /** The game as it was saved then, on a page of its own where everything takes its time. */
        const open = (player: Player) => {
          const one = new Player({}, level, seed);
          one.load(player.memory.getItem('the-long-count.game')!);
          const stage = new StandIn();
          return { one, stage, sitting: one.through.sitAt(stage) };
        };
        // Late in the deck, so that some of them see the dealer shuffle.
        const slips = aboutToSlip(level, seed, 26);
        const { one, stage, sitting } = open(slips);
        sitting.play(wrongPlay(slips)!);
        const words = lastAnswer(one.story.card)!;
        while (!['bet', 'broke', 'over'].includes(sitting.view.step)) {
          const { step, inHand, plays, check } = sitting.view;
          if (!inHand) {
            steps.add(step);
            expect(open(one).sitting.view.says.words, `${step}, ${level} ${seed}`).not.toContain(
              words,
            );
          }
          if (step === 'watch') stage.playback.advance(150);
          else if (step === 'insurance') sitting.insure(false);
          else if (step === 'play') sitting.play(plays!.stand === null ? 'stand' : 'hit');
          else if (check!.verdict) sitting.carryOn();
          else sitting.answer(sitting.saved.count.running);
        }
      }
    }
    // While the count is asked for, and while the dealer shuffles.
    expect([...steps].toSorted()).toEqual(['check', 'watch']);
  });

  test('is heard by somebody who can’t see it, once, at levels 1 to 3 and nowhere else', () => {
    const heard = [1, 2, 3, 4, 5, 6].map((level) => {
      const player = aboutToSlip(level, 7);
      const { sitting } = player;
      const said: string[] = [];
      sitting!.subscribe(() => {
        const { words } = sitting!.view.says;
        if (words !== said.at(-1)) said.push(words);
      });
      sitting!.play(wrongPlay(player)!);
      player.playUntil(() => !player.sitting!.view.inHand);
      const words = answerAtOnce(
        player.story.card.wrong.find(({ note }) => note.type === 'play')!.note,
      )!;
      return said.join(' ').split(words).length - 1;
    });
    expect(heard).toEqual([1, 1, 1, 0, 0, 0]);
  });

  test('gives nothing away: with other cards face down and to come, it’s the same', () => {
    const atLevel1 = (shoe: string) => {
      const level = { aids: () => aids('gone'), isOver: () => false, answer: answerAtOnce };
      const table = dealt(shoe, {
        rules: HOT_SPRINGS,
        aids: aids('gone'),
        playsBy: 'chart',
        level,
      });
      table.bet();
      table.sitting.play('stand');
      return { table, words: answerAtOnce(table.notes.at(-1)!) };
    };
    // Sixteen against a 7, with a 5 or a king to come, and a 10 or a 6 face down.
    const words = ['10 7 6 10 5', '10 7 6 6 K 5', '10 7 6 K 2 9'].map(
      (shoe) => atLevel1(shoe).words,
    );
    expect(new Set(words)).toEqual(
      new Set([
        '16 against a 7: hit. A 7 doesn’t bust often, so a hard hand hits until it has 17.',
      ]),
    );
  });

  test('changes nothing else: the hand, its grade and everything after it are as they were', () => {
    const played = (answers: boolean) => {
      const level = {
        aids: () => aids('gone'),
        isOver: () => false,
        ...(answers && { answer: answerAtOnce }),
      };
      const table = dealt('10 7 6 10 5 9 9 8 7 6 5 4', {
        rules: HOT_SPRINGS,
        aids: aids('gone'),
        playsBy: 'chart',
        level,
      });
      table.bet();
      table.sitting.play('stand');
      const said: string[] = [];
      table.sitting.subscribe(() => said.push(table.sitting.view.says.words));
      const view = { ...table.settle(), says: null };
      return { view, says: said.join(' '), notes: table.notes, events: table.events };
    };
    const [quiet, talks] = [played(false), played(true)];
    expect({ ...talks, says: '' }).toEqual({ ...quiet, says: '' });
    expect(talks.says).toContain('16 against a 7: hit.');
    expect(quiet.says).not.toContain('16 against a 7: hit.');
  });
});

describe('a dealer who speeds up', () => {
  const pace = (player: Player) =>
    paceAfter(findLevel(Math.min(9, player.story.level)), player.story.streak);

  test('is as fast after closing the page as before, whenever that is', () => {
    const player = new Player({ losesCount: 0.3 }, 4, 9);
    const seen = new Set<string>();
    for (let hand = 0; hand < 60 && player.story.step !== 'report card'; hand++) {
      player.playUntil(() => player.isAt('check') || player.story.step === 'report card');
      const before = [pace(player), structuredClone(player.story.streak)];
      player.reopen();
      expect([pace(player), player.story.streak]).toEqual(before);
      seen.add(pace(player));
      if (player.story.step === 'table') player.sitBack();
    }
    // Otherwise it would prove nothing.
    expect(seen.size).toBeGreaterThan(2);
  });

  test('is told to the page at the moment of the answer that did it', () => {
    const player = new Player({}, 4, 3);
    const told: number[] = [];
    let answers = 0;
    let through = player.through;
    const listen = () =>
      through.subscribe(() => {
        if (player.story.streak.changed === 'faster') told.push(answers);
      });
    listen();
    while (answers < 9) {
      player.playUntil(() => player.isAt('check') && player.sitting!.view.check!.verdict === null);
      if (through !== player.through) {
        through = player.through;
        listen();
      }
      answers += 1;
      player.sitting!.answer(player.sitting!.saved.count.running);
    }
    expect(told).toEqual([3, 6, 9]);
    expect(pace(player)).toBe('full');
  });

  test('is at full speed for somebody who counts right well before the level is over', () => {
    for (const level of [3, 4, 5, 6]) {
      const player = new Player({}, level, 11);
      player.playUntil(() => pace(player) === 'full');
      expect(player.story.card.dealt, `level ${level}`).toBeLessThan(level === 6 ? 30 : 21);
      player.playTo('report card');
      expect([level, pace(player)]).toEqual([level, 'full']);
    }
  });
});
