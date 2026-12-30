import { HIDDEN, Sound } from './sound.ts';
import { KEPT_AS, type Keeper } from './volumes.ts';

/** The game's sound, in this browser. There's one, and it's still silent: the first tap wakes it. */
export function openSound(keeper: Keeper | null = storage()): Sound {
  const sound = new Sound({
    openContext: () => new AudioContext({ latencyHint: 'interactive' }),
    fetchFile: async (file) => {
      const answer = await fetch(`${import.meta.env.BASE_URL}sounds/${file}.mp3`);
      if (!answer.ok) throw new Error(`${file} isn’t there.`);
      return answer.arrayBuffer();
    },
    keeper,
    // Which recording plays changes nothing in the game, so it's no part of the shoe's chance.
    random: Math.random,
  });
  // Not every key counts as somebody wanting something: Escape doesn't. The browser knows which do,
  // and it would write a warning if this went ahead without it.
  const wake = () => {
    if (navigator.userActivation?.hasBeenActive ?? true) sound.wake();
  };
  for (const gesture of ['pointerup', 'click', 'keydown']) {
    window.addEventListener(gesture, wake, { capture: true });
  }
  // The game is open in another tab too, and was muted there.
  window.addEventListener('storage', ({ key }) => {
    if (key === KEPT_AS) sound.readAgain();
  });
  // This page was asleep while that happened: the browser kept it, and Back brought it up again.
  window.addEventListener('pageshow', ({ persisted }) => {
    if (persisted) sound.readAgain();
  });
  const hidden = () => sound.hold(HIDDEN, document.hidden);
  document.addEventListener('visibilitychange', hidden);
  hidden();
  return sound;
}

/** Only asking for it is enough to fail in a browser that blocks it. */
function storage(): Keeper | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
