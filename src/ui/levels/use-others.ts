import { useEffect, useEffectEvent } from 'react';

/** Calls this whenever another page may have changed what's saved. */
export function useOthers(isAt: (key: string | null) => boolean, changed: () => void) {
  const heard = useEffectEvent(changed);
  const isOurs = useEffectEvent(isAt);
  useEffect(() => {
    // Another tab has saved, or this one was put aside by the browser and is back.
    const elsewhere = ({ key }: StorageEvent) => {
      if (key === null || isOurs(key)) heard();
    };
    const back = () => heard();
    window.addEventListener('storage', elsewhere);
    window.addEventListener('pageshow', back);
    document.addEventListener('visibilitychange', back);
    return () => {
      window.removeEventListener('storage', elsewhere);
      window.removeEventListener('pageshow', back);
      document.removeEventListener('visibilitychange', back);
    };
  }, []);
}
