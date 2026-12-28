# Development

How to set up the project, check it, and add to it. What to build is in [plan.md](plan.md).

## Setup

You need [Node](https://nodejs.org) 26, the version in `.nvmrc`.

```bash
npm ci
npx playwright install chromium --only-shell
npm run dev
```

The second line downloads the browser the browser tests use, and is needed once.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Serves the game while you work on it |
| `npm run check` | Types, lint, formatting, unit tests, build, and the break log, all at once |
| `npm run e2e` | Browser tests, against the real build, in a phone-sized and a desktop-sized window |
| `npm run prove` | Breaks the core code that changed since `main`, and fails if a test caught nothing |
| `npm run prove:all` | The same for all core code. Run it at the end of each phase |
| `npm run format` | Fixes the formatting |
| `npm run simulate` | Lists the simulator's studies. Add a name, such as `npm run simulate last-night`, to run one |

The same three run on every pull request. Each merge to `main` runs `check` again and updates [the test version](https://jjwinskill.github.io/the-long-count/).

`npm run prove` compares with `origin/main`, so run `git fetch` first if it's old. A change to the proof itself makes it prove everything.

## Where code goes

The folder table is in [plan.md](plan.md), and `tools/folders.ts` is the copy that lint enforces. Change both together. Files directly in `src/` start the app and join the folders together, so they can import from any of them.

**In the core** (`engine`, `counting`, `progress`, `heat`), lint also refuses browser code, random numbers, the clock, timers and packages. Have the caller pass in what's needed: a shoe, the time, or somewhere to save. `Math` can only be written as `Math.<name>`, and `globalThis` not at all, so that nothing refused can come in under another name.

**End imports with `.ts`**, as in `import { deal } from './deal.ts'`. The tools run directly in Node, which needs it.

## Tests

- **Next to the code**, as in `hi-lo.ts` and `hi-lo.test.ts`. Browser tests are in `e2e/`.
- **Import the file being tested**, not an index file that passes it on. `npm run prove` uses that import to decide which tests a change affects.
- **Shared helpers for core tests** go in a `testing/` folder, as in `src/engine/testing/`. The proof doesn't break those.
- **No checks inside shared setup** such as `beforeEach`. Lint refuses them, because they make empty tests look useful.
- **Core tests** are proved by `npm run prove`. The reasons are in ADRs (architecture decision records) [0003](adr/0003-a-test-counts-only-after-it-has-failed.md) and [0004](adr/0004-a-crash-is-not-a-catch.md).
- **Every other test** needs an entry in the [break log](break-log.md), or `npm run check` fails and names it.
- **Every core test needs a fixed name.** The proof can't match up tests made with `test.each` or in a loop. Put the cases in a list inside one test.
- **Give loops in tests a limit.** Broken code may never reach the end of a round, and a test that hangs gets no credit.

## Using the engine

One function, `act`, does everything at the table. It plays on until somebody has to decide something, then `table.waitingFor` says what it needs. Reasons are in [ADR (architecture decision record) 0005](adr/0005-the-table-is-plain-data-and-events-are-optional.md).

```ts
const table = openTable(HOT_SPRINGS, dollars(5));
const events: TableEvent[] = [];
act(table, { type: 'shuffle', shoe: shuffle(cardsToShuffle(table), random) }, events);
act(table, { type: 'sit', seat: 2, cash: dollars(200) }, events);
act(table, { type: 'bet', seat: 2, bet: dollars(5) }, events);
act(table, { type: 'deal' }, events);
```

| To | Use |
|---|---|
| Know whether a button should work, and why not | `whyNot(table, action)`, which changes nothing |
| Draw, count or replay | The list of events, described in `events.ts`. An event with a `card` shows a new card, and no other event does |
| Show the table from scratch, as after loading | `look(table)`, which leaves out the face-down card and the shoe |
| Save and load | `JSON.stringify(table)` and `JSON.parse`. Save the count with it, because the table doesn't know what's been seen |
| Shuffle | `cardsToShuffle(table)` whenever `waitingFor` is `'shuffle'`, in the middle of a round too |
| Start a count | The `faceUp` cards of the last `shuffled` event, then every `card` after it |
| Shuffle early | The `call-shuffle` action. The table then waits for a shuffle after the round |
| Write a test with chosen cards | `Game` in `src/engine/testing/game.ts` |

Seat 0 acts first, and it's on the right as the players see the table. Money is in whole cents: `dollars(7.5)` is 750.

## Using the count and the grades

Everything in `src/counting/` is a plain function. None of it remembers anything, except the count, which is plain data you keep and save with the table. Why answers can have more than one right one is in [ADR (architecture decision record) 0006](adr/0006-every-fair-answer-is-right.md).

```ts
const count = newCount();
// For every event, at the moment it's shown on the screen:
follow(count, event);
count.running; // the running count
trueCount(count.running, count.cardsLeft); // the true count

// When somebody has to decide. Grade first, then act, because the table changes.
const now: CountNow = { running: count.running, marks: 'half' };
const grade = gradePlay(table, 'hit', now);
act(table, { type: 'hit', seat }, events);

// A count check, between hands. Before the shuffle if one is due, or it's about the new shoe.
const check = gradeTrueCount(answer, now, cardsLeft(table), 0);
```

| To | Use |
|---|---|
| Keep the count | `newCount` and `follow`. `running`, `cardsLeft` and `seen` always fit the events followed so far, so they fit a screen that plays events back slowly |
| Show the decks left and the true count | `decksLeft(count.cardsLeft)` and `trueCount(count.running, count.cardsLeft)` |
| Advise a bet | `bestBet(table, seat, count.running, betTable)`, with `RUNNING_COUNT_BETS` or `TRUE_COUNT_BETS`. It knows when a shuffle is due, and never says more than the seat has. For a bet table on paper, use `betForCount` |
| Advise a play, when `table.waitingFor` is `'play'` | `bestPlay(table, trueCount)`, or `bestPlay(table, null)` before level 8. It's always one the rules allow |
| Advise on insurance, when `table.waitingFor` is `'insurance'` | `shouldInsure(table, trueCount)`, or `null` before level 8. Never for a player who can't pay for it |
| Tell whether a hand has a count-based play | `countPlayNow(table)`, which is null for every other hand |
| Play the published chart for exactly these rules | `bestPlay(table, trueCount, exactChart(table.rules))` |
| Grade an answer | `gradeRunningCount`, `gradeTrueCount`, `gradeDecksLeft`, `gradeBet`, `gradeInsurance`, `gradePlay`. Each returns `right`, `answer`, `best`, and what else was right |
| Know how many cards are left, for a count check | `cardsLeft(table)` |
| Replay the cards after a wrong count | `replay(count.seen)`, which has the count beside each card |
| See which step of the bet table a bet is on | `stepForBet(betTable, bet, smallestBet)`, from 0. `stepForCount` gives the step it should be on |

**What to pass at each level:**

| | Levels 1 to 5 | Levels 6 and 7 | From level 8, and in Free Play |
|---|---|---|---|
| `marks`, how finely decks left are judged | `'whole'` | `'whole'` | `'half'` |
| `within`, for a true count | Not asked | `1` | `0` |
| The count, for a play or insurance | `null` | `null` | The count |

**Saving in the middle of a hand:** the table is ahead of the screen, so a count that follows the screen is behind the table. Save the events that haven't been shown yet along with both, or save a second count that has followed all of them. A count that missed events can't be put right.

**Without events**, as in the simulator, add `hiLoValue` for each card from `table.shoe` as it leaves. Leave out the burn card, and the face-down card until it's turned over. If the shoe is shuffled in the middle of a round, start again from the cards on the table.

## Using the simulator

It plays the real engine with the real chart, count, bets and grades, millions of hands a second. What it has found is in [simulation-results.md](research/simulation-results.md).

```ts
// Someone at level 6 who never divides, 60 hands, with the game's own grades.
const level = findLevel(6);
const skill: Skill = { ...taughtBy(6), divides: 'never' };
const { watch, grades } = gradeAll(6);
const game = new SimulatedGame(level, skill, level.minimumCash, seed);
for (let hand = 0; hand < level.hands && !game.broke; hand++) game.playRound(watch);
```

| To | Use |
|---|---|
| Set how good a player is, one skill at a time | `Skill` in `player.ts`: which plays, which bets, how many cards it misses, and how it divides. `PERFECT` has them all, and `taughtBy(level)` has what's been taught by then |
| Bet some other way | Any `BetTable`. `FLAT`, `always(8)` and `waitFor(3, 8)` make the common ones |
| Seat other players | `others`, from 0 to 4. The player is always in the middle |
| Look on as a hand is played | The `watch` you hand to `playRound`. It's called just before each bet, play and insurance answer, while `game.running` is the right count and `game.thinks` is the player's |
| Follow events, for heat | Set `game.events` to a list |
| Ask a new question | A file in `studies/` and a line in `studies.ts`, with a seed number no other study has. `Bench` spreads the work over the processor cores |
| Put new results on the page | Add the study's two markers to the page, then run it with `--write` |

- **The same seed always gives the same game**, on any computer and any number of cores. Two players with one seed are dealt the same shoes in the same order.
- **Fix the seeds before the first run**, and never change them because a number looks wrong. If you run a study again with others, report both.
- **After a change that moves the numbers**, such as a new bet table, run the studies it touches with `--write`. Then write the small version down again, which `npm run check` compares:

```bash
node tools/simulator/cli.ts all --small > tools/simulator/small-results.md
```

## Screenshots in a pull request

`screenshot()` in `e2e/screenshot.ts` saves what the player sees to `reports/screenshots/`, for both windows. To show them in a pull request without keeping them in the repository:

1. Commit them on the branch, in `docs/screenshots/`, and push.
2. Note that commit's ID, then remove them in the next commit.
3. Link each as `https://raw.githubusercontent.com/jjwinskill/the-long-count/<commit ID>/docs/screenshots/<file>.png`.

The links keep working after the merge, and the squash leaves no images on `main`.

## Serving it somewhere else

The build expects to be served from `/the-long-count/`. For another address, set `BASE_PATH`, with a slash at both ends:

```bash
BASE_PATH=/skill/the-long-count/ npm run build
```

The finished site is in `dist/`.
