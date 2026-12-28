/** When a window is a phone held upright. `story.css` asks the same. */
export const isUpright = () =>
  window.matchMedia('(max-width: 519.98px) and (orientation: portrait)').matches;

/** Covers the screen of a phone that's held upright. The style decides when. */
export function TurnYourPhone() {
  return (
    <div className="turn-your-phone">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <rect x="33" y="14" width="34" height="62" rx="5" />
        <path d="M44,20h12" />
        <path d="M78,34q16,24 -4,46M74,68v12h13" />
      </svg>
      <p>Turn your phone sideways.</p>
      <p>This is a wide sort of story.</p>
    </div>
  );
}
