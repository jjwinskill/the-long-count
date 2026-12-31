import { describe, expect, test } from 'vitest';
import { hiLoValue } from '../../counting/hi-lo.ts';
import { act } from '../../engine/act.ts';
import type { Rank } from '../../engine/card.ts';
import type { Play, TableEvent } from '../../engine/events.ts';
import { insuranceWins } from '../../engine/money.ts';
import { cardsToShuffle, openTable, type Table } from '../../engine/table.ts';
import { whyNot } from '../../engine/why-not.ts';
import { rulesOf, USUAL_TABLE } from '../../progress/free-play.ts';
import { findLevel, LAST_NIGHT, LEVELS, type AnyLevel } from '../../progress/levels.ts';
import { gradePlay } from '../../counting/grade.ts';
import { bestPlay } from '../../counting/strategy.ts';
import { PACES } from '../../table/pace.ts';
import { ranksIn, stack } from '../game/playing.ts';
import { LESSONS } from '../lessons/lessons.ts';
import { Student } from '../lessons/testing/student.ts';
import { sentencesIn, wordsIn } from '../lessons/problems.ts';
import { RULE_HANDS } from './rule-hands.ts';
import { allRules, mainRules, rulePages, WHATS_NEW } from './rules.ts';

/** One level in each town, and each says something else. */
const TOWNS = [findLevel(3), findLevel(6), findLevel(9)] as const;

/** Deals these cards at a level's table: the player's first, the dealer's, and so on. */
function deal(level: AnyLevel, cards: string, plays: readonly Play[] = []) {
  const table: Table = openTable(level.rules, level.smallestBet);
  const events: TableEvent[] = [];
  const wanted: Rank[] = ranksIn(cards);
  act(table, { type: 'shuffle', shoe: stack(cardsToShuffle(table), wanted) }, events);
  act(table, { type: 'sit', seat: 0, cash: 1_000 * level.smallestBet }, events);
  act(table, { type: 'bet', seat: 0, bet: level.smallestBet }, events);
  act(table, { type: 'deal' }, events);
  for (const play of plays) act(table, { type: play, seat: 0 }, events);
  const settled = events.flatMap((event) => (event.type === 'settled' ? [event] : []));
  const dealers = events.filter(({ type }) => type.startsWith('dealer-dealt'));
  return { table, settled, dealersCards: dealers.length };
}

