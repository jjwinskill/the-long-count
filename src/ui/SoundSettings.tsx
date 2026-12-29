import { useEffect } from 'react';
import type { Kind } from '../audio/recordings.ts';
import { LOUDEST } from '../audio/volumes.ts';
import { sound, toggleMute, useVolumes } from './sound.ts';
import './SoundSettings.css';

const NAMES: Readonly<Record<Kind, string>> = {
  table: 'Cards and chips',
  room: 'The room',
  music: 'Music',
};

/** Mute and the three volumes. It needs nothing around it, so it fits on any settings screen. */
export function SoundSettings() {
  const volumes = useVolumes();
  // Whatever is behind the settings may be on hold for another reason, so nothing lingers.
  useEffect(() => () => sound.sample(null), []);
  return (
    <fieldset
      className="sound-settings"
      onKeyDown={(event) => {
        // In a form, Enter on any of these would press its button, and close the settings.
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
          event.preventDefault();
        }
      }}
    >
      <legend>Sound</legend>
      <label className="sound-mute">
        <input type="checkbox" checked={volumes.muted} onChange={toggleMute} />
        <span>Mute everything</span>
      </label>
      {(Object.keys(NAMES) as Kind[]).map((kind) => (
        <label key={kind} className="sound-volume">
          <span>{NAMES[kind]}</span>
          <input
            type="range"
            min={0}
            max={LOUDEST}
            step={1}
            value={volumes[kind]}
            aria-valuetext={volumes[kind] === 0 ? 'Off' : `${volumes[kind]} of ${LOUDEST}`}
            onChange={({ target }) => {
              sound.set({ [kind]: Number(target.value) });
              // The game is on hold behind the settings, so this lets the change be heard.
              sound.sample(kind);
            }}
          />
          <output>{volumes[kind] === 0 ? 'Off' : volumes[kind]}</output>
        </label>
      ))}
      {/* In a tab of its own, so that nobody loses their table. */}
      <a href="?sounds" target="_blank" rel="noreferrer">
        Who made these sounds
      </a>
    </fieldset>
  );
}
