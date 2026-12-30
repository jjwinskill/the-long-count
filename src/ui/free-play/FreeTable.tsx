import { useEffect, useState, useSyncExternalStore } from 'react';
import type { LevelPace } from '../../progress/levels.ts';
import { AID_SETTINGS, AIDS } from '../../progress/aids.ts';
import { ASKS, CHIPS_TO_BEGIN, placeOf, rulesOf } from '../../progress/free-play.ts';
import { Careful } from '../Careful.tsx';
import { Choice } from '../Choice.tsx';
import { Seated } from '../game/Game.tsx';
import { BOSSES } from '../levels/playthrough.ts';
import { PlayerSettings } from '../PlayerSettings.tsx';
import { SettingsDialog } from '../SettingsDialog.tsx';
import { useSettings } from '../settings.ts';
import { AID_NAMES, ASK_NAMES, SETTING_NAMES } from './choices.ts';
import { NumbersTable } from './NumbersTable.tsx';
import type { Visit } from './visit.ts';
import {
  ABOUT_HELP,
  CLEARING,
  goodCountText,
  NEXT_TABLES,
  rulesText,
  TABLE_NOT_KEPT,
} from './words.ts';
import '../App.css';
import '../levels/levels.css';
import './free-play.css';

export interface FreeTableProps {
  visit: Visit;
  /** Instead of the player's own, for trying something out. */
  pace: LevelPace | null;
  reduceMotion: boolean | null;
  /** To the screen where a table is picked. This one stays as it is until another is. */
  onPick: () => void;
  onLeave: () => void;
}

/** A table in Free Play: the one from the Story, with nothing around it but the player's own choices. */
export function FreeTable({ visit, pace, reduceMotion, onPick, onLeave }: FreeTableProps) {
  useSyncExternalStore(visit.subscribe, visit.changes);
  const settings = useSettings();
  const { heat, talk } = settings;
  useEffect(() => visit.follow({ heat, talk }), [visit, heat, talk]);
  const { choice } = visit.free;
  // Once, because other rules are another table.
  const [rules] = useState(() => rulesOf(choice));
  const [place] = useState(() => placeOf(choice));
  const { smallestBet } = choice;
  return (
    <main className="app">
      <Seated
        options={{ rules, smallestBet, cash: CHIPS_TO_BEGIN * smallestBet, boss: BOSSES[place] }}
        place={place}
        pace={pace ?? settings.pace}
        reduceMotion={reduceMotion}
        onOpen={(screen) => visit.sitAt(screen)}
        onAgain={() => visit.getUp()}
        menu={(close) => <FreeMenu {...{ visit, onPick, onLeave }} onClose={close} />}
        freePlay={{
          warning: visit.kept === 'not kept' ? TABLE_NOT_KEPT : null,
          again: ({ how }) => ({
            button: how === 'thrown out' ? 'Come back another night' : NEXT_TABLES.same,
            note: NEXT_TABLES.note,
          }),
          elsewhere: { button: NEXT_TABLES.other, onPress: onPick },
        }}
      />
      <h1 className="level-name">Free Play</h1>
    </main>
  );
}

/** Behind the settings button: the rules first, then how it's going, the help, and the ways out. */
function FreeMenu({
  visit,
  onPick,
  onLeave,
  onClose,
}: Pick<FreeTableProps, 'visit' | 'onPick' | 'onLeave'> & { onClose: () => void }) {
  useSyncExternalStore(visit.subscribe, visit.changes);
  const { free } = visit;
  const { choice } = free;
  return (
    <SettingsDialog title="At this table" onClose={onClose}>
      <div className="settings-table level-takes" data-part="your results">
        <div className="house-rules">
          <h3>The house rules</h3>
          <ul>
            {rulesText(choice).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p>{goodCountText(choice)}.</p>
        </div>
        <NumbersTable visit={free.visit} altogether={free.altogether} />
        <p>{ABOUT_HELP}</p>
        <Careful {...CLEARING} onSure={() => visit.clearNumbers()} />
      </div>
      <div className="settings-aids" data-part="help">
        {AIDS.map((aid) => (
          <Choice
            key={aid}
            name={AID_NAMES[aid]}
            choices={AID_SETTINGS}
            names={SETTING_NAMES}
            value={choice.aids[aid]}
            onChange={(setting) => visit.setAids({ ...choice.aids, [aid]: setting })}
          />
        ))}
        <Choice
          name="Count checks"
          wide
          choices={ASKS}
          names={ASK_NAMES}
          value={choice.asks}
          onChange={(asks) => visit.setAsks(asks)}
        />
        <button type="button" className="key" onClick={onPick}>
          {NEXT_TABLES.other}
        </button>
        <button type="button" className="key" onClick={onLeave}>
          Leave, and carry on later
        </button>
      </div>
      <PlayerSettings />
    </SettingsDialog>
  );
}
