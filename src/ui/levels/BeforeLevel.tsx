import type { ReactNode } from 'react';
import { levelOf, shortOf, type Story } from '../../progress/story.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { useSettings } from '../settings.ts';
import { ABOUT, Lines, Screen } from './Screen.tsx';
import { helpText, marksText, moneyBefore, placeText } from './words.ts';

/** The last thing before the table: what this level takes, what help there is, and the money. */
export function BeforeLevel({
  story,
  note,
  onNext,
  reduceMotion,
}: {
  story: Readonly<Story>;
  /** That the game can't be saved, when it can't. */
  note: ReactNode;
  onNext: () => void;
  reduceMotion: boolean | null;
}) {
  const level = levelOf(story);
  const { heat } = useSettings();
  const { triesBefore, broughtBack, cash, owes } = story;
  const tries = triesBefore > 0 ? `, try ${triesBefore + 1}` : '';
  return (
    <Screen
      place={level.place}
      above={`Level ${level.level}${tries}`}
      title={level.skill}
      sum={<p>{placeText(level)}</p>}
      reduceMotion={reduceMotion}
      note={note}
      next={
        <WayOn focus about={ABOUT} onClick={onNext}>
          Sit down
        </WayOn>
      }
    >
      <Lines title="To pass" lines={marksText(level, heat, broughtBack)} />
      <Lines title="Help at the table" lines={helpText(level, broughtBack)} />
      <Lines title="Money" lines={moneyBefore(level, cash, shortOf(story), owes)} />
    </Screen>
  );
}
