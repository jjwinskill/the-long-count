import { levelOf } from '../../progress/story.ts';
import { TryAgain } from '../TryAgain.tsx';
import { ABOUT, Screen } from './Screen.tsx';

/** The connection was gone just when the table was needed. Everything else is safe. */
export function NoTable({ level, reduceMotion }: { level: number; reduceMotion: boolean | null }) {
  return (
    <Screen
      place={levelOf({ level }).place}
      above={`Level ${level}`}
      title="The table didn’t load"
      reduceMotion={reduceMotion}
      next={<TryAgain about={ABOUT} />}
    >
      <p>Check your connection. What’s saved is right where you left it.</p>
    </Screen>
  );
}
