import { useState } from 'react';
import { levelOf } from '../../progress/story.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { Lesson } from '../lessons/lesson.ts';
import { TeachingTable } from '../lessons/TeachingTable.tsx';
import type { PartProps } from './parts.ts';
import { RULE_HANDS } from './rule-hands.ts';
import { mainRules, WHATS_NEW } from './rules.ts';
import { ABOUT, Screen } from './Screen.tsx';
import { PLACE_NAMES } from './words.ts';

/** The rule itself, for the button that takes the focus as soon as it's there. */
const RULE = 'house-rule';

/**
 * What the player is shown on arriving in a town: what's new there, its rules one at a time, and a
 * quick hand to try. It comes once. The rules stay behind the settings button at the table.
 */
export function RuleCard({ level: number, bookmark, onMove, onDone, reduceMotion }: PartProps) {
  const level = levelOf({ level: number });
  const pages = [...(WHATS_NEW[level.place] ?? []), ...mainRules(level)];
  const hand = RULE_HANDS[level.place];
  const last = pages.length + (hand?.steps.length ?? 0) - 1;
  // The pages first, and then the steps of the hand.
  const [at, setAt] = useState(() => placeFrom(bookmark, last));
  const goTo = (next: number) => {
    onMove(next);
    setAt(next);
  };
  const page = pages[at];
  if (!page) {
    return (
      <TeachingTable
        level={level}
        reduceMotion={reduceMotion}
        onOpen={(screen) =>
          new Lesson(hand!, screen, {
            level,
            from: at - pages.length,
            onMove: (step) => onMove(pages.length + step),
            onDone: () => onDone(),
          })
        }
        onSkip={null}
      />
    );
  }
  return (
    <Screen
      place={level.place}
      above={PLACE_NAMES[level.place]}
      title="The house rules"
      sum={
        <p>
          {at + 1} of {pages.length}
        </p>
      }
      reduceMotion={reduceMotion}
      next={
        <WayOn
          key={at}
          focus
          about={at === 0 ? `${ABOUT} ${RULE}` : RULE}
          onClick={() => (at < last ? goTo(at + 1) : onDone())}
        >
          {hand && at === pages.length - 1 ? 'Try a hand' : 'Next'}
        </WayOn>
      }
    >
      <section className="house-rule" id={RULE}>
        <h2>{page.rule}</h2>
        <p>{page.why}</p>
      </section>
    </Screen>
  );
}

/** A bookmark can be anything by the time it comes back. */
function placeFrom(bookmark: unknown, last: number): number {
  const isOne = typeof bookmark === 'number' && Number.isInteger(bookmark);
  return isOne && bookmark > 0 && bookmark <= last ? bookmark : 0;
}
