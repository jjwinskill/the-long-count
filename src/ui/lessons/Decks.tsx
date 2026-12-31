import { signed } from '../../table/words.ts';
import { decksText } from '../game/wording.ts';
import type { TeachingView } from './teaching.ts';

/** How thick a deck is in the picture. Nobody has to measure it, only to see how many there are. */
const THICK = 30;
/** How far apart the lines are that show the cards on their sides. */
const EVERY = 7;

/**
 * The decks that are still in the shoe, one beside the other, for dividing by them. The last one can
 * be half a deck. How they'd look in the discard tray is for a later lesson, so nobody has to judge
 * anything here.
 */
export function Decks({ left, share }: NonNullable<TeachingView['decks']>) {
  return (
    <div className="lesson-decks">
      {Array.from({ length: Math.ceil(left) }, (_, at) => (
        <span key={at} className="lesson-deck">
          <Deck part={Math.min(1, left - at)} />
          {share !== null && <b aria-hidden="true">{signed(share)}</b>}
        </span>
      ))}
      <p>
        {decksText(left)} left
        {/* What's written on every deck, for whoever can't see it. */}
        {share !== null && <span>, {signed(share)} for each</span>}
      </p>
    </div>
  );
}

/** One deck, or a part of one, which stands as low as it is thin. */
function Deck({ part }: { part: number }) {
  const thick = THICK * part;
  const edges = Array.from(
    { length: Math.ceil(thick / EVERY) - 1 },
    (_, line) => EVERY * (line + 1),
  );
  return (
    <svg viewBox="0 0 100 80" aria-hidden="true">
      <g transform={`translate(0 ${THICK - thick})`}>
        <path d={`M4,22v${thick}l36,22v-${thick}z`} fill="#d9cdb0" />
        <path d={`M40,44v${thick}l56,-22v-${thick}z`} fill="#f4ecd8" />
        {edges.map((down) => (
          <path
            key={down}
            d={`M4,${22 + down}l36,22l56,-22`}
            fill="none"
            stroke="#8f8264"
            strokeWidth={1.6}
          />
        ))}
        <path d="M4,22L60,3L96,22L40,44Z" fill="#8f2b25" stroke="#f4ecd8" strokeWidth={3} />
        <path d="M22,22L59,10L79,22L41,35Z" fill="none" stroke="#e9c98a" strokeWidth={2} />
      </g>
    </svg>
  );
}
