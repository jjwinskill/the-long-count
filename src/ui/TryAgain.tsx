import { use, useState } from 'react';
import { WayOn } from './game/CountCheck.tsx';
import { ToTitle } from './to-title.ts';
import { tryAgain } from './try-again.ts';

/**
 * For whatever couldn't be fetched. It stays where it is until there's a connection again, and as
 * long as there's none the only other place to go is the title.
 */
export function TryAgain({ about }: { about?: string }) {
  const [isStillGone, setStillGone] = useState(false);
  const toTitle = use(ToTitle);
  return (
    <>
      <p className="still-gone" role="status">
        {isStillGone && 'There’s still no connection.'}
      </p>
      {toTitle && (
        <WayOn quiet onClick={toTitle}>
          To the title
        </WayOn>
      )}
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
