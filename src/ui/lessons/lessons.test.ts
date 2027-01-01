import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { gradeInsurance, gradePlay } from '../../counting/grade.ts';
import { decksLeft } from '../../counting/true-count.ts';
import { points } from '../../engine/card.ts';
import { act } from '../../engine/act.ts';
import { isSoft, total } from '../../engine/hand.ts';
import type { Play } from '../../engine/events.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from '../../engine/rules.ts';
import { seededRandom, shuffle } from '../../engine/shuffle.ts';
import { cardsToShuffle, openTable, type Table } from '../../engine/table.ts';
import { whyNot } from '../../engine/why-not.ts';
import { LEVELS } from '../../progress/levels.ts';
import { PARTS as AROUND } from '../levels/parts.ts';
import { RULE_HANDS } from '../levels/rule-hands.ts';
import { LESSONS } from './lessons.ts';
import { cardsAgainst, notSo, problemsIn, range, sentencesIn, wordsIn } from './problems.ts';
import type { LessonScript, PickScript, Rule, StepScript } from './script.ts';
import { inDigits, rightPick, wrongNumbers, wrongPicks, type Measured } from './testing/numbers.ts';
import { Student } from './testing/student.ts';
import { everythingSaid, type Said } from './testing/table-talk.ts';

const MATH = readFileSync('docs/research/counting-math.md', 'utf8');
/** Every heading, the way a link to it is written. */
const SOURCES = new Set(
  [...MATH.matchAll(/^#{2,4} (.+)$/gm)].map(([, heading]) =>
    heading!
      .toLowerCase()
      .replace(/[^\p{L}\p{N} -]/gu, '')
      .replaceAll(' ', '-'),
  ),
);

const all = [...LESSONS];
const TOWNS = [HOT_SPRINGS, { ...RENO, doubleOn: 'any-two-cards' as const }, LAS_VEGAS];
/** Whether a lesson is for a level where the count decides on some plays. */
const goesByTheCount = (lesson: string) =>
  LEVELS.some(({ level, playsBy }) => playsBy !== 'chart' && lessonsBefore(level).includes(lesson));
const lessonsBefore = (level: number) =>
  (AROUND[level]?.before ?? []).flatMap((part) => ('lesson' in part ? [part.lesson] : []));

describe('every lesson', () => {
  test('has a why, a show and a try, no more than two short sentences at a time, and a source', () => {
    expect(all.length).toBeGreaterThan(6);
    expect(
      all.flatMap(([name, lesson]) => problemsIn(lesson, SOURCES).map((p) => `${name}: ${p}`)),
    ).toEqual([]);
  });

  test('takes less than 45 seconds, with something to answer within 10', () => {
    const times = all.map(([name, lesson]) => {
      const { time, firstTouch } = new Student(lesson).finish();
      return { name, seconds: time / 1000, first: firstTouch! / 1000 };
    });
    expect(times.filter(({ seconds }) => seconds >= 45)).toEqual([]);
    expect(times.filter(({ first }) => first >= 10)).toEqual([]);
    // Somebody has to have read something, or the time says nothing.
    expect(Math.min(...times.map(({ seconds }) => seconds))).toBeGreaterThan(15);
  });

  test('is part of two to three minutes at its level, and none is left out', () => {
    const levels = Object.keys(AROUND).map(Number);
    const minutes = levels.map((level) =>
      lessonsBefore(level)
        .map((name) => new Student(LESSONS.get(name)!).finish().time)
        .reduce((sum, time) => sum + time / 60_000, 0),
    );
    expect(minutes.filter((time) => time > 3)).toEqual([]);
    expect(levels.flatMap(lessonsBefore).sort()).toEqual(all.map(([name]) => name).sort());
  });

  test('asks for a play that’s the only right one in all three towns, and refuses the others', () => {
    const asked = all.flatMap(([name, lesson]) =>
      lesson.steps.flatMap((step, at) => (step.ask === 'play' ? [{ name, lesson, step, at }] : [])),
    );
    expect(asked.length).toBeGreaterThan(12);
    for (const { name, lesson, step, at } of asked) {
      // With another number of decks the same cards would be another true count.
      for (const rules of goesByTheCount(name) ? [RENO] : TOWNS) {
        const student = new Student(lesson, at, undefined, rules);
        const { table } = student.lesson;
        student.look();
        // From level 8 on it goes by the count as well, by exactly what's on the table.
        const count = goesByTheCount(name)
          ? { running: student.running, marks: 'half' as const }
          : null;
        const where = `${name}: ${step.say}`;
        if (step.right === 'insurance' || step.right === 'no insurance') {
          const best = step.right === 'insurance';
          const grade = gradeInsurance(table, best, count);
          expect(grade, where).toMatchObject({ best, eitherIsRight: false });
        } else {
          expect(gradePlay(table, step.right, count).rightPlays, where).toEqual([step.right]);
        }
      }
    }
  });
});

test('a count that’s said over cards on the table is what those cards come to, and that hand is over', () => {
  const dealt = all.flatMap(([name, lesson]) =>
    lesson.steps.flatMap((step, at) =>
      step.deal && step.count !== undefined ? [{ name, lesson, at, count: step.count }] : [],
    ),
  );
  expect(dealt.length).toBeGreaterThan(2);
  for (const { name, lesson, at, count } of dealt) {
    const student = new Student(lesson).goTo(at);
    expect([name, student.running, student.lesson.table.step]).toEqual([name, count, 'bets']);
    // And it's with as many decks left as the picture says.
    const { shoe, next } = student.lesson.table;
    expect([name, decksLeft(shoe.length - next)]).toEqual([name, lesson.steps[at]!.decks]);
  }
});

/** Texts with a number that no test can work out, and why it's right. */
const NOT_WORKED_OUT: readonly string[] = [
  // From a simulation that's written up in counting-math.md: 414 bets ahead, give or take 120.
  'Right play, wrong card. Do that a thousand times, and you’re way ahead.',
];

/** The rows of a table in docs/research/, each as its cells, from the line after this text on. */
function rowsAfter(page: string, text: string): string[][] {
  const [, rest] = page.split(text) as [string, string];
  const lines = rest.split('\n');
  const from = lines.findIndex((line) => line.startsWith('|'));
  const to = lines.findIndex((line, at) => at > from && !line.startsWith('|'));
  return lines.slice(from, to).map((line) =>
    line
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim()),
  );
}

