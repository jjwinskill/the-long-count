import { expect, test } from 'vitest';
import { act } from '../../engine/act.ts';
import type { TableEvent } from '../../engine/events.ts';
import { dollars } from '../../engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from '../../engine/rules.ts';
import { seededRandom } from '../../engine/shuffle.ts';
import { openTable } from '../../engine/table.ts';
import { nextActions } from './players.ts';

test('the table that plays itself never gets stuck, with all five seats playing', () => {
  for (const rules of [HOT_SPRINGS, RENO, LAS_VEGAS]) {
    const random = seededRandom(7);
    const table = openTable(rules, dollars(25));
    const events: TableEvent[] = [];
    const refused: string[] = [];
    for (let step = 0; step < 20_000; step++) {
      for (const action of nextActions(table, random)) {
        const refusal = act(table, action, events);
        if (refusal) refused.push(`${action.type}: ${refusal}`);
      }
    }
    expect(refused).toEqual([]);
    expect(events.filter(({ type }) => type === 'round-over').length).toBeGreaterThan(2000);
    const dealt = events.filter((event) => event.type === 'round-started').length * 5;
    const hands = events.filter((event) => event.type === 'bet-placed').length;
    expect(hands).toBe(dealt);
  }
});
