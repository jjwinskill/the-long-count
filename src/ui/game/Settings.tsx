import { useEffect, useRef } from 'react';
import { AID_SETTINGS, AIDS, type Aid, type Aids } from '../../progress/aids.ts';
import { PACES, type Pace } from '../../table/pace.ts';
import { SoundSettings } from '../SoundSettings.tsx';
import { useSince } from './Key.tsx';
import { CHECK_CHOICES, type CheckChoice } from './playing.ts';

export interface Chosen {
  pace: Pace;
  aids: Aids;
  checks: CheckChoice;
  heat: boolean;
}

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

/** The pace, each aid and the count checks, until the levels and Free Play set them. */
export function Settings({
  chosen,
  onChange,
  onClose,
}: {
  chosen: Chosen;
  onChange: (chosen: Chosen) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const since = useSince(true);
  useEffect(() => {
    dialog.current!.showModal();
  }, []);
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
          <h2 id="settings-title">At this table</h2>
          <button type="submit" className="key key-gold">
            Done
          </button>
        </header>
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
          <Choice
            name="Pit boss"
            choices={HEAT_CHOICES}
            names={HEAT_NAMES}
            value={chosen.heat ? 'on' : 'off'}
            onChange={(heat) => onChange({ ...chosen, heat: heat === 'on' })}
          />
        </div>
        <div className="settings-sound">
          <SoundSettings />
        </div>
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