const RESULTS = readFileSync('docs/research/simulation-results.md', 'utf8');
const [cards, busts] = [0, 2].map((row) => rowsAfter(MATH, '### How often the dealer busts')[row]!);
const [, , level5] = rowsAfter(RESULTS, '<!-- against-flat -->');
const MEASURED: Measured = {
  busts: new Map(
    cards!.slice(1).map((card, at) => [card === 'Ace' ? 11 : +card, parseInt(busts![at + 1]!)]),
  ),
  edges: new Map(
    rowsAfter(RESULTS, '**Hot Springs**\n\n| Running count |')
      .concat(rowsAfter(RESULTS, '<!-- counts -->\n\n**Hot Springs**'))
      .filter(([count]) => /^[+-]?\d+$/.test(count!))
      .map(([count, , edge]) => [Number(count), parseFloat(edge!)]),
  ),
  edgesInReno: new Map(
    rowsAfter(RESULTS, '**Reno**\n\n| True count |')
      .concat(rowsAfter(RESULTS.split('<!-- counts -->')[1]!, '**Reno**'))
      .filter(([count]) => /^[+-]?\d+$/.test(count!))
      .map(([count, , edge]) => [Number(count), parseFloat(edge!)]),
  ),
  insurance: new Map(
    rowsAfter(RESULTS, '<!-- count-plays -->')
      .filter(
        ([rules, play], row) => row === 0 || (rules === '2, H17' && play === 'Taking insurance'),
      )
      .reduce<[number, number][]>(
        (_, cells, row, [counts]) =>
          row === 0
            ? []
            : cells
                .slice(2)
                .map((won, at) => [Number(counts![at + 2]!.replace('−', '-')), parseFloat(won)]),
        [],
      ),
  ),
  flat: parseFloat(level5![1]!),
  byTheTable: parseFloat(level5![2]!),
};

