import { describe, expect, test } from 'vitest';
import { LEVELS } from '../../progress/levels.ts';
import { LONGEST_TALK, TALK, TALK_IN_FREE_PLAY, type Talk } from './dealer-words.ts';

const all = Object.entries(TALK).map(([level, talk]) => [Number(level), talk!] as const);
const everything = ({ hello, again, lines, shuffling }: Talk) => [
  hello,
  again,
  ...lines,
  ...shuffling,
];
/** Any number, written out or not. "One" is mostly not a number. */
const NUMBER =
  /\d|\b(?:zero|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|twenty|thirty|forty|fifty|sixty|hundred|thousand|dozen|third|twice|half|ninth)\b/i;

describe('what the dealer says', () => {
  test('is for the club, at every level there', () => {
    const club = LEVELS.filter(({ place }) => place === 'club').map(({ level }) => level);
    expect(all.map(([level]) => level)).toEqual(club);
    expect(new Set(all.map(([, { name }]) => name))).toEqual(new Set(['Virgil']));
  });

  test('is never about the game, so nobody can take it for a hint', () => {
    const about =
      /\b(?:cards?|decks?|shoes? is|hands?|aces?|kings?|queens?|jacks?|tens?|faces?|bets?|chips?|counts?|counting|plus|minus|high|low|hit|stand|double|split|bust|dealer|insurance|blackjack|win|won|lose|lost|luck|lucky|right|wrong|correct|sure|careful)\b/i;
    const said = all.flatMap(([level, talk]) =>
      everything(talk).map((line) => `${level}: ${line}`),
    );
    // Somebody took a glass home. That's not about cards.
    const hints = said.filter((line) => about.test(line.replace('As a souvenir, sure.', '')));
    expect(hints).toEqual([]);
    expect(said.length).toBeGreaterThan(50);
  });

  test('has no numbers in it on the first night, a few at the next level, and more on the last', () => {
    const share = all.map(
      ([, { lines }]) => lines.filter((line) => NUMBER.test(line)).length / lines.length,
    );
    expect(share[0]).toBe(0);
    expect(share[1]).toBeGreaterThan(0.5);
    expect(share[2]).toBeGreaterThan(0.5);
  });

  test('is short, and there’s enough of it that nothing comes back all the time', () => {
    for (const [level, talk] of all) {
      const said = everything(talk);
      expect(said.filter((line) => line.length > LONGEST_TALK)).toEqual([]);
      expect([level, new Set(said).size]).toEqual([level, said.length]);
      expect(talk.lines.length).toBeGreaterThanOrEqual(16);
    }
  });

  test('is about no night in particular in Free Play, and it’s Virgil’s own words', () => {
    const said = everything(TALK_IN_FREE_PLAY);
    expect(TALK_IN_FREE_PLAY.name).toBe('Virgil');
    expect(new Set(said).size).toBe(said.length);
    expect(TALK_IN_FREE_PLAY.lines.length).toBeGreaterThanOrEqual(32);
    const once = [...everything(TALK[3]!), ...everything(TALK[4]!)];
    expect(said.filter((line) => !once.includes(line))).toEqual([]);
    expect(said.filter((line) => /tomorrow|last night|town|first/i.test(line))).toEqual([]);
  });
});
