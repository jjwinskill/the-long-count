import { useState } from 'react';
import { WayOn } from './game/CountCheck.tsx';
import { tryAgain } from './try-again.ts';

/** For whatever couldn't be fetched. It stays where it is until there's a connection again. */
export function TryAgain({ about }: { about?: string }) {
  const [isStillGone, setStillGone] = useState(false);
  return (
    <>
      <p className="still-gone" role="status">
        {isStillGone && 'There’s still no connection.'}
      </p>
      <WayOn
        focus
        {...(about && { about })}
        onClick={() => void tryAgain().then((could) => setStillGone(!could))}
      >
        Try again
      </WayOn>
    </>
  );
}
