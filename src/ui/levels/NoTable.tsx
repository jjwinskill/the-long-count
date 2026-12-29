import { levelOf } from '../../progress/story.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { ABOUT, Screen } from './Screen.tsx';

/** The connection was gone just when the table was needed. Everything else is safe. */
export function NoTable({ level, reduceMotion }: { level: number; reduceMotion: boolean | null }) {
  return (
    <Screen
      place={levelOf({ level }).place}
      above={`Level ${level}`}
      title="The table didn’t load"
      reduceMotion={reduceMotion}
      next={
        <WayOn focus about={ABOUT} onClick={() => location.reload()}>
          Try again
        </WayOn>
      }
    >
      <p>Check your connection. Your game is right where you left it.</p>
    </Screen>
  );
}
