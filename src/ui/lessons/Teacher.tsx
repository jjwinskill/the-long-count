import type { CSSProperties } from 'react';
import { Figure } from '../../story/art/Figure.tsx';
import type { Drawing } from '../../story/art/drawing.ts';
import { PEOPLE, type PersonId } from '../../story/art/people/index.ts';
import { PLACES } from '../../story/art/places/index.ts';
import { PICTURED } from '../pictured.ts';
import type { TaughtAt } from './table-for.ts';

/** How somebody sits when they're explaining something. The rest of them just stand there. */
const POSES: Partial<Record<PersonId, { talks: () => Drawing; is: () => Drawing }>> = {
  earl: { talks: PEOPLE.earl.poses.deal.draw, is: PEOPLE.earl.poses.listen.draw },
  lorraine: { talks: PEOPLE.lorraine.poses.stand.draw, is: PEOPLE.lorraine.poses.sit.draw },
};

/** Whoever is teaching, from the chest up, in the light of wherever that is. */
export function Teacher({
  who,
  place,
  waits,
}: {
  who: PersonId;
  place: TaughtAt['place'];
  waits: boolean;
}) {
  const [standing] = Object.values(PEOPLE[who].poses) as { draw: () => Drawing }[];
  const poses = POSES[who];
  const drawing = (waits ? poses?.is : poses?.talks) ?? standing!.draw;
  const { light, haze } = PLACES[place === 'motel' ? 'motel' : PICTURED[place]];
  const { face } = drawing();
  return (
    <div
      className="teacher"
      data-who={who}
      style={{ '--haze': haze, '--rim': light.rim } as CSSProperties}
      aria-hidden="true"
    >
      <svg
        viewBox={`${face[0] - 210} ${face[1] - 190} 420 420`}
        preserveAspectRatio="xMidYMid slice"
      >
        <Figure drawing={drawing()} light={light} facing="right" />
      </svg>
    </div>
  );
}
