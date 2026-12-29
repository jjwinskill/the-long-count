import { findLevel, LAST_NIGHT } from '../../progress/levels.ts';
import type { Story } from '../../progress/story.ts';
import { amountText } from '../../table/words.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { ABOUT, Screen } from './Screen.tsx';
import { PLACE_NAMES } from './words.ts';

/** The weeks after a passed level, until there's a scene for them. The next level has begun. */
export function Montage({
  story,
  onNext,
  reduceMotion,
}: {
  story: Readonly<Story>;
  onNext: () => void;
  reduceMotion: boolean | null;
}) {
  const { level, paid, cash } = story;
  const next = level === LAST_NIGHT.level ? LAST_NIGHT : findLevel(level);
  return (
    <Screen
      place={findLevel(level - 1).place}
      above={`After level ${level - 1}`}
      title="Weeks of play"
      reduceMotion={reduceMotion}
      next={
        <WayOn focus about={ABOUT} onClick={onNext}>
          {level === LAST_NIGHT.level ? 'Go on' : `On to level ${level}`}
        </WayOn>
      }
    >
      <section>
        <p className="paid">+{amountText(paid)}</p>
        <p>One night is mostly luck. This is what weeks of playing like that bring in.</p>
        <p>The better your grades, the more it is.</p>
        <p>
          You have {amountText(cash)}. {PLACE_NAMES[next.place]} takes{' '}
          {amountText(next.minimumCash)} to sit down.
        </p>
      </section>
    </Screen>
  );
}
