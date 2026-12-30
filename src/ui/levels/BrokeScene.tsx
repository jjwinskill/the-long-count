import { useEffect, useState } from 'react';
import type { Place } from '../../progress/levels.ts';
import { withLoan, type Loan } from '../../story/loans.ts';
import { look, resume } from '../../story/reader.ts';
import { ScenePlayer } from '../../story/ScenePlayer.tsx';
import { SCENES } from '../../story/scenes.ts';
import { sound } from '../sound.ts';
import { StorySound } from '../StorySound.tsx';

/** Going broke: a word with Earl, on top of a table that waits exactly as it was. */
export function BrokeScene({
  scene: id,
  place,
  loan,
  name,
  from,
  onMove,
  onDone,
  reduceMotion,
}: {
  scene: string;
  /** Where the table is. */
  place: Place;
  loan: Loan;
  name: string;
  from: unknown;
  onMove: (bookmark: unknown) => void;
  onDone: () => void;
  reduceMotion: boolean | null;
}) {
  // Once. A new copy with every line would be another scene to the player of it.
  const [scene] = useState(() => withLoan(SCENES.get(id)!, loan));
  // The room behind the table comes back with it.
  useEffect(() => () => sound.goTo(place), [place]);
  return (
    <div className="broke-scene">
      <ScenePlayer
        scene={scene}
        name={name}
        from={from}
        onMove={onMove}
        onDone={onDone}
        reduceMotion={reduceMotion}
        inside
      />
      <StorySound place={look(scene, resume(scene, from)).panel.place} />
    </div>
  );
}