/** The hand to try on each rule card is read like any lesson, at the first level in its town. */
const RULE_CARDS = Object.entries(RULE_HANDS).map(([place, script]) => {
  const { level } = LEVELS.find((one) => one.place === place)!;
  return { name: `the hand on the rule card (${place})`, script: script, level };
});

describe('the hand on a rule card', () => {
  test('is short, has a source for everything, and says no more than two sentences at a time', () => {
    expect(RULE_CARDS.length).toBeGreaterThan(0);
    for (const { name, script, level } of RULE_CARDS) {
      // It isn't a lesson, so it has no parts. That's all it may do without.
      const steps = script.steps.map((step) => ({ ...step, part: 'why' as const }));
      const problems = problemsIn({ ...script, steps }, SOURCES);
      const expected = [
        'It has no "show".',
        'It has no "try".',
        'There’s nothing to try in "try".',
      ];
      expect([name, ...problems]).toEqual([name, ...expected]);
      expect(new Student(script, null, level).finish().time).toBeLessThan(35_000);
    }
  });
});

describe('the numbers in every lesson', () => {
  const said = [
    ...all.flatMap(([name, lesson]) => everythingSaid(lesson).map((one) => ({ ...one, name }))),
    ...RULE_CARDS.flatMap(({ name, script, level }) =>
      everythingSaid(script, level).map((one) => ({ ...one, name })),
    ),
  ];

  test('are what the cards on the table and the game’s own tables come to', () => {
    // Otherwise there's nothing to compare with.
    expect([MEASURED.busts.get(6), MEASURED.busts.get(11)]).toEqual([44, 20]);
    expect([MEASURED.edges.get(3), MEASURED.edges.get(-3)]).toEqual([2.17, -2.2]);
    expect([1, 2, 4].map((count) => MEASURED.edgesInReno.get(count))).toEqual([-0.11, 0.36, 1.19]);
    expect([level5![0], MEASURED.flat, MEASURED.byTheTable]).toEqual(['Level 5', -0.08, 1.26]);
    expect(said.length).toBeGreaterThan(100);
    const problems = said
      .filter(({ text }) => !NOT_WORKED_OUT.includes(text))
      .flatMap((one) => wrongNumbers(one, MEASURED).map((problem) => `${one.name}: ${problem}`));
    expect(problems).toEqual([]);
    expect(NOT_WORKED_OUT.filter((text) => !said.some((one) => one.text === text))).toEqual([]);
  });

  test('can’t be one off anywhere, plus can’t be minus and high can’t be low, without somebody noticing', () => {
    const changed = said
      .filter(({ text }) => !NOT_WORKED_OUT.includes(text))
      .flatMap((one) => {
        const text = inDigits(one.text);
        const numbers = [...text.matchAll(/\d+/g)].flatMap(({ 0: number, index }) =>
          [1, -1].map(
            (by) => text.slice(0, index) + (+number + by) + text.slice(index + number.length),
          ),
        );
        const turned = (from: RegExp, words: Readonly<Record<string, string>>) =>
          [...text.matchAll(from)].map(
            ({ 0: word, index }) =>
              text.slice(0, index) + words[word.toLowerCase()]! + text.slice(index + word.length),
          );
        const signs = [
          ...turned(/\b(?:plus|minus)\b/gi, { plus: 'minus', minus: 'plus' }),
          ...turned(/\b(?:higher|lower)(?= it goes| the count)/gi, {
            higher: 'lower',
            lower: 'higher',
          }),
          ...turned(/\b(?:your|my)(?= side)/gi, { your: 'my', my: 'your' }),
          ...turned(/\b(?:high|low)(?= counts| card that’s gone)/gi, { high: 'low', low: 'high' }),
          ...turned(/(?<=kings )in(?= there)/gi, { in: 'out of' }),
          ...turned(/\b(?:good|bad)(?= news| for you\.)/gi, { good: 'bad', bad: 'good' }),
          ...turned(/\b(?:low|middle)(?= card[.,])/gi, { low: 'high', middle: 'low' }),
          ...turned(/\bdoesn’t count(?: yet)?(?=\.)/gi, {
            'doesn’t count': 'counts',
            'doesn’t count yet': 'counts too',
          }),
          ...turned(/\bcan’t(?= count it)/gi, { 'can’t': 'can' }),
          ...turned(/\b(?:don’t start over|start again)/gi, {
            'don’t start over': 'start over',
            'start again': 'don’t start again',
          }),
          // Rounding the wrong way, dividing the wrong way round, and which way is good
          ...turned(/\blower(?= one)/gi, { lower: 'higher' }),
          ...turned(/(?<=just )below/gi, { below: 'above' }),
          ...turned(/\bdivided by(?= the decks left)/gi, { 'divided by': 'times' }),
          ...turned(/\bbetter(?=(?: off)?\. [TIF])/gi, { better: 'worse' }),
          ...turned(/\bhigh(?= cards are)/gi, { high: 'low' }),
          ...turned(/\bworse(?= for you)/gi, { worse: 'better' }),
          ...turned(/(?<=you’re )ahead/gi, { ahead: 'behind' }),
          ...turned(/(?<=deck is )more/gi, { more: 'less' }),
          ...turned(/\bmore(?=\.$)/gi, { more: 'less' }),
          ...turned(/(?<=too )(?:much|little)/gi, { much: 'little', little: 'much' }),
          ...turned(/(?<=for )(?:you|me)\b/gi, { you: 'me', me: 'you' }),
          ...turned(/\bhalf(?= as many)/gi, { half: 'twice' }),
          ...turned(/\b(?:biggest|smallest)(?= bet)/gi, {
            biggest: 'smallest',
            smallest: 'biggest',
          }),
          ...turned(/\bjust below(?= it)/gi, { 'just below': 'nearest to' }),
          ...turned(/\b(?:running|true)(?= count)/gi, { running: 'true', true: 'running' }),
          ...turned(/(?<=decks )left/gi, { left: 'dealt' }),
          ...turned(/\beverybody’s(?= cards)/gi, { 'everybody’s': 'only your own' }),
          ...turned(/(?<=rounded )down/gi, { down: 'up' }),
          ...turned(/\bdivide(?= as always)/gi, { divide: 'multiply' }),
          // The tray
          ...turned(/\b(?:quarter|half)(?= (?:as high|a deck in the tray|of one))/gi, {
            quarter: 'half',
            half: 'a quarter',
          }),
          ...turned(/\bhalf a(?= deck’s in)/gi, { 'half a': 'one' }),
          ...turned(/\b(?:half|twice)(?= as (?:much|big))/gi, { half: 'twice', twice: 'half' }),
          // The pit boss
          ...turned(/\balways(?= safe)/gi, { always: 'never' }),
          ...turned(/(?<=and )right(?= when the advice)/gi, { right: 'wrong' }),
          ...turned(/(?<=more than )twice/gi, { twice: 'half' }),
          ...turned(/(?<=you )don’t(?= have to\.)/gi, { 'don’t': 'always' }),
          ...turned(/(?<=Each tip does )less/gi, { less: 'more' }),
          ...turned(/(?<=it’s )free/gi, { free: 'not free' }),
          ...turned(/\bbad(?=, and Gus)/gi, { bad: 'good' }),
          ...turned(/(?<=those cards )still/gi, { still: 'don’t' }),
          ...turned(/\bright(?= answers from that)/gi, { right: 'wrong' }),
          // The plays that go by the count
          ...turned(/(?<=\d )up(?=[,.])/gi, { up: 'down' }),
          ...turned(/(?<=or )more(?=, the count)/gi, { more: 'less' }),
          ...turned(/\b(?:more|less)(?= than one card| often)/gi, { more: 'less', less: 'more' }),
          ...turned(/\bhits(?= \d)/gi, { hits: 'stands on' }),
          ...turned(/\bstand on(?= \d+ against)/gi, { 'stand on': 'hit' }),
          ...turned(/\bhigher(?= count to stand)/gi, { higher: 'lower' }),
          ...turned(/(?<=changes a )hard/gi, { hard: 'soft' }),
          ...turned(/\balways(?= split)/gi, { always: 'never' }),
          ...turned(/\bbelow(?= 0 it’s)/gi, { below: 'above' }),
          ...turned(/(?<=\d )isn’t(?= enough| your biggest)/gi, { 'isn’t': 'is' }),
          ...turned(/(?<=cards )don’t(?= matter)/gi, { 'don’t': 'really' }),
          ...turned(/(?<=always round )down/gi, { down: 'up' }),
          ...turned(/(?<=counts )up(?=, you insure)/gi, { up: 'down' }),
          ...turned(/\b(?:always|never)(?= (?:add )?to the)/gi, {
            always: 'never',
            never: 'always',
          }),
        ];
        return [...numbers, ...signs].map((text): Said & { name: string } => ({ ...one, text }));
      });
    expect(changed.length).toBeGreaterThan(200);
    const missed = changed.filter((one) => wrongNumbers(one, MEASURED).length === 0);
    expect(missed.map(({ name, text }) => `${name}: ${text}`)).toEqual([]);
    // Another way to say something about the card that's face down has to be read by somebody first.
    const unread = { ...said[0]!, text: 'Forget about a face-down card.' };
    expect(wrongNumbers(unread, MEASURED).join()).toContain('nobody can check');
  });

  test('say nothing new about dividing, rounding or whom to count that nobody has read', () => {
    // Each of these once got through in place of what's there. There's no number in them that's off.
    const wrong: Record<string, string[]> = {
      'the-new-bets': [
        'Plus 4, and two decks left. Bet first, then divide.',
        '$200. And when the count drops, leave your bet right there.',
      ],
      'why-divide': [
        'Plus 3. Divide by the decks that have been dealt.',
        'Plus 4. The fewer decks are left, the less the count is worth.',
      ],
      'round-down': [
        'Plus 6. Always round up, and you’ll never miss a good hand.',
        'Plus 6. Round up when the cards look good, and down when they don’t.',
      ],
      'two-numbers': ['Count your cards and mine. The others at the table don’t matter.'],
    };
    for (const [name, texts] of Object.entries(wrong)) {
      for (const text of texts) {
        // In every place where something is said that begins like it.
        const isSaid = (one: Said & { name: string }) =>
          one.name === name && one.text.startsWith(text.split(' ')[0]!);
        const places = said.filter(isSaid);
        expect([text, places.length > 0]).toEqual([text, true]);
        for (const place of places) {
          expect([text, wrongNumbers({ ...place, text }, MEASURED).join()]).toEqual([
            text,
            expect.stringContaining('nobody can check what’s said about'),
          ]);
        }
      }
    }
  });

  test('make one pick right, and it’s the one that’s marked', () => {
    const asked = said.filter(
      ({ step, text }) => step.ask === 'pick' && !step.all && text === step.say,
    );
    expect(asked.length).toBeGreaterThan(5);
    for (const one of asked) {
      const step = one.step as PickScript;
      const marked = step.picks.find(({ right }) => right)!.name;
      expect([one.text, rightPick(step, one, MEASURED)]).toEqual([one.text, marked]);
      // And what's said about each of the others is so.
      expect(wrongPicks(step, MEASURED)).toEqual([]);
    }
  });
});

