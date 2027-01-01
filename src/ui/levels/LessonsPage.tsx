import { lazy, Suspense, useState } from 'react';
import { findLevel } from '../../progress/levels.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { LESSONS } from '../lessons/lessons.ts';
import { useSettings } from '../settings.ts';
import { StorySound } from '../StorySound.tsx';
import { NoTable } from './NoTable.tsx';
import { lessonsUpTo } from './parts.ts';
import { ABOUT, Screen } from './Screen.tsx';

const LessonPage = lazy(() =>
  import('../lessons/LessonPage.tsx').then(
    ({ LessonPage }) => ({ default: LessonPage }),
    () => ({ default: NoTable }),
  ),
);

export interface LessonsPageProps {
  /** The level that the player is at. */
  reached: number;
  reduceMotion: boolean | null;
  onDone: () => void;
}

/**
 * Every lesson of the levels that the player has reached, to take as often as they like, whether or
 * not they've had it. None of it touches the game: it's only told how far that is.
 */
export function LessonsPage({ reached, reduceMotion, onDone }: LessonsPageProps) {
  const { heat } = useSettings();
  const [open, setOpen] = useState<{ level: number; lesson: string } | null>(null);
  /** The one they've just come back from, so that a keyboard is where it was. */
  const [last, setLast] = useState<string | null>(null);
  if (open) {
    const back = () => {
      setLast(open.lesson);
      setOpen(null);
    };
    return (
      <Suspense fallback={<main className="screen" aria-busy="true" />}>
        <LessonPage
          level={open.level}
          lesson={open.lesson}
          bookmark={null}
          onMove={() => {}}
          onDone={back}
          onSkipLevel={back}
          triesBefore={0}
          reduceMotion={reduceMotion}
          fromTheList
        />
      </Suspense>
    );
  }
  return (
    <>
      <Screen
        place="kitchen"
        above="As often as you like"
        title="Lessons so far"
        reduceMotion={reduceMotion}
        next={
          <WayOn focus={last === null} about={ABOUT} onClick={onDone}>
            Back to the title
          </WayOn>
        }
      >
        {lessonsUpTo(reached, heat).map(({ level, lessons }) => (
          <section key={level} className="lessons-of" aria-labelledby={`lessons-${level}`}>
            <h2 id={`lessons-${level}`}>
              Level {level}: {findLevel(level).skill}
            </h2>
            <ul>
              {lessons.map((lesson) => (
                <li key={lesson}>
                  <button
                    type="button"
                    className="the-rest"
                    autoFocus={lesson === last}
                    onClick={() => setOpen({ level, lesson })}
                  >
                    {LESSONS.get(lesson)!.title}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </Screen>
      <StorySound place="kitchen" />
    </>
  );
}
