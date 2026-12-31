import { useState } from 'react';
import { seededRandom } from '../../engine/shuffle.ts';
import { FIRST_IN_RENO, levelOf } from '../../progress/story.ts';
import type { PartProps } from '../levels/parts.ts';
import { Lesson } from './lesson.ts';
import { LESSONS } from './lessons.ts';
import { tableFor } from './table-for.ts';
import { RenoTest } from './reno-test.ts';
import { SkipTest } from './skip-test.ts';
import { TeachingTable } from './TeachingTable.tsx';

/** One lesson, by the name of its file in `scripts/`. */
export function LessonPage({
  lesson,
  fromTheList = false,
  ...props
}: PartProps & {
  lesson: string;
  /** Somebody picked it from the list of lessons, so they can go back there at any moment. */
  fromTheList?: boolean;
}) {
  const { level, bookmark, onMove, onDone, triesBefore, reduceMotion } = props;
  const script = LESSONS.get(lesson);
  if (!script) throw new Error(`There’s no lesson called ${lesson}.`);
  const [from] = useState(bookmark);
  const table = tableFor(script, levelOf({ level }));
  return (
    <TeachingTable
      level={table}
      reduceMotion={reduceMotion}
      onOpen={(screen) =>
        new Lesson(script, screen, {
          level: table,
          from,
          onMove,
          onDone: () => onDone(),
        })
      }
      onSkip={triesBefore > 0 || fromTheList ? () => onDone() : null}
      {...(fromTheList && { skip: BACK_TO_THE_LIST })}
    />
  );
}

const BACK_TO_THE_LIST = {
  name: 'Back to the lessons',
  detail: 'Leave this one here.',
  text: 'Back',
};

/** The test before the first lesson. */
export function SkipTestPage({
  level,
  bookmark,
  onMove,
  onDone,
  onSkipLevel,
  reduceMotion,
}: PartProps) {
  const [from] = useState(bookmark);
  return (
    <TeachingTable
      level={levelOf({ level })}
      reduceMotion={reduceMotion}
      onOpen={(screen) =>
        new SkipTest(screen, {
          level: levelOf({ level }),
          from,
          onMove,
          onDone,
          onPass: onSkipLevel,
        })
      }
      onSkip={null}
    />
  );
}

/** The test for beginning in Reno, at Earl's own table, with the bets of the last level before it. */
export function RenoTestPage({
  seed,
  reduceMotion,
  onPassed,
  onPass,
  onFail,
  onLeave,
}: {
  /** Settles the decks. */
  seed: number;
  reduceMotion: boolean | null;
  onPassed: () => void;
  onPass: () => void;
  onFail: () => void;
  onLeave: () => void;
}) {
  const level = tableFor({ kitchen: 'dollars' }, levelOf({ level: FIRST_IN_RENO - 1 }));
  return (
    <TeachingTable
      level={level}
      reduceMotion={reduceMotion}
      onOpen={(screen) =>
        new RenoTest(screen, { level, random: seededRandom(seed), onPassed, onPass, onFail })
      }
      onSkip={onLeave}
      skip={BACK_TO_THE_TITLE}
    />
  );
}

const BACK_TO_THE_TITLE = {
  name: 'Back to the title',
  detail: 'Leave the test here.',
  text: 'Back',
};
