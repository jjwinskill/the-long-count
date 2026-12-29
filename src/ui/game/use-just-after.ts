import { useEffect, useState } from 'react';

/** Longer than anybody waits between quick presses, in milliseconds. */
const PAUSE = 450;

/**
 * True while something is over the table, and until the presses that were meant for it have stopped.
 * Whoever taps their way through a scene taps once too often, and that would bet the money that
 * they have just been lent.
 */
export function useJustAfter(isThere: boolean): boolean {
  const [wasThere, setWasThere] = useState(isThere);
  if (isThere && !wasThere) setWasThere(true);
  const isSettling = wasThere && !isThere;
  useEffect(() => {
    if (!isSettling) return;
    let timer = 0;
    const wait = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setWasThere(false), PAUSE);
    };
    wait();
    window.addEventListener('pointerdown', wait, { capture: true });
    window.addEventListener('keydown', wait, { capture: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', wait, { capture: true });
      window.removeEventListener('keydown', wait, { capture: true });
    };
  }, [isSettling]);
  return wasThere || isThere;
}
