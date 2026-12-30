import type { CSSProperties } from 'react';
import { Figure } from '../../story/art/Figure.tsx';
import { PEOPLE } from '../../story/art/people/index.ts';
import { PLACES } from '../../story/art/places/index.ts';
import './Pit.css';

/**
 * A dealer who talks, with whatever was said last. It's where the pit boss is at other tables, and
 * nobody has to wait for it, tap it or read it.
 */
export function Dealer({ name, says }: { name: string; says: string | null }) {
  const { light, haze } = PLACES.club;
  const drawing = PEOPLE.dealer.poses.deal.draw();
  const [x, y] = drawing.face;
  return (
    <>
      <div
        className="pit-picture dealer-picture"
        style={{ '--ink': light.ink, '--haze': haze, '--rim': light.rim } as CSSProperties}
        aria-hidden="true"
      >
        <svg viewBox={`${x - 330} ${y - 210} 660 660`} preserveAspectRatio="xMaxYMin meet">
          <Figure drawing={drawing} light={light} facing="left" />
        </svg>
      </div>
      <p className="pit-words dealer-words">
        {/* A new one each time, so that it's seen to change. */}
        {says ? <span key={says}>“{says}”</span> : <b>{name}</b>}
      </p>
    </>
  );
}
