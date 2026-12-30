import { useSyncExternalStore } from 'react';
import { PlayerSettings, SETTINGS_KEPT_AS, type Settings } from '../progress/settings.ts';

/** The player's settings in this browser. There's one, and every table and every page goes by it. */
export const settings = openSettings();

function openSettings(): PlayerSettings {
  const made = new PlayerSettings(storage());
  // Changed in another tab. `null` is somebody clearing everything.
  window.addEventListener('storage', ({ key }) => {
    if (key === SETTINGS_KEPT_AS || key === null) made.readAgain();
  });
  // This page may have been asleep while another one changed them.
  window.addEventListener('pageshow', ({ persisted }) => {
    if (persisted) made.readAgain();
  });
  return made;
}

export function useSettings(): Settings {
  return useSyncExternalStore(settings.subscribe, () => settings.all);
}

/** Whether they'll still be there after the page is closed. */
export function useSettingsKept(): boolean {
  return useSyncExternalStore(settings.subscribe, () => settings.isKept);
}

/** The browser's storage. Only asking for it is enough to fail in a browser that blocks it. */
export function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