/** What the card and the list say, held against what the engine does. */
describe('the house rules', () => {
  test('say what a blackjack pays, to the cent, and what the dealer’s takes', () => {
    for (const level of TOWNS) {
      const { rule, why } = mainRules(level)[0]!;
      const [win] = deal(level, 'A 9 K 7').settled;
      const said = why.match(/\$[\d.]+/g)!.map((amount) => 100 * Number(amount.slice(1)));
      expect(rule).toBe('Blackjack pays 3 to 2');
      expect(said).toEqual([win!.net, level.smallestBet, level.smallestBet]);
      const events: TableEvent[] = [];
      act(deal(level, '10 A 9 K').table, { type: 'insure', seat: 0, take: false }, events);
      const lost = events.find((event) => event.type === 'settled');
      expect(lost).toMatchObject({ net: -level.smallestBet });
    }
  });

  test('say what the dealer does with a soft 17, and whom that helps', () => {
    const said = TOWNS.map((level) => {
      const { dealersCards } = deal(level, '10 6 8 A 2', ['stand']);
      const hits = dealersCards > 2;
      const { rule, why } = mainRules(level)[1]!;
      expect(rule).toBe(hits ? 'The dealer hits soft 17' : 'The dealer stands on soft 17');
      expect(why).toContain(hits ? 'It helps the house' : 'It helps you');
      return hits;
    });
    expect(said).toEqual([true, true, false]);
  });

  test('say what can be doubled, and whether that goes for a split hand too', () => {
    const said = TOWNS.map((level) => {
      const may = (cards: string, plays: readonly Play[] = []) =>
        whyNot(deal(level, cards, plays).table, { type: 'double', seat: 0 }) === null;
      const [nine, soft, ten] = [may('5 6 4 10'), may('A 6 6 10'), may('6 6 4 10')];
      const afterSplit = may('8 6 8 10 3', ['split']);
      const { rule, why } = mainRules(level)[2]!;
      expect(ten).toBe(true);
      expect(nine).toBe(soft);
      expect(rule).toBe(nine ? 'Double on any first two cards' : 'Double only on 10 or 11');
      expect(why).toContain(
        nine ? 'can be doubled here. That helps you.' : 'can’t double a 9 here',
      );
      expect(why.endsWith(nine ? 'That helps you.' : 'That helps the house.')).toBe(true);
      expect(allRules(level)[2]).toBe(
        `${rule}, ${afterSplit ? 'after a split too' : 'and never after a split'}.`,
      );
      return [nine, afterSplit];
    });
    expect(said).toEqual([
      [true, true],
      [false, false],
      [true, true],
    ]);
  });

  test('say how many decks there are, and how far they’re dealt', () => {
    const parts = {
      'a bit more than half': 1 / 2,
      'about two thirds': 2 / 3,
      'about three quarters': 3 / 4,
    };
    const said = TOWNS.map((level) => {
      const { rule, why } = mainRules(level)[3]!;
      const { table } = deal(level, '2 2 2 2');
      const [words, part] = Object.entries(parts).find(([words]) => why.includes(words))!;
      const dealt = table.cutAt / table.shoe.length;
      expect(Math.abs(dealt - part)).toBeLessThan(0.06);
      if (words === 'a bit more than half') expect(dealt).toBeGreaterThan(1 / 2);
      expect(table.shoe).toHaveLength(52 * level.rules.decks);
      // A shuffled deck comes to zero, which is what the count starts at.
      const all = table.shoe.reduce((sum, { rank }) => sum + hiLoValue(rank), 0);
      expect(all).toBe(0);
      expect(why.endsWith('Then your count starts at zero again.')).toBe(true);
      return `${rule}, ${words}`;
    });
    expect(said).toEqual([
      'One deck, a bit more than half',
      'Two decks, about two thirds',
      'Four decks, about three quarters',
    ]);
  });

  test('say how far a pair can be split, and what aces get', () => {
    for (const level of TOWNS) {
      expect(allRules(level)[3]).toBe('Split up to four hands. Aces split once, one card each.');
      const splits: Play[] = ['split', 'split', 'split'];
      const { table } = deal(level, 'K 6 K 9 Q J Q', splits);
      expect(table.seats[0]!.hands).toHaveLength(4);
      expect(whyNot(table, { type: 'split', seat: 0 })).toBe('no-more-splits');
      // Both aces have one more card, and nobody's asked about either.
      const aces = deal(level, 'A 6 A 10 2 3 10', ['split']);
      expect(aces.settled).toHaveLength(2);
      // Also when the one more card is another ace.
      expect(deal(level, 'A 6 A 10 A 3 10', ['split']).settled).toHaveLength(2);
      expect(insuranceWins(100)).toBe(200);
      expect(allRules(level)[0]).toBe('Blackjack pays 3 to 2, and insurance 2 to 1.');
    }
  });

  test('are there for every level, short, and with its own smallest bet', () => {
    const all: AnyLevel[] = [...LEVELS, LAST_NIGHT];
    for (const level of all) {
      const list = allRules(level);
      expect(list).toHaveLength(6);
      expect(Math.max(...list.map((line) => line.length))).toBeLessThan(56);
      if (level.money === 'dollars') {
        const smallest = `$${(level.smallestBet / 100).toLocaleString('en-US')}`;
        expect(list[5]).toBe(`Bet ${smallest} or more. There’s no limit.`);
      }
    }
  });
});

