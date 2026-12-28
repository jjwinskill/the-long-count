import { useSyncExternalStore } from 'react';

const asked = () => window.matchMedia('(prefers-reduced-motion: reduce)');

function subscribe(changed: () => void): () => void {
  const query = asked();
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
}

/** The game's own setting, or the computer's when that's null. */
export function useReducedMotion(setting: boolean | null = null): boolean {
  const system = useSyncExternalStore(subscribe, () => asked().matches);
  return setting ?? system;
}
