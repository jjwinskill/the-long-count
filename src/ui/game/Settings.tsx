import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AID_SETTINGS, AIDS, type Aid } from '../../progress/aids.ts';
import { PACES, type Pace } from '../../table/pace.ts';
import { SoundSettings } from '../SoundSettings.tsx';
import { useSince } from './Key.tsx';
import { CHECK_CHOICES, type CheckChoice, type Chosen } from './playing.ts';

const PACE_NAMES: Readonly<Record<Pace, string>> = {
  tap: 'Tap',
  slow: 'Slow',
  medium: 'Medium',
  brisk: 'Brisk',
  full: 'Casino',
};

const AID_NAMES: Readonly<Record<Aid, string>> = {
  'card values': 'Card values',
  'running count': 'Running count',
  'true count': 'True count',
  'bet advice': 'Bet advice',
  'play advice': 'Play advice',
};

const SETTING_NAMES = { always: 'Always', 'on request': 'Ask', gone: 'Off' } as const;

const HEAT_CHOICES = ['on', 'off'] as const;
const HEAT_NAMES = { on: 'Watching', off: 'Off' } as const;

const CHECK_NAMES: Readonly<Record<CheckChoice, string>> = {
  never: 'Off',
  'every hand': 'Every hand',
  'every other hand': 'Every other',
  'now and then': 'Surprise',
};

/** The pace, each aid and the count checks, at the table to try things at. */
export function Settings({
  chosen,
  onChange,
  onClose,
}: {
  chosen: Chosen;
  onChange: (chosen: Chosen) => void;
  onClose: () => void;
}) {
  return (
    <SettingsDialog title="At this table" onClose={onClose}>
      <div className="settings-aids">
        {AIDS.map((aid) => (
          <Choice
            key={aid}
            name={AID_NAMES[aid]}
            choices={AID_SETTINGS}
            names={SETTING_NAMES}
            value={chosen.aids[aid]}
            onChange={(setting) =>
              onChange({ ...chosen, aids: { ...chosen.aids, [aid]: setting } })
            }
          />
        ))}
      </div>
      <div className="settings-table">
        <Choice
          name="Dealing speed"
          choices={PACES}
          names={PACE_NAMES}
          value={chosen.pace}
          onChange={(pace) => onChange({ ...chosen, pace })}
        />
        <Choice
          name="Count checks"
          choices={Object.keys(CHECK_CHOICES) as CheckChoice[]}
          names={CHECK_NAMES}
          value={chosen.checks}
          onChange={(checks) => onChange({ ...chosen, checks })}
        />
        <WatchingChoice watching={chosen.heat} onChange={(heat) => onChange({ ...chosen, heat })} />
      </div>
    </SettingsDialog>
  );
}

export function WatchingChoice({
  watching,
  onChange,
}: {
  watching: boolean;
  onChange: (watching: boolean) => void;
}) {
  return (
    <Choice
      name="Pit boss"
      choices={HEAT_CHOICES}
      names={HEAT_NAMES}
      value={watching ? 'on' : 'off'}
      onChange={(choice) => onChange(choice === 'on')}
    />
  );
}

/** What's behind the settings button: whatever this table has to set, and then the sound. */
export function SettingsDialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sound = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const since = useSince(true);
  useEffect(() => {
    dialog.current!.showModal();
    // On a phone it doesn't all fit. As long as the end can't be seen, something says so.
    const seen = new IntersectionObserver(([last]) => setMore(!last!.isIntersecting), {
      root: dialog.current,
    });
    seen.observe(end.current!);
    return () => seen.disconnect();
  }, []);
  const goToSound = () => {
    sound.current!.querySelector('input')!.focus({ preventScroll: true });
    dialog.current!.scrollTo(0, dialog.current!.scrollHeight);
  };
  return (
    <dialog
      ref={dialog}
      className="settings"
      aria-labelledby="settings-title"
      onClose={onClose}
      // A click on the dialog itself, and not on anything in it, is a click beside it. The second
      // half of a double tap on the button that opened it is one too.
      onClick={({ target, currentTarget }) => {
        const beside = target === currentTarget && performance.now() - since.current > 400;
        if (beside) currentTarget.close();
      }}
    >
      <form method="dialog">
        <header>
          <h2 id="settings-title">{title}</h2>
          <button type="submit" className="key key-gold">
            Done
          </button>
        </header>
        {children}
        <div className="settings-sound" ref={sound}>
          <SoundSettings />
          <div ref={end} />
        </div>
        {more && (
          <button type="button" className="settings-more" onClick={goToSound}>
            <span>More below: sound</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 9l7 7 7-7" />
            </svg>
          </button>
        )}
      </form>
    </dialog>
  );
}

function Choice<T extends string>({
  name,
  choices,
  names,
  value,
  onChange,
}: {
  name: string;
  choices: readonly T[];
  names: Readonly<Record<T, string>>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={name} className="choice">
      <span className="choice-name" aria-hidden="true">
        {name}
      </span>
      <div className="choices">
        {choices.map((choice) => (
          <label key={choice}>
            <input
              type="radio"
              name={name}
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
