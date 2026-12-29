import { useState } from 'react';
import { PARTS, type PartProps } from '../levels/parts.ts';
import { LessonPage, SkipTestPage } from './LessonPage.tsx';
import { LESSONS } from './lessons.ts';
import './TryLesson.css';

const SKIP_TEST = 'skip-test';

/** `?lesson` lists them all, and `?lesson=doubling` is one by itself, with nothing saved. */
export function TryLesson({ search }: { search: string }) {
  const asked = new URLSearchParams(search);
  const name = asked.get('lesson');
  const motion = asked.get('motion');
  const at = Number(asked.get('at') ?? 1);
  const [round, setRound] = useState(0);
  if (name !== SKIP_TEST && !LESSONS.has(name ?? '')) return <ListOfLessons />;
  const again = () => setRound(round + 1);
  const props: PartProps = {
    level: levelWith(name!),
    bookmark: round === 0 ? at - 1 : null,
    onMove: () => {},
    onDone: again,
    onSkipLevel: again,
    triesBefore: asked.has('again') ? 1 : 0,
    reduceMotion: motion === null ? null : motion === 'reduced',
  };
  if (name === SKIP_TEST) return <SkipTestPage key={round} {...props} />;
  return <LessonPage key={round} {...props} lesson={name!} />;
}

/** The first level that has this lesson. One that no level has yet is tried out at the first. */
function levelWith(name: string): number {
  const levels = Object.entries(PARTS);
  const found = levels.find(([, { before = [] }]) =>
    before.some((part) => 'lesson' in part && part.lesson === name),
  );
  return found ? Number(found[0]) : 1;
}

function ListOfLessons() {
  return (
    <main className="lesson-list">
      <h1>Lessons</h1>
      <ul>
        <li>
          <a href={`?lesson=${SKIP_TEST}`}>The test before the first lesson</a>
        </li>
        {[...LESSONS].map(([name, { title }]) => (
          <li key={name}>
            <a href={`?lesson=${name}`}>{title}</a> (level {levelWith(name)})
          </li>
        ))}
      </ul>
    </main>
  );
}
