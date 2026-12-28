/** A loudspeaker, with waves or crossed out. Told apart by its shape, and not by a color. */
export function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="sound-icon">
      <path d="M4 9.5v5h3.2l4.8 4v-13l-4.8 4z" />
      {muted ? (
        <path d="M15.5 9.5l5 5m0-5l-5 5" />
      ) : (
        <path d="M15 9.6a3.6 3.6 0 0 1 0 4.8M17.6 7.2a7 7 0 0 1 0 9.6" />
      )}
    </svg>
  );
}
