import { AID_SETTINGS, AIDS } from '../../progress/aids.ts';
import { PACES } from '../../table/pace.ts';
import { Choice } from '../Choice.tsx';
import { AID_NAMES, SETTING_NAMES } from '../free-play/choices.ts';
import { PACE_NAMES } from '../PlayerSettings.tsx';
import { SettingsDialog } from '../SettingsDialog.tsx';
import { CHECK_CHOICES, type CheckChoice, type Chosen } from './playing.ts';

const HEAT_CHOICES = ['on', 'off'] as const;
const HEAT_NAMES = { on: 'Watching', off: 'Off' } as const;

const CHECK_NAMES: Readonly<Record<CheckChoice, string>> = {
  never: 'Off',
  'every hand': 'Every hand',
  'every other hand': 'Every other',
  'now and then': 'At random',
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
        {/* Only for this table, because it's one to try things at. */}
        <Choice
          name="Pit boss"
          choices={HEAT_CHOICES}
          names={HEAT_NAMES}
          value={chosen.heat ? 'on' : 'off'}
          onChange={(choice) => onChange({ ...chosen, heat: choice === 'on' })}
        />
      </div>
    </SettingsDialog>
  );
}
