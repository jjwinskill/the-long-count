import type { LevelPace } from '../progress/levels.ts';
import { PACES } from '../table/pace.ts';
import { Choice } from './Choice.tsx';
import { settings, useSettings, useSettingsKept } from './settings.ts';
import './PlayerSettings.css';

export const PACE_NAMES: Readonly<Record<LevelPace, string>> = {
  tap: 'Tap',
  slow: 'Slow',
  medium: 'Medium',
  brisk: 'Brisk',
  full: 'Casino',
};

const ON_OFF = ['on', 'off'] as const;
type OnOff = (typeof ON_OFF)[number];
const named = (on: boolean): OnOff => (on ? 'on' : 'off');

const HEAT_NAMES = { on: 'Watching', off: 'Off' } as const;
const TALK_NAMES = { on: 'Talks', off: 'Quiet' } as const;
const MOTION = ['auto', 'on', 'off'] as const;
const MOTION_NAMES = { auto: 'Like my device', on: 'On', off: 'Off' } as const;

/** Whether a pit boss watches. The same switch wherever it's shown. */
export function WatchingChoice({ about }: { about?: string }) {
  const { heat } = useSettings();
  return (
    <Choice
      name="Pit boss"
      {...(about && { about })}
      choices={ON_OFF}
      names={HEAT_NAMES}
      value={named(heat)}
      onChange={(choice) => settings.set({ heat: choice === 'on' })}
    />
  );
}

/** How fast the dealer goes in Free Play. */
export function PaceChoice({ about }: { about?: string }) {
  const { pace } = useSettings();
  return (
    <Choice
      name="Dealing speed"
      {...(about && { about })}
      choices={PACES}
      names={PACE_NAMES}
      value={pace}
      wide
      onChange={(next) => settings.set({ pace: next })}
    />
  );
}

/**
 * Everything that's set for the whole game and not for one table, but for the sound. It's the same
 * wherever it's opened from, and a change goes for everything at once.
 */
export function PlayerSettings({ levelPace }: { levelPace?: LevelPace }) {
  const { reduceMotion, talk } = useSettings();
  const isKept = useSettingsKept();
  return (
    <section className="settings-player" data-part="settings">
      <WatchingChoice about="In Free Play, and later in the Story" />
      <Choice
        name="Virgil"
        about="The dealer at the club in Hot Springs"
        choices={ON_OFF}
        names={TALK_NAMES}
        value={named(talk)}
        onChange={(choice) => settings.set({ talk: choice === 'on' })}
      />
      <Choice
        name="Reduce motion"
        about="Cards fade in instead of flying"
        choices={MOTION}
        names={MOTION_NAMES}
        value={reduceMotion === null ? 'auto' : named(reduceMotion)}
        onChange={(choice) =>
          settings.set({ reduceMotion: choice === 'auto' ? null : choice === 'on' })
        }
      />
      {levelPace ? (
        <p className="choice settings-fixed">
          <span className="choice-name">
            <span>Dealing speed: {PACE_NAMES[levelPace]}</span>
            <small>It belongs to the level. In Free Play it’s yours to set.</small>
          </span>
        </p>
      ) : (
        <PaceChoice about="In Free Play. In the Story each level has its own" />
      )}
      {!isKept && (
        <p className="settings-not-kept" role="status">
          This browser doesn’t keep your settings. They’re only for this visit.
        </p>
      )}
    </section>
  );
}