test('whoever does only what the lessons say plays well enough for level 1', () => {
  const rules = lessonsBefore(1).flatMap((name) =>
    LESSONS.get(name)!.steps.flatMap(({ teaches }) => teaches ?? []),
  );
  const { right, asked } = playBy(rules, 6_000);
  expect(asked).toBeGreaterThan(7_000);
  expect(right / asked).toBeGreaterThan(0.97);
  // Without the lessons about doubling and splitting it's hardly enough, so they're needed.
  const half = playBy(
    rules.filter(({ play }) => play !== 'double' && play !== 'split'),
    6_000,
  );
  expect(half.right / half.asked).toBeLessThan(0.93);
});

/** Plays by these rules and nothing else. What no rule says is hit below 17. */
function playBy(rules: readonly Rule[], hands: number) {
  const random = seededRandom(1010);
  const table = openTable(HOT_SPRINGS, 200);
  act(table, { type: 'sit', seat: 0, cash: 1e12 });
  const tally = { right: 0, asked: 0 };
  for (let hand = 0; hand < hands; hand++) {
    if (table.waitingFor === 'shuffle') {
      act(table, { type: 'shuffle', shoe: shuffle(cardsToShuffle(table), random) });
    }
    act(table, { type: 'bet', seat: 0, bet: 200 });
    act(table, { type: 'deal' });
    while (table.step !== 'bets') {
      if (table.waitingFor === 'shuffle') {
        act(table, { type: 'shuffle', shoe: shuffle(cardsToShuffle(table), random) });
      } else if (table.waitingFor === 'insurance') {
        act(table, { type: 'insure', seat: 0, take: false });
      } else {
        const play = choose(rules, table);
        tally.asked += 1;
        if (gradePlay(table, play, null).right) tally.right += 1;
        act(table, { type: play, seat: 0 });
      }
    }
  }
  return tally;
}

