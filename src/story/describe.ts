import { PEOPLE } from './art/people/index.ts';
import { PLACES } from './art/places/index.ts';
import type { LineScript, PanelScript } from './script.ts';

/** What a picture shows, in words: "Earl's kitchen. Earl Tackett deals a card across the table." */
export function describePanel(
  { place, people = [], shows }: PanelScript,
  /** What people do just now, instead of their pose. */
  now: LineScript['doing'] = {},
): string {
  if (shows) return shows;
  const doing = people.map(({ who, pose }) => {
    const { name, poses } = PEOPLE[who];
    return `${name} ${(poses as Record<string, { does: string }>)[now[who] ?? pose]!.does}.`;
  });
  return [`${PLACES[place].name}.`, ...doing].join(' ');
}

/** Who says a line, or null for the narrator. */
export function speakerOf({ who, voice }: LineScript): string | null {
  return who ? PEOPLE[who].name : (voice ?? null);
}
