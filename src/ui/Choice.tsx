import { useId, type ReactNode } from 'react';

/** One thing to set, with all its choices in a row. It works with a finger, a mouse and the arrow keys. */
export function Choice<T extends string | number>({
  name,
  about,
  choices,
  names,
  value,
  wide = false,
  onChange,
}: {
  name: string;
  /** What it does, for somebody who sees it for the first time. */
  about?: ReactNode;
  choices: readonly T[];
  names: Readonly<Record<T, string>>;
  value: T;
  /** There are many, or they're long, so they never fit beside the name in a narrow place. */
  wide?: boolean;
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div
      role="radiogroup"
      aria-label={name}
      aria-describedby={about ? id : undefined}
      className={wide ? 'choice choice-wide' : 'choice'}
    >
      <span className="choice-name">
        <span aria-hidden="true">{name}</span>
        {about && <small id={id}>{about}</small>}
      </span>
      <div className="choices">
        {choices.map((choice) => (
          <label key={choice}>
            <input
              type="radio"
              name={`${name}${id}`}
              checked={choice === value}
              onChange={() => onChange(choice)}
            />
            <span>{names[choice]}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