test('the rules of a table in Free Play are what the engine does, whatever has been picked', () => {
  let tables = 0;
  for (const decks of [1, 2, 4, 6] as const) {
    for (const dealerHitsSoft17 of [true, false]) {
      for (const doubleOn of ['any-two-cards', '10-or-11'] as const) {
        for (const doubleAfterSplit of [true, false]) {
          for (const blackjackPays of ['3-to-2', '6-to-5'] as const) {
            const own = { dealerHitsSoft17, doubleOn, doubleAfterSplit, blackjackPays };
            const rules = rulesOf({ ...USUAL_TABLE, decks, rulesFrom: 'own', own });
            const level = { ...findLevel(9), rules, smallestBet: 500 };
            const may = (cards: string, plays: readonly Play[] = []) =>
              whyNot(deal(level, cards, plays).table, { type: 'double', seat: 0 }) === null;
            const win = deal(level, 'A 9 K 7').settled[0]!.net;
            const hits = deal(level, '10 6 8 A 2', ['stand']).dealersCards > 2;
            const after = may('8 6 8 10 3', ['split']);
            const any = may('5 6 4 10') && may('A 6 6 10');
            const { length } = deal(level, '2 2 2 2').table.shoe;
            const [blackjack, soft17, double, , shoe, bet] = allRules(level);
            expect(blackjack).toContain(win === 750 ? 'pays 3 to 2' : win === 600 ? '6 to 5' : '?');
            expect(soft17).toBe(`The dealer ${hits ? 'hits' : 'stands on'} soft 17.`);
            expect(double).toBe(
              `Double ${any ? 'on any first two cards' : 'only on 10 or 11'}, ${after ? 'after a split too' : 'and never after a split'}.`,
            );
            expect(shoe).toMatch({ 52: /^One/, 104: /^Two/, 208: /^Four/, 312: /^Six/ }[length]!);
            expect(bet).toContain('$5 or more');
            tables += 1;
          }
        }
      }
    }
  }
  expect(tables).toBe(64);
});

test('everything on a rule card is two short sentences at the most', () => {
  const cards = [...TOWNS.flatMap(rulePages), ...TOWNS.flatMap(mainRules)];
  expect(cards.length).toBeGreaterThan(12);
  for (const { rule, why } of cards) {
    expect(wordsIn(rule)).toBeLessThan(8);
    expect(sentencesIn(why).length).toBeLessThanOrEqual(2);
    expect(sentencesIn(why).filter((sentence) => wordsIn(sentence) > 14)).toEqual([]);
  }
});

test('the club is said to play by the same rules as the kitchen, and it does', () => {
  const [kitchen, club] = [findLevel(2), findLevel(3)];
  expect(club.rules).toBe(kitchen.rules);
  expect([WHATS_NEW.club![0]!.rule, WHATS_NEW.club![0]!.why].join(' ')).toMatch(
    /Same rules.*the way it did at Earl’s.*dollars/,
  );
  // And what's said to be new is what's different.
  expect([kitchen.money, club.money]).toEqual(['matchsticks', 'dollars']);
  expect([kitchen.others, club.others]).toEqual([0, 1]);
  expect([kitchen.pace, club.pace]).toEqual(['tap', 'slow']);
  expect(WHATS_NEW.club![1]!.why).toMatch(/Somebody plays beside you.*don’t wait for a tap/);
});

