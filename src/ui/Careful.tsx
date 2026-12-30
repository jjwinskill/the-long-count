import { useState } from 'react';

/** A button that asks before it does anything. */
export function Careful({
  name,
  loses,
  yes = 'Yes, start over',
  no = 'No, play on',
  onSure,
}: {
  name: string;
  loses: string;
  yes?: string;
  no?: string;
  onSure: () => void;
}) {
  const [asks, setAsks] = useState(false);
  if (!asks) {
    return (
      <button type="button" className="key" onClick={() => setAsks(true)}>
        {name}
      </button>
    );
  }
  return (
    <div className="sure" role="group" aria-label={`${name}?`}>
      <p>{loses}</p>
      <button type="button" className="key" autoFocus onClick={() => setAsks(false)}>
        {no}
      </button>
      <button
        type="button"
        className="key"
        onClick={() => {
          setAsks(false);
          onSure();
        }}
      >
        {yes}
      </button>
    </div>
  );
}
