import { useEffect } from 'react';
import { PLACES, type PlaceName } from '../audio/recordings.ts';
import { useUpright } from './game/TurnPhone.tsx';
import { sound, toggleMute, useHold, usePlace, useVolumes } from './sound.ts';
import { SoundIcon } from './SoundIcon.tsx';
import './StorySound.css';

/**
 * The sound of the story, with a button to mute it: the room and the music of whatever place is in
 * the picture. The story itself knows nothing about it, and doesn't wait for it.
 */
export function StorySound({ place }: { place: string | null }) {
  const { muted } = useVolumes();
  // A place that has no sound of its own yet is silent.
  usePlace(place !== null && place in PLACES ? (place as PlaceName) : null);
  useHold('upright', useUpright());
  useEffect(() => sound.load(), []);
  if (place === null) return null;
  return (
    <button
      type="button"
      className="story-mute"
      aria-label={muted ? 'Turn the sound on' : 'Mute the sound'}
      onClick={toggleMute}
      // A click leaves the keyboard where it was, so that the space bar still turns the page.
      onMouseDown={(event) => event.preventDefault()}
      // Holding a key down is one press.
      onKeyDown={(event) => {
        if (event.repeat) event.preventDefault();
      }}
    >
      <SoundIcon muted={muted} />
    </button>
  );
}
