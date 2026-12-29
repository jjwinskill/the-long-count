import { useEffect } from 'react';
import type { Place } from '../../progress/levels.ts';
import { withLoan, type Loan } from '../../story/loans.ts';
import { look, resume } from '../../story/reader.ts';
import { ScenePlayer } from '../../story/ScenePlayer.tsx';
import { SCENES } from '../../story/scenes.ts';
import { sound } from '../sound.ts';
import { StorySound } from '../StorySound.tsx';

/**
 * Where Earl lends the player money, by where they went broke: the scene for the first time in a
 * try, and then two short ones in turn. In the kitchen it's only matchsticks, so there's none. He
 * can't set foot in a casino in Las Vegas, so that's out on the street.
 */
const STRIP = ['broke-strip', 'broke-strip-again', 'broke-strip-more'] as const;
export const BROKE: Readonly<Record<Place, readonly [string, string, string] | null>> = {
  kitchen: null,
  club: ['broke-club', 'broke-club-again', 'broke-club-more'],
  reno: ['broke-reno', 'broke-reno-again', 'broke-reno-more'],
  stripCasino: STRIP,
  calloways: STRIP,
};

/** Which one it is, for somebody who has been lent money this often in this try. */
export function brokeScene(place: Place, before: number): string | null {
  const scenes = BROKE[place];
  if (!scenes) return null;
  return before === 0 ? scenes[0] : scenes[1 + ((before - 1) % 2)]!;
}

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
  const scene = withLoan(SCENES.get(id)!, loan);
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
