import { useState } from 'react';
import { act } from '../../engine/act.ts';
import type { TableEvent } from '../../engine/events.ts';
import { dollars } from '../../engine/money.ts';
import { DEALT_BEFORE_SHUFFLE, RENO, type Rules } from '../../engine/rules.ts';
import { seededRandom } from '../../engine/shuffle.ts';
import { openTable } from '../../engine/table.ts';
import { PACES, type Pace } from '../../table/pace.ts';
import type { TableScreen } from '../../table/table-screen.ts';
import { Table } from '../Table.tsx';
import { nextActions } from './players.ts';
import './Demo.css';

const PACE_NAMES: Readonly<Record<Pace, string>> = {
  tap: 'Tap for each card',
  slow: 'Slow',
  medium: 'Medium',
  brisk: 'Brisk',
  full: 'Casino speed',
};

const DECKS: readonly Rules['decks'][] = [1, 2, 4, 6];

/**
 * A table that plays itself, so that there's something to watch before session 6 brings the
 * controls. To remove it, delete this folder and what uses it in App.tsx.
 */
export function Demo({ search }: { search: string }) {
  const asked = new URLSearchParams(search);
  const [pace, setPace] = useState<Pace>(
    () => PACES.find((known) => known === asked.get('pace')) ?? 'full',
  );
  const [rules, setRules] = useState<Rules>(() => rulesFor(Number(asked.get('decks') ?? 2)));
  const [screen, setScreen] = useState<TableScreen | null>(null);

  const start = (open: TableScreen) => {
    const seed = Number(asked.get('seed') ?? Math.random() * 2 ** 31);
    const random = seededRandom(seed);
    const table = openTable(rules, dollars(25));
    const playOn = () => {
      const events: TableEvent[] = [];
      for (const action of nextActions(table, random)) {
        const refusal = act(table, action, events);
        if (refusal) throw new Error(`The table refused to ${action.type}: ${refusal}.`);
      }
      open.play(events);
    };
    open.listen({ caughtUp: playOn });
    playOn();
    setScreen(open);
  };

  return (
    <div onPointerDown={() => screen?.tap()}>
      <Table rules={rules} pace={pace} onOpen={start}>
        <form className="demo" onPointerDown={(event) => event.stopPropagation()}>
          <p>The table plays itself for now.</p>
          <label>
            Speed
            <select
              value={pace}
              onChange={({ target }) => setPace(PACES[target.selectedIndex] ?? 'full')}
            >
              {PACES.map((choice) => (
                <option key={choice} value={choice}>
                  {PACE_NAMES[choice]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Decks
            <select
              value={rules.decks}
              onChange={({ target }) => setRules(rulesFor(Number(target.value)))}
            >
              {DECKS.map((decks) => (
                <option key={decks}>{decks}</option>
              ))}
            </select>
          </label>
        </form>
      </Table>
    </div>
  );
}

function rulesFor(asked: number): Rules {
  const decks = DECKS.find((known) => known === asked) ?? 2;
  return { ...RENO, decks, dealtBeforeShuffle: DEALT_BEFORE_SHUFFLE[decks] };
}
