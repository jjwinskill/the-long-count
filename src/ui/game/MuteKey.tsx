import { toggleMute, useVolumes } from '../sound.ts';
import { SoundIcon } from '../SoundIcon.tsx';
import { HOTKEYS } from './controls.tsx';
import { Key } from './Key.tsx';

/** One tap away the whole time, under the settings. */
export function MuteKey({ keys, tell }: { keys: boolean; tell: (text: string | null) => void }) {
  const { muted } = useVolumes();
  const name = muted ? 'Turn the sound on' : 'Mute the sound';
  return (
    <Key
      name={name}
      detail={`${name}${keys ? ` (${HOTKEYS.mute})` : ''}.`}
      tell={tell}
      onPress={toggleMute}
    >
      <SoundIcon muted={muted} />
    </Key>
  );
}
