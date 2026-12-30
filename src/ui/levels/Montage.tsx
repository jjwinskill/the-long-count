import type { ReactNode } from 'react';
import { findLevel, LAST_NIGHT } from '../../progress/levels.ts';
import type { Story } from '../../progress/story.ts';
import { amountText } from '../../table/words.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { ABOUT, Screen } from './Screen.tsx';
import { meantimeAfter, PLACE_NAMES } from './words.ts';

/** What a passed level pays, and where that comes from. The next level has begun. */
export function Montage({
  story,
  isLast,
  note,
  onNext,
  reduceMotion,
}: {
  story: Readonly<Story>;
  /** There's no level after this one yet, so nothing may promise one. */
  isLast: boolean;
  /** That the game can't be saved, when it can't. */
  note: ReactNode;
  onNext: () => void;
  reduceMotion: boolean | null;
}) {
  const { level, paid, cash } = story;
  const next = level === LAST_NIGHT.level ? LAST_NIGHT : findLevel(level);
  const { title, picture, lines } = meantimeAfter(level - 1);
  return (
    <Screen
      place={findLevel(level - 1).place}
      picture={picture}
      above={`After level ${level - 1}`}
      title={title}
      reduceMotion={reduceMotion}
      note={note}
      next={
        <WayOn focus about={ABOUT} onClick={onNext}>
          {isLast || level === LAST_NIGHT.level ? 'Go on' : `On to level ${level}`}
        </WayOn>
      }
    >
      <section>
        <p className="paid">+{amountText(paid)}</p>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p>The better your grades, the more it is.</p>
        <p>
          You have {amountText(cash)}. {PLACE_NAMES[next.place]} takes{' '}
          {amountText(next.minimumCash)} to sit down.
        </p>
      </section>
    </Screen>
  );
}