function choose(rules: readonly Rule[], table: Table): Play {
  const { cards } = table.seats[0]!.hands[table.turn!.hand]!;
  const dealer = points(table.dealer.cards[0]!);
  const [one, two] = cards.map(points);
  const names = [`${isSoft(cards) ? 'soft' : 'hard'} ${total(cards)}`];
  if (cards.length === 2 && one === two) names.unshift(`pair ${one}`);
  for (const name of names) {
    const [kind, value] = name.split(' ');
    const said = rules.filter(({ hands, against }) => {
      const [ofKind, totals] = hands.split(' ');
      return (
        ofKind === kind && range(totals!).includes(Number(value)) && range(against).includes(dealer)
      );
    });
    for (const play of ['split', 'double', 'stand', 'hit'] as const) {
      const isAllowed = whyNot(table, { type: play, seat: 0 }) === null;
      if (isAllowed && said.some((rule) => rule.play === play)) return play;
    }
    if (said.some((rule) => rule.play === 'not stand')) return 'hit';
  }
  return total(cards) < 17 ? 'hit' : 'stand';
}

describe('the check on lessons', () => {
  const good: LessonScript = {
    title: 'A good one',
    steps: [
      {
        part: 'why',
        deal: { hand: '10 6', dealer: '6 10' },
        say: 'What now?',
        ask: 'play',
        right: 'stand',
        wrong: 'No.',
        then: 'Yes.',
        source: 'a-source',
      },
      { part: 'show', say: 'Like this. Or like that.', source: null },
      {
        part: 'try',
        say: 'Up or down?',
        ask: 'pick',
        picks: [
          { name: 'Up', right: true, say: 'Yes.' },
          { name: 'Down', say: 'No.' },
        ],
        source: null,
      },
    ],
  };
  const sources = new Set(['a-source']);
  const [why, show, tries] = good.steps as [StepScript, StepScript, StepScript];
  const problems = (...steps: unknown[]) =>
    problemsIn({ title: 'A good one', steps: steps as StepScript[] }, sources);

  test('has nothing to say about a good one, and names what’s wrong with any other', () => {
    expect(problemsIn(good, sources)).toEqual([]);
    expect(problemsIn({ ...good, title: 'A title that’s too long' }, sources).join()).toContain(
      'one line',
    );
    expect(problems(why, tries)).toEqual(['It has no "show".']);
    expect(problems(show, tries)).toContain('It has no "why".');
    expect(problems(why, show)).toContain('It has no "try".');
    expect(problems(why, tries, show)).toEqual(['Why comes first, then show, then try.']);
    expect(
      problems({ ...show, part: 'why', deal: { hand: '2 3', dealer: '4 5' } }, show, tries),
    ).toEqual(['There has to be something to do in the first step, or it takes too long.']);
    expect(problems(why, show, { ...show, part: 'try' })).toEqual([
      'There’s nothing to try in "try".',
    ]);
    expect(problems({ ...why, deal: undefined }, show, tries)).toEqual([
      'The first step has to deal a hand.',
    ]);
  });

  test('counts the sentences in everything that’s said, and the words in each', () => {
    const three = 'One. Two! Three?';
    const saysThree = [
      [{ ...why, say: three }, show, tries],
      [{ ...why, wrong: three }, show, tries],
      [{ ...why, then: three }, show, tries],
      [why, { ...show, say: three }, tries],
      [
        why,
        show,
        {
          ...tries,
          picks: [
            { name: 'Up', right: true, say: three },
            { name: 'Down', say: 'No.' },
          ],
        },
      ],
      [
        why,
        show,
        {
          part: 'try',
          say: 'Call them.',
          ask: 'each card',
          wrong: { plus: 'No.', zero: 'No.', minus: three },
          then: 'Yes.',
          source: null,
        },
      ],
    ];
    expect(saysThree.map((steps) => problems(...steps).length)).toEqual([1, 1, 1, 1, 1, 1]);
    // All but the last of these are followed by a sentence of the frame's own.
    const picks = [
      { name: 'Up', say: 'One. Two.' },
      { name: 'Down', say: 'One.' },
    ];
    expect(problems(why, show, { ...tries, picks, all: true })).toHaveLength(1);
    const fourteen = Array.from({ length: 14 }, () => 'word').join(' ');
    expect(problems(why, { ...show, say: `${fourteen}.` }, tries)).toEqual([]);
    expect(problems(why, { ...show, say: `${fourteen} more.` }, tries).join()).toContain(
      'has 15 words',
    );
    expect(sentencesIn('Mr. Pruitt says “Hit me.” So you do.')).toHaveLength(2);
    expect(wordsIn('You’ve got 16, and I’ve got a 6.')).toBe(8);
  });

  test('wants a source that’s there for anything with a number in it', () => {
    expect(problems(why, { ...show, source: 'nowhere' }, tries).join()).toContain('no heading');
    expect(problems(why, { ...show, source: ['a-source', 'nowhere'] }, tries)).toHaveLength(1);
    expect(problems(why, { ...show, say: 'It’s 7.' }, tries).join()).toContain('needs a source');
    expect(problems({ ...why, source: null, then: 'All 7.' }, show, tries).join()).toContain(
      'needs a source',
    );
    expect(SOURCES).toContain('why-low-cards-leaving-helps');
  });

  test('holds every rule against every chart, for one deck to six', () => {
    const rule = (hands: string, against: string, play: Rule['play']) =>
      notSo({ hands, against, play });
    expect(rule('hard 13-16', '2-6', 'stand')).toEqual([]);
    expect(rule('pair 5', '2-11', 'not split')).toEqual([]);
    expect(rule('hard 12', '2-6', 'stand')[0]).toBe(
      'hit with hard 12 against 2 (the taught chart)',
    );
    // Charts that disagree with each other: one deck, a dealer who stands, and no double after a split.
    expect(rule('hard 9', '2', 'hit')).toContain('double with hard 9 against 2 (1 decks, H17)');
    expect(rule('hard 11', '11', 'double')).toContain('hit with hard 11 against 11 (4 decks, S17)');
    expect(rule('pair 2', '3', 'split').length).toBeGreaterThan(0);
    expect(
      problems(
        why,
        { ...show, teaches: [{ hands: 'hard 11', against: '2-11', play: 'double' }] },
        tries,
      )[0],
    ).toContain('isn’t so in every chart');
  });

  test('reads what’s said, and wants a rule for whatever is done against some cards', () => {
    expect(
      [
        'Double it against a 3 through 6.',
        'Split it against a 4, 5 or 6.',
        'Against my 7 or higher, or my ace, hit until you’ve got 17.',
        'Hit even soft 18 against a 9 or ten.',
        'An ace with a 2 through 7, against my 5 or 6?',
        'Care to insure that 19 against a blackjack?',
        'Two hands of yours against one sorry 5 of mine.',
        'Stand on 13 or more.',
        'Hit 16 against a seven or a king.',
      ].map(cardsAgainst),
    ).toEqual([[3, 4, 5, 6], [4, 5, 6], [7, 8, 9, 10, 11], [9, 10], [5, 6], [], [], [], [7, 10]]);
    const nine: Rule = { hands: 'hard 9', against: '3-6', play: 'double' };
    const says = (say: string, ...teaches: Rule[]) =>
      problems(why, { ...show, source: 'a-source', say, teaches }, tries);
    expect(says('Double 9 against a 3 through 6.', nine)).toEqual([]);
    expect(says('Double 9 against a 2 through 6.', nine).join()).toContain('nobody checks it');
    // The right cards with the wrong play, and cards that nobody can make out.
    expect(says('Hit 9 against a 3 through 6.', nine).join()).toContain('nobody checks it');
    expect(says('Double 9 against anything.', nine).join()).toContain('against what?');
    expect(says('Insure it against a blackjack.', nine)).toEqual([]);
    // Charts disagree about a 2, so there's no rule for it, and "only" can't be said.
    const higher: Rule = { hands: 'hard 9', against: '7-11', play: 'hit' };
    expect(says('Double 9 only against a 3 through 6.', nine, higher)).toEqual([
      'Step 2: "Double 9 only against a 3 through 6." says "only", but "teaches" has nothing about 2.',
    ]);
    const twelve: Rule[] = [
      { hands: 'hard 12', against: '4-6', play: 'stand' },
      { hands: 'hard 12', against: '2-3', play: 'hit' },
      { hands: 'hard 12', against: '7-11', play: 'hit' },
    ];
    expect(says('Stand on 12 only against a 4, 5 or 6.', ...twelve)).toEqual([]);
  });

  test('wants a hand to go on from, a bet that comes before its hand, and words for every way to be wrong', () => {
    const from = { hand: '10 9', dealer: '9 8' };
    const count = { ...show, say: 'Well?', ask: 'count', wrong: 'No.', then: 'Yes.' };
    const more = { ...count, deal: { ...from, sameDeck: true } };
    expect(problems(why, more, tries)).toEqual([]);
    expect(problems(why, { ...more, shuffles: true }, tries).join()).toContain('to go on from');
    expect(problems(why, { ...count, shuffles: true }, more, tries).join()).toContain(
      'to go on from',
    );
    expect(problems({ ...why, deal: { ...from, sameDeck: true } }, show, tries).join()).toContain(
      'to go on from',
    );
    const bet = { ...show, say: 'Bet.', ask: 'bet', high: 'Less.', then: 'Yes.' };
    expect(problems(why, bet, tries)).toEqual([]);
    expect(problems(why, { ...bet, deal: from }, tries).join()).toContain('before its hand');
    const three = 'One. Two! Three?';
    const saysThree = [
      { ...count, wrong: three },
      { ...count, then: three },
      { ...bet, low: three },
      { ...bet, high: three },
      { ...bet, then: three },
    ];
    expect(saysThree.map((step) => problems(why, step, tries).length)).toEqual([1, 1, 1, 1, 1]);
    const holds = { ...tries, deal: { ...from, sameDeck: true, holds: true, plays: ['stand'] } };
    expect(problems(why, show, holds).join()).toContain('needs a new deck');
    expect(problems(why, { ...show, part: null }, show, tries).join()).toContain('a part of it');
  });

  test('wants one right pick, room for each, and cards to come only for a hand that holds', () => {
    const picks = (...picks: object[]) => problems(why, show, { ...tries, picks });
    const [up, down] = [
      { name: 'Up', right: true, say: 'Yes.' },
      { name: 'Down', say: 'No.' },
    ];
    expect(picks(down, { ...down, name: 'Left' }).join()).toContain('One pick has to be right');
    expect(picks(up, { ...up, name: 'Left' }).join()).toContain('One pick has to be right');
    expect(picks(up).join()).toContain('two or three');
    expect(picks(up, { ...down, name: 'Down below' }).join()).toContain('8 letters');
    expect(picks(up, { ...down, name: 'A long name', card: '5' })).toEqual([]);
    expect(picks(up, { ...down, next: '5' }).join()).toContain('hand that holds');
  });
});