describe('the card on arriving in Reno', () => {
  const reno = findLevel(6);
  const pages = rulePages(reno);
  const all = pages.map(({ rule, why }) => `${rule}. ${why}`).join(' ');

  test('has what changed since Hot Springs, one thing at a time, and one page for what didn’t', () => {
    expect(pages.map(({ rule }) => rule)).toEqual([
      'A bigger, faster room',
      'Double only on 10 or 11',
      'What to do instead',
      'Two decks',
      'No doubling after a split',
      'The rest is the same',
    ]);
    // What's the same is on one page, and it is: every rule there was on the last town's card.
    const before = mainRules(findLevel(5)).map(({ rule }) => rule);
    const same = mainRules(reno).filter(({ rule }) => before.includes(rule));
    expect(same.map(({ rule }) => rule)).toEqual([
      'Blackjack pays 3 to 2',
      'The dealer hits soft 17',
    ]);
    expect(pages.at(-1)!.why).toBe(
      'Blackjack pays 3 to 2, and the dealer hits soft 17. It’s all behind the settings button at the table.',
    );
    // Nobody who comes to a club with Earl's own rules is told that they've changed.
    expect(rulePages(findLevel(3))).toEqual([...WHATS_NEW.club!, ...mainRules(findLevel(3))]);
    expect(rulePages(findLevel(9)).map(({ rule }) => rule)).toEqual([
      'The dealer stands on soft 17',
      'Double on any first two cards',
      'Four decks',
      'Double after a split too',
      'The rest is the same',
    ]);
  });

  test('says outright what level 1 taught to double and can’t be doubled here, and what to do instead', () => {
    const taught = LESSONS.get('doubling')!.steps.concat(LESSONS.get('aces')!.steps);
    const doubled = taught
      .flatMap(({ teaches }) => teaches ?? [])
      .filter(({ play }) => play === 'double')
      .flatMap(({ hands, against }) => {
        const [kind, totals] = hands.split(' ') as [string, string];
        const [from, to = from] = totals.split('-').map(Number) as [number, number?];
        const [low] = against.split('-');
        return Array.from({ length: to - from + 1 }, (_, more) => ({
          kind,
          total: from + more,
          low,
        }));
      });
    const cardsFor = ({ kind, total, low }: (typeof doubled)[number]) => {
      const [one, two] = kind === 'soft' ? ['A', total - 11] : [total - 4, 4];
      // The player's first, the dealer's, the player's second, and the one that's face down.
      return `${one} ${low} ${two} 10`;
    };
    const outcomes = doubled.map((hand) => {
      const { table } = deal(reno, cardsFor(hand));
      const may = whyNot(table, { type: 'double', seat: 0 }) === null;
      return [`${hand.kind} ${hand.total}`, may ? 'double' : bestPlay(table, null)];
    });
    expect(Object.fromEntries(outcomes)).toEqual({
      'hard 9': 'hit',
      'hard 10': 'double',
      'hard 11': 'double',
      'soft 13': 'hit',
      'soft 14': 'hit',
      'soft 15': 'hit',
      'soft 16': 'hit',
      'soft 17': 'hit',
      'soft 18': 'stand',
    });
    expect(all).toContain('You can’t double a 9 here, or a hand with an ace.');
    // All of them take a card but one, an ace and a 7, and that's what the card says.
    const stands = outcomes.filter(([, play]) => play === 'stand');
    expect(stands).toEqual([['soft 18', 'stand']]);
    expect(all).toContain(
      'If you’d have doubled, take a card instead. Only with an ace and a 7 do you stand.',
    );
  });

  test('has the smallest bet, the pace and the quiet right, and says that no split hand is doubled', () => {
    const [news] = WHATS_NEW.reno!;
    expect(news!.why).toContain(`Every bet is $${reno.smallestBet / 100} or more.`);
    expect(findLevel(5).smallestBet).toBeLessThan(reno.smallestBet);
    // Right counts may have brought Virgil up to full speed, so it's only so of how they begin.
    expect(news!.why).toContain('The dealer starts out faster');
    const begins = (place: string) =>
      LEVELS.filter((level) => level.place === place).map(({ pace }) => PACES.indexOf(pace));
    expect(Math.max(...begins('club'))).toBeLessThan(Math.min(...begins('reno')));
    const { table } = deal(reno, '8 6 8 10 3', ['split']);
    expect(whyNot(table, { type: 'double', seat: 0 })).toBe('not-after-a-split');
    expect(all).toContain(
      'Split a pair, and neither of the two hands can be doubled. That helps the house too.',
    );
    // And the other way around in Las Vegas.
    const later = rulePages(findLevel(9)).find(({ rule }) => rule === 'Double after a split too')!;
    expect(later.why).toMatch(/each of the two hands can be doubled\. That helps you\.$/);
  });

  test('has hands to try that can’t be doubled there, each with one right play by its own rules', () => {
    const script = RULE_HANDS.reno!;
    const right = script.steps.map((step, at) => {
      if (step.ask !== 'play') return null;
      const { lesson, view } = new Student(script, null, reno.level).goTo(at);
      const { rightPlays } = gradePlay(lesson.table, 'hit', null);
      expect(rightPlays).toEqual([step.right]);
      const { keys } = view;
      expect(keys.type === 'play' && keys.whyNot.double).toBe(
        'Here you can only double on 10 or 11.',
      );
      return step.deal!.hand;
    });
    expect(right).toEqual(['5 4', 'A 7']);
  });
});
