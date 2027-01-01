import type { Card } from '../../../engine/card.ts';
import type { Cents } from '../../../engine/money.ts';
import type { Stage as PitStage } from '../../../heat/heat.ts';
import type { Shown } from '../../../table/shown.ts';
import { PLAYER } from '../../game/sitting.ts';
import type { LessonScript, StepScript } from '../script.ts';
import type { TaughtAt } from '../table-for.ts';
import { Student } from './student.ts';

/** What's on the table while something is said in a lesson, and what the player knows by then. */
export interface Facts {
  /** Every hand of the player's, with what's bet on it in smallest bets, and whether it won. */
  hands: { cards: Card[]; bets: number; won: number }[];
  /** The dealer's cards that can be seen, in the order they came. */
  mine: Card[];
  /** How many of the dealer's cards are still face down. */
  faceDown: number;
  /** All cards on the table that can be seen, whoever has them. */
  all: Card[];
  running: number;
  /** The running count that's shown, or the one the cards come to. */
  count: number;
  /** The decks left that are shown, and what the count is with those. Null when none are. */
  decks: number | null;
  /**
   * What the count is with those. Or what it is at this table, where the lesson shows that or asks
   * for it. Null otherwise.
   */
  trueCount: number | null;
  /** How many cards are in the discard tray, and how many decks that leaves, to the nearest half. */
  tray: number;
  left: number;
  /** What the pit boss is doing, if he's there. */
  pit: PitStage | null;
  /** What the player has, in smallest bets, with what's bet. */
  cash: number;
  /** What the player last gave as the count, and how many cards they've seen since. */
  had: number | null;
  since: number;
}

/** One thing that's said, while this is on the table. `asked` is how it was at the question. */
export interface Said {
  text: string;
  step: StepScript;
  now: Facts;
  asked: Facts;
  level: TaughtAt;
  /** What the button says that was pressed, for what's said about one of several answers. */
  picked?: string;
  /** What the card counts that this is about, when it's said to somebody who has called it wrong. */
  about?: number;
}

/** Everything that can be said in a lesson, each with what's on the table then. */
export function everythingSaid(script: LessonScript, level?: number): Said[] {
  const student = new Student(script, null, level);
  const said: Said[] = [];
  let had: Pick<Facts, 'had' | 'since'> = { had: null, since: 0 };
  let counted = 0;
  const facts = (): Facts => {
    const now = student.counted;
    // Fewer than there were means another deck.
    const since = now < counted ? now : now - counted;
    return { ...factsOf(student), had: now < counted ? null : had.had, since };
  };
  for (const [at, step] of script.steps.entries()) {
    student.goTo(at);
    const asked = facts();
    const say = (text: string, now = asked, picked?: string) =>
      said.push({
        text,
        step,
        now,
        asked,
        level: student.level,
        ...(picked !== undefined && { picked }),
      });
    say(step.say);
    switch (step.ask) {
      case undefined:
        break;
      case 'pick':
        for (const pick of step.picks) {
          if (step.all || pick.right) {
            student.answer();
            student.look();
          }
          say(pick.say, step.all || pick.right ? facts() : asked, pick.name);
        }
        break;
      default: {
        const { ask } = step;
        if (ask === 'play' || ask === 'count' || ask === 'true count' || ask === 'decks left') {
          say(step.wrong);
        }
        if (ask === 'each card') {
          const { plus, zero, minus } = step.wrong;
          for (const [text, about] of [
            [plus, 1] as const,
            [zero, 0] as const,
            [minus, -1] as const,
          ])
            said.push({ text, step, now: asked, asked, level: student.level, about });
        }
        if (ask === 'bet') [step.low, step.high].forEach((text) => text && say(text));
        while (student.view.keys.type !== 'next') {
          student.answer();
          student.look();
        }
        say(step.then, facts());
        if (ask === 'count') {
          had = { had: student.running, since: 0 };
          counted = student.counted;
        }
      }
    }
    if (at < script.steps.length - 1) student.answer();
  }
  return said;
}

function factsOf(student: Student): Omit<Facts, 'had' | 'since'> {
  const { shown } = student;
  const faces = (cards: Shown['dealer']) => cards.flatMap(({ card }) => card ?? []);
  const inBets = (cents: Cents) => cents / student.level.smallestBet;
  const mine = faces(shown.dealer);
  const { decks, trueCount } = student.view;
  const seat = shown.seats[PLAYER];
  return {
    hands: (shown.seats[PLAYER]?.hands ?? []).map(({ cards, bet, net }) => ({
      cards: faces(cards),
      bets: inBets(bet),
      won: inBets(net),
    })),
    mine,
    faceDown: shown.dealer.length - mine.length,
    all: [
      ...shown.seats.flatMap((seat) => (seat?.hands ?? []).flatMap(({ cards }) => faces(cards))),
      ...mine,
    ],
    running: student.running,
    count: student.view.running ?? student.running,
    decks: decks && decks.left,
    trueCount: trueCount ?? (decks || student.asksToDivide ? student.trueCount : null),
    tray: shown.discards,
    left: student.decksLeft,
    pit: student.view.pit?.stage ?? null,
    cash: seat ? inBets(seat.cash + seat.hands.reduce((sum, { bet }) => sum + bet, 0)) : 0,
  };
}
