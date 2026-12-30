import type { ReactNode } from 'react';
import type { Kept } from '../../progress/save.ts';
import { forgetsAfterAWeek } from '../forgets.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { levelOf } from '../../progress/story.ts';
import type { Game } from './playthrough.ts';
import { ABOUT, Screen } from './Screen.tsx';
import { comingAfter, waitingText } from './words.ts';

/**
 * For whoever has played all there is of the story so far: what's next, that their game waits for it,
 * and somewhere to go until then. The game itself stays as it is, at the beginning of the next level.
 */
export function ComingNext({
  story,
  finished,
  kept,
  note,
  reduceMotion,
  onFreePlay,
  onLeave,
}: {
  story: Readonly<Game>;
  /** The level that the story is finished up to. */
  finished: number;
  kept: Kept;
  /** That the game can't be saved, when it can't. */
  note: ReactNode;
  reduceMotion: boolean | null;
  onFreePlay: () => void;
  onLeave: () => void;
}) {
  const coming = comingAfter(finished);
  const { cash, owes } = story;
  return (
    <Screen
      place={levelOf({ level: finished }).place}
      picture="road"
      above="To be continued"
      title={coming.title}
      reduceMotion={reduceMotion}
      note={note}
      next={
        <>
          <WayOn quiet onClick={onLeave}>
            To the title
          </WayOn>
          <WayOn focus about={ABOUT} onClick={onFreePlay}>
            Free Play
          </WayOn>
        </>
      }
    >
      <div className="about">
        <Paragraphs title="What’s next" lines={coming.lines} />
        {/* One that couldn't be saved has a note of its own, and nothing here may say otherwise. */}
        {kept === 'kept' && (
          <Paragraphs
            title="Your game waits"
            lines={waitingText(coming, cash, owes, forgetsAfterAWeek())}
          />
        )}
        <Paragraphs title="Until then" lines={[coming.meanwhile]} />
      </div>
    </Screen>
  );
}

function Paragraphs({ title, lines }: { title: string; lines: readonly string[] }) {
  return (
    <section>
      <h2>{title}</h2>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </section>
  );
}
