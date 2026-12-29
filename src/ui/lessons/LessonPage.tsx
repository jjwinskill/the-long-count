import { useState } from 'react';
import { levelOf } from '../../progress/story.ts';
import type { PartProps } from '../levels/parts.ts';
import { Lesson } from './lesson.ts';
import { LESSONS } from './lessons.ts';
import { tableFor } from './table-for.ts';
import { SkipTest } from './skip-test.ts';
import { TeachingTable } from './TeachingTable.tsx';

/** One lesson, by the name of its file in `scripts/`. */
export function LessonPage({ lesson, ...props }: PartProps & { lesson: string }) {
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
      onSkip={triesBefore > 0 ? () => onDone() : null}
    />
  );
}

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
