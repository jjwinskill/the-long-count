import { signed } from '../../table/words.ts';
import type { TeachingView } from './teaching.ts';

/** How thick a deck is in the picture. Nobody has to measure it, only to see how many there are. */
const THICK = 30;
/** The cards on their sides, as lines. */
const EDGES = [7, 14, 21];

/**
 * The decks that are still in the shoe, one beside the other, for dividing by them. How they'd look
 * in the discard tray is for a later lesson, so nobody has to judge anything here.
 */
export function Decks({ left, share }: NonNullable<TeachingView['decks']>) {
  return (
    <div className="lesson-decks">
      {Array.from({ length: left }, (_, deck) => (
        <span key={deck} className="lesson-deck">
          <svg viewBox="0 0 100 80" aria-hidden="true">
            <path d={`M4,22v${THICK}l36,22v-${THICK}z`} fill="#d9cdb0" />
            <path d={`M40,44v${THICK}l56,-22v-${THICK}z`} fill="#f4ecd8" />
            {EDGES.map((down) => (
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
          </svg>
          {share !== null && <b aria-hidden="true">{signed(share)}</b>}
        </span>
      ))}
      <p>
        {left} {left === 1 ? 'deck' : 'decks'} left
        {/* What's written on every deck, for whoever can't see it. */}
        {share !== null && <span>, {signed(share)} for each</span>}
      </p>
    </div>
  );
}
