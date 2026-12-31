import type { CSSProperties } from 'react';
import { Figure } from '../../story/art/Figure.tsx';
import { PEOPLE } from '../../story/art/people/index.ts';
import { PLACES } from '../../story/art/places/index.ts';
import './AtOnce.css';

/** What Earl has to say about a play that was wrong, and whether he's there to say it. */
export interface Answer {
  words: string;
  /** At the club he's never met the player. There it's what they remember him saying. */
  isRemembered: boolean;
}

/**
 * A word about the play that was just made. It's beside the table, in a place that no card or button
 * needs, and it goes away with the hand. Nobody has to tap it, and nothing waits for it.
 */
export function AtOnce({ words, isRemembered }: Answer) {
  const { light, haze } = PLACES.kitchen;
  const drawing = PEOPLE.earl.poses.deal.draw();
  const [x, y] = drawing.face;
  return (
    <div className={`at-once ${isRemembered ? 'at-once-remembered' : ''}`}>
      <svg
        viewBox={`${x - 190} ${y - 170} 380 380`}
        preserveAspectRatio="xMidYMid slice"
        style={{ '--haze': haze, '--rim': light.rim } as CSSProperties}
        aria-hidden="true"
      >
        <Figure drawing={drawing} light={light} facing="right" />
      </svg>
      {/* A new one each time, so that it's seen to change. */}
      <p key={words}>
        <b>{isRemembered ? 'Earl would say:' : 'Earl:'}</b> “{words}”
      </p>
    </div>
  );
}
