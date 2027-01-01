# Development

How to set up the project, check it, and add to it. What to build is in [plan.md](plan.md).

## Setup

You need [Node](https://nodejs.org) 26, the version in `.nvmrc`.

```bash
npm ci
npx playwright install --only-shell chromium webkit
npm run dev
```

The second line downloads the two browsers that the browser tests use, and is needed once.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Serves the game while you work on it |
| `npm run check` | Types, lint, formatting, unit tests, build, the break log, and the credits for the sound, all at once |
| `npm run e2e` | Browser tests, against the real build, in a phone-sized and a desktop-sized window, in Chromium and in WebKit. `-- --project=phone` runs one of the four: `phone`, `desktop`, `phone-webkit`, `desktop-webkit` |
| `npm run prove` | Breaks the core code that changed since `main`, and fails if a test caught nothing |
| `npm run prove -- --part 2/5` | Does the second fifth of that work, and gives no verdict. `npm run prove -- --join` puts the parts together and gives it |
| `npm run prove:all` | The same for all core code. Run it at the end of each phase |
| `npm run break:ui` | Breaks the page's own code that needs no browser, and lists what no test noticed: see [Breaks around the table](#breaks-around-the-table). It gives no verdict, and takes about an hour and a quarter |
| `npm run format` | Fixes the formatting |
| `npm run simulate` | Lists the simulator's studies. Add a name, such as `npm run simulate last-night`, to run one |
| `node e2e/keep-a-save.ts` | Plays the real page and keeps what it saved, for later versions to load. Once for each version of what's saved. Add `free-play` for a table in Free Play |
| `node e2e/keep-the-release.ts <name>` | Plays the real page and keeps everything it leaves in a browser, for later versions to open. Once for each release on joshua.win |
| `node tools/site/pictures.ts` | Makes the pictures that aren't in the game: the preview of a link, the icons, and the ones in the README |
| `node e2e/how-fast.ts <address> <level>` | Plays a level at its real speed, with pauses like a person's, and says how long it took and how long the first decision of each hand was waited for. A whole level takes about 20 minutes. `--seeds 1,2,3` plays several side by side, `--hands 12` stops early, and `--own-speed` keeps the dealer from speeding up. `--careful` never more than doubles a bet, and `--unwatched` switches the pit boss off |
| `node e2e/how-long.ts <level>` | The same player at the same level, but the time is only added up, so 200 tries take seconds. `--with '{"length":{"hands":60}}'` tries out a change to the level. Confirm what comes out with `how-fast.ts`. How long the player thinks is in `e2e/a-persons-pace.ts`, for both |
| `node e2e/smoothness.ts` | Measures how smoothly the table deals to five players, in a real Chrome window. Needs Google Chrome, and takes about a minute |

The same three run on every pull request. Each merge to `main` runs `check` again and updates [the test version](https://jjwinskill.github.io/the-long-count/).

`npm run prove` compares with `origin/main`, so run `git fetch` first if it's old. A change to the proof itself makes it prove everything.

**In the pipeline the browser tests run in eighteen parts, side by side,** with Playwright's own `--shard`. A last job, `npm run e2e:join`, puts their reports together and compares them with the list of every test there is. It fails if one failed, if no part ran it, or if a part is missing. It has `if: ${{ !cancelled() }}`, and so must any other job that waits for parts: without it GitHub skips the job when a part fails, and counts that as passed. `tools/pipeline.test.ts` checks it. If a part comes near its 20 minutes, add a number to `part` under `e2e-part` in `.github/workflows/pull-request.yml`. Nothing else has to change. They run in Playwright's own image, which has both browsers on it. When Playwright gets a new version, `container` there has to get the same one, and `tools/pipeline.test.ts` says so.

**In the pipeline the proof runs in five parts, side by side,** because one computer needs 23 minutes for it. Every file is broken in exactly one part. No part can tell by itself whether a test caught anything, so they only keep their reports. The last job puts those together, looks further for tests that have caught nothing yet, and gives the same verdict as `npm run prove`. It fails if a part is missing, didn't finish, or was made for other code. If a part comes near its 20 minutes, add a number to `part` in `.github/workflows/pull-request.yml`. Nothing else has to change.

## Two browsers

Every browser test runs in Chromium and in WebKit, the engine behind Safari and behind every browser on an iPhone. These are the differences that have come up, and what a test does about them. The helpers are in `e2e/at-a-table.ts`.

| In Safari | So |
|---|---|
| Tab skips every button on a Mac, unless Option is held down too | Use `tab(page)`, not `press('Tab')` |
| A click or a tap never gives a button the focus | A test about the focus has to use the keyboard |
| The arrow keys don't go around in a row of choices | Try both directions |
| Backspace goes back a page in some browsers | Prevent it wherever it does something of ours |
| A page that somebody leaves is kept as it was, and comes back on Back. Nothing reaches it in between, not even a change in another tab | Look again at `pageshow`, as `settings.ts`, `open.ts` and `use-others.ts` do. Playwright's WebKit never keeps a page, so `release.spec.ts` imitates it |
| Whatever is being fetched when somebody leaves is an error, which nobody sees | `watchForProblems` leaves that one out |
| The same picture is never drawn quite the same twice | Compare with `difference`, not dot for dot |
| Playwright can't hold a finger down there, or turn a wheel on a phone | `isWebKit`, `wheel`, and events that the page would hear |
| What's saved is gone after a week without a visit, but not for a page opened from the Home Screen: [saved-games.md](research/saved-games.md) | The page says so, by `howLongKept` in `src/ui/forgets.ts` |

**What only a real iPhone can show:** the notch, the keyboard over the name, the first tap that starts the sound and the switch on the side, a phone call in the middle of a hand, how it feels to flick the strip of numbers, and how fast it is.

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
- **Browser tests can't count on a quick computer.** The pipeline's draw without a graphics chip, and one can be three times slower than the next. Wait for something to be there, never for a number of seconds: `evaluateAll`, `innerText()` and `isVisible()` read what's there now and don't wait. To try it, `taskpolicy -b npx playwright test --workers 2` uses only a Mac's slow cores.
- **Look before pressing again.** When a press may not have counted, a test has to press more than once. A busy page can be late with its answer, so look first whether anything has changed. Otherwise the second press skips something, or waits for a button that isn't coming back. `nextLine` in `e2e/in-a-scene.ts` does that for a line of a scene.
- **"There's only one" and "there's none" are true before anything has happened.** `toHaveCount(1)` and `toHaveCount(0)` are content the first time they look, so first wait for something that's only there once the thing you want to catch would be too. `resizeTo` in `e2e/at-a-table.ts` does that after a change of window: until the table is drawn again, everything is where it was. The same goes for a list that's still growing: look at it once nothing more can come, such as when it's the player's turn. To see whether a test can miss it, run it several times with the feature broken: `--repeat-each=6`.
- **A slow test gets two minutes,** from `vitest.config.ts`, because several sessions can share one computer. Most take less than a second.
- **Give loops in tests a limit.** Broken code may never reach the end of a round, and a test that hangs gets no credit.

### Breaks around the table

`npm run prove` only judges the core. For the rest, `npm run break:ui` breaks `src/ui/game/`, `src/ui/levels/` and `src/ui/free-play/` in every way Stryker knows, as far as they need no browser, and lists what no test noticed. Do it before a release, in parts if it takes too long:

```bash
UI_PART=1/3 npm run break:ui
```

Read the list, and write a test for each break that a player would notice. Many of the others change nothing: a limit that's never reached, or an order that doesn't matter. The components (`.tsx`) aren't in it, because only a browser test can see those. Break them by hand, with a copy of the project for each and only the browser tests that could notice. For the first release that was 42 breaks.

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
| Know which bet table goes with a set of rules | `betTableFor(rules)`: by the running count with one deck, by the true count with more, and later at 6 to 5 |
| Play by the best numbers for exactly these rules | The last argument of `bestPlay` and `shouldInsure`, with `exactNumbers(table.rules)`. They only differ from the taught ones with one deck, and with two where the dealer stands on soft 17. The grades accept both |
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
// Someone at level 6 who never divides, 60 hands, with the game's own report card.
const level = findLevel(6);
const skill: Skill = { ...taughtBy(6), divides: 'never' };
const { watch, card } = gradeAll(level, seededRandom(-1 - seed)); // the moments of the count checks
const game = new SimulatedGame(level, skill, level.minimumCash, seed);
for (let hand = 0; hand < level.length.hands && !game.broke; hand++) game.playRound(watch);
isPassed(card, level);
```

| To | Use |
|---|---|
| Set how good a player is, one skill at a time | `Skill` in `player.ts`: which plays, which bets, how many cards it misses, and how it divides. `PERFECT` has them all, and `taughtBy(level)` has what's been taught by then |
| Bet some other way | Any `BetTable`. `FLAT`, `always(8)` and `waitFor(3, 8)` make the common ones |
| Seat other players | `others`, from 0 to 4. The player is always in the middle |
| Look on as a hand is played | The `watch` you hand to `playRound`. It's called just before each bet, play and insurance answer, while `game.running` is the right count and `game.thinks` is the player's |
| Follow events | Set `game.events` to a list |
| Bet something else for one round, or sit it out | The second argument of `playRound`. 0 sits out |
| Play visits with a pit boss | `playVisits` in `visit.ts` |
| See what a count-based play is worth at each count | `weighPlays` in `weigh.ts`, which plays the hand out both ways with rules of its own |
| Ask a new question | A file in `studies/` and a line in `studies.ts`, with a seed number no other study has. `Bench` spreads the work over the processor cores. Its small version gets a test, with a time limit of its own, by itself |
| Put new results on the page | Add the study's two markers to the page, then run it with `--write` |

- **The same seed always gives the same game**, on any computer and any number of cores. Two players with one seed are dealt the same shoes in the same order.
- **Fix the seeds before the first run**, and never change them because a number looks wrong. If you run a study again with others, report both.
- **After a change that moves the numbers**, such as a new bet table, run the studies it touches with `--write`. Then write the small version down again, which `npm run check` compares:

```bash
node tools/simulator/cli.ts all --small > tools/simulator/small-results.md
```

## Using heat

Everything in `src/heat/heat.ts` is a plain function over one plain object, `Heat`. It never hears about the count or a card. `Sitting` calls it, and so does the simulator, in the same order:

```ts
const heat = newHeat(); // or what the last table left: leaveTable(heat)
noticeBet(heat, { bet, last }); // as the hand is dealt. 0 is a hand sat out
noticeHand(heat, ahead); // after every hand, with what the player has won here in smallest bets
if (heat.out) {} // thrown out, but only now that the hand is paid
if (shufflesEarly(heat, table)) act(table, { type: 'call-shuffle' }, events);
noticeShuffle(heat); // after a shuffle, but not after an early one
```

| To | Use |
|---|---|
| Know what the pit boss is doing | `stageOf(heat)`. **Never show `suspicion`** |
| Know when it's nearly over | `isNearlyOut(heat)` before a hand, and `isLastHand(heat)` while it's played |
| Know what still helps by then | `wouldHelp(heat, lever)` |
| Pull a lever | `tip(heat)` and `drink(heat)`, between hands. Sitting out is a bet of 0, if `mayRest(heat)`. Walking away is `leaveTable(heat)`, and so is coming back after being thrown out |
| Start at a stage | `heatAt('closer')` |
| Change a number | The constants at the top of the file, then `npm run simulate heat -- --write`. `tools/simulator/visit.test.ts` holds the parts of "what counts as good" that a small run can show |
| Try out another way of playing | `Bets` and `Levers` in `tools/simulator/visit.ts`, and a line in `PLAYERS` in `studies/heat.ts` |

At the table, `Sitting` does all of it:

| To | Use |
|---|---|
| Put a pit boss at a table | `heat`, `boss` and `chatter` in `SittingOptions`. `chatter` is chance for what the stranger says, and nothing else may use it |
| Switch heat off and on | `setHeat`. The heat stays as it was, so switching it off is no way to cool down. On the page it's a setting: see [Using the settings](#using-the-settings) |
| Show it | `view.heat`: the stage, the words beside the picture, what the stranger says, and why each lever can't be used now. Null when nobody watches |
| Pull a lever | `pull('tip')`. It does nothing when the view says it can't |
| Test that something doesn't go by the count | `visitWith` in `testing/same-but-for-the-count.ts`: the same bets and results with a count that climbs past +40, stays level, or falls past −40. Everything that's seen and said has to be the same |
| Go to the next table | When `view.step` is `'over'`, a new `Sitting` with `brings: view.over.cash` and `remembered: sitting.remembered`, however it ended. `nextTable` in `playing.ts` makes its options, with everything the player has set by then. A new setting needs a line there |
| Change what's said | `pit-words.ts`. The test beside it stops numbers, and words that give the player a gender. A browser test checks that everything fits |
| Draw another pit boss | `PitBoss.tsx`: a pose for each stage, and the room they work in |

### Taking heat out

The setting already does it for one player, and both levels work that way: the tests play them with it off. To take it out for everybody, in this order:

1. **The levels:** `watched: false` for every level in `levels.ts`. The table, the report card and the page before each level then say nothing about it. The simulator's test holds `watched` beside the design, so change the page too.
2. **The lessons:** the two lines in `PARTS` with `watched: true`, and the files `gus.ts` and `sit-or-walk.ts` in `src/ui/lessons/scripts/`. They're the last two before level 7, so nobody's place in a saved game moves. Nothing in another lesson or scene needs them.
3. **The row in the settings,** in `PlayerSettings.tsx`. Leave `heat` in the saved settings, or write an upgrade.
4. **Free Play** goes by the same setting: `heat` and `boss` in `visit.ts`, and what `words.ts` there says about him.
5. **The code:** `src/heat/`, `Pit.tsx`, `Pit.css`, `levers.tsx`, `PitBoss.tsx`, `pit-words.ts`, the `'lever'` step and `pit` in the lessons, and the heat in `Sitting`. The heat in a saved game stays where it is, as a field that nobody reads.

The ejection after level 8 is a scene, `shown-out.ts`. It happens to everybody and has nothing to do with the heat at the table, so it stays.

## Using the table on the screen

`TableScreen` in `src/table/table-screen.ts` draws the table and plays events back at the dealer's pace. `<Table>` in `src/ui/Table.tsx` puts one on the page, and writes out what's on it for screen readers and tests. What it's drawn with, with the graphics chip or without, is picked in `src/table/renderers/open.ts`. Reasons are in [ADR (architecture decision record) 0007](adr/0007-the-screen-follows-the-events-and-remembers-nothing-else.md).

```tsx
<Table rules={RENO} pace="slow" onOpen={(screen) => {
  screen.showNow(look(table)); // a table already in progress, with nothing moving
  screen.listen({
    started: (event) => {}, // it starts to move: a card leaves the shoe
    shown: (event) => follow(count, event), // it's on the screen: count it now
    caughtUp: () => {}, // everything that happened has been shown: the player's turn
  });
  screen.play(events); // whatever `act` just added
}}>
  {/* Controls go here, on top of the table. */}
</Table>
```

| To | Use |
|---|---|
| Know when a card can be counted | `shown`. Every event is shown exactly once, in order, whatever happens to the pace. `screen.shown` is only safe to read inside it, because it changes as soon as a card starts to move |
| Know when to let the player act | `caughtUp`, or `screen.isCaughtUp` |
| Play a sound | `started` for a card sliding or chips being picked up, `shown` for them landing |
| Change the pace | The `pace` of `<Table>`: `tap`, `slow`, `medium`, `brisk` or `full`. It takes over at once |
| Deal the next card at the `tap` pace | `screen.tap()`. `screen.isWaitingForTap` says whether it's waiting, and the `waiting` listener hears when it starts to |
| Skip ahead | `screen.skip()` shows everything that has happened, at once |
| Fade instead of moving | The `reduceMotion` of `<Table>`: true, false, or null to follow the computer's own setting |
| Write on each card what it counts | The `cardValues` of `<Table>`. The words for screen readers then say it too |
| Hold everything still | The `paused` of `<Table>`, for when the player can't see it |
| Hear a tap on the table | The `onTap` of `<Table>`. Taps on whatever is on top of it never get there |
| Say something beside the table for a moment | `layout.keptFree.answer`. It lies over the pit boss's place, and on a phone over the levers too, so nothing else may be there at the same time |
| Place a control | `screen.onPlaced`, which gives the layout, and how it's scaled. `layout.keptFree` lists the areas where no card, chip or number ever goes |
| Move something on the table | `src/table/layout.ts`, then `layout.test.ts`, which tries a thousand mixes of hands |

**A kitchen or a motel room instead of a casino:** a table that's played for matchsticks has an oilcloth, matches and a cigar box, drawn in `draw/kitchen.ts` and `draw/match.ts`. Lorraine's is a laminate top with a glass and her room key on it, drawn in `draw/motel.ts`. Everything has the same place as on felt. `table-look.ts` decides.

Both can have real chips on them: `home="kitchen"` or `home="motel"` of `<Table>`.

**How thick the pile in the discard tray is** comes from `src/table/tray.ts`, and where that number comes from is in [counting-math.md](research/counting-math.md#how-thick-a-deck-looks). Lessons and levels ask about it, so it has to stay true to how many cards are in it.

**Two layouts:** `PHONE` and `DESKTOP` in `layout.ts` have their own positions and sizes. A window less than 520 pixels high or wide gets the phone's.

### Opening the page on chosen cards

Add these to the page's address, beginning with `?hands=`. Nothing in it is random, so a picture of it is always the same.

| Part | What it does | Example |
|---|---|---|
| `hands` | Two cards for each seat, from seat 0. Leave one empty for an empty seat. The suit can be left out | `hands=As Jh,,8d 8s` |
| `dealer` | The dealer's card that shows, then the face-down one | `dealer=6c 10h` |
| `next` | Every card after that | `next=3h 9 K` |
| `plays` | What the players do, in order: `hit`, `stand`, `double`, `split`, `insure`, `decline` | `plays=stand,split` |
| `bets` | In dollars, for each seat. $25 if left out | `bets=25,,200` |
| `town` | `hot-springs`, `reno` or `las-vegas`. Reno if left out | `town=las-vegas` |
| `decks` | Another number of decks: 1, 2, 4 or 6 | `decks=6` |
| `discards` | How many cards are in the tray at the start | `discards=104` |
| `pace` | As above | `pace=tap` |
| `motion` | `reduced` or `full`, instead of the computer's own setting | `motion=reduced` |
| `still` | Skip to the end, with nothing moving | `still` |
| `clear` | Clear the table away at the end of the round, which is otherwise left out | `clear` |
| `areas` | Outline where the controls go | `areas` |

For example, the hardest case for the layout: `?town=las-vegas&hands=4s Ah,Qh 7c,8d 8s,Ks 9d,5h 8c&dealer=6c 10h&next=3h 8h 8c 3d 2c 5c 9h 4d 2h Ac 5d 3c 10c 7d&plays=hit,stand,stand,split,split,split,hit,hit,stand,stand,hit,hit,hit,stand,double,stand,stand&still`

## Using the controls and the count checks

`Sitting` in `src/ui/game/sitting.ts` is one player at one table. It moves the table on, waits for the screen, and says what the player can do. `<Game>` in `src/ui/game/Game.tsx` puts the table, the controls and the count checks around it.

```tsx
const sitting = new Sitting(options, screen); // in the onOpen of <Table>
sitting.subscribe(() => draw(sitting.view)); // everything the player may know right now
sitting.addChip(dollars(25));
sitting.deal();
```

| To | Use |
|---|---|
| Set up a table | `SittingOptions`: the rules, the smallest bet, cash, other players, what answers are judged by, aids, count checks, and the two sources of chance |
| Know what the player can do now | `view.step`: `watch`, `bet`, `insurance`, `play`, `check`, `broke` or `over`. `view.plays` says why a play isn't allowed |
| Show anything beside the table | Only what's in `view`. It's made from what has landed, so it can't give anything away. If you add to it, `sitting.test.ts` tries it with shoes that only differ in cards nobody has seen |
| Make a report card | `onNote`. It hears every bet, play, insurance answer and count check with its grade, and every aid that was asked for, in the order they happened |
| Change the aids or the checks at the table | `setAids` and `setChecks` |
| Test a table without a page | `StandIn` in `stand-in.ts`, which has the same timing and draws nothing |
| Drop the presses that were meant for what was there before | `useLeftoverPresses(isThere)`. A run of presses in the same place, or with the keys that turned a page, does nothing. Anything else works at once. A finger that was down already is one of them however long it stays. Give it `true` as well for something that comes by surprise: then no press can be meant before it's drawn, nor for the first 0.3 seconds after that, and from there on the run lasts only as long as it keeps its rhythm. It goes by `event.timeStamp`, which is when the finger went down. `performance.now()` in a listener is when the page hears of it, and on a slow phone that can be half a second later |
| Add a button | `Key`, which explains itself and keeps the focus while it's off. What it says beside the table changes along with the button, so a reason is never there any longer than it's so. Use an empty `whyNot` while cards are moving. It goes inside a `Spot` on one of the areas in `layout.keptFree`. Put it in both `PhoneControls.tsx` and `DesktopControls.tsx`, and its letter in `HOTKEYS`. Make it `careful` if it can't be taken back: then quick taps that were meant for whatever was there before don't count |

**The rules behind it** are in `src/progress/`, without a browser:

| To | Use |
|---|---|
| Know when a level asks for the count, and what for | `checks` of the level in `levels.ts`, and `judging` for how strictly it's judged |
| Decide what to ask after a hand | `questionAfterHand(checks, rules, now, random)`, once after every hand. Null means play on |
| Judge an answer | `answerCheck(checks, question, answer, now)`. It says what was right, and which cards to go through again |
| Ask somebody who's about to leave | `questionBeforeLeaving`, for a level |
| Remember between checks | `Checks`, plain data to save with the table. Give it every event with `followChecks` |
| Know which aids are showing | `Help` in `aids.ts`: `isShown`, `canAskFor`, `askFor`, and `putAway` after each move. Save it too |
| Advise a play or insurance | `adviseOnPlay` and `adviseOnInsurance`, with `PlaysBy` for what has been taught |

### Opening the page at a table of your choice

`?table` is a table to try things at. The rest of the address can set it up, as in `?table&town=hot-springs`:

| Part | What it does | Example |
|---|---|---|
| `town`, `decks`, `pace`, `motion` | As above. The pace is `medium` if left out | `town=hot-springs` |
| `others` | How many other players, 0 to 4. Two if left out | `others=0` |
| `cash`, `smallest` | What the player has, and the smallest bet, in dollars | `cash=100` |
| `aids` | Card values, running count, true count, bet advice and play advice: `a` for always, `o` for on request, `g` for gone | `aids=a,a,o,o,g` |
| `checks` | `never`, `every-hand`, `every-other-hand` or `now-and-then` | `checks=every-hand` |
| `level` | The count checks, bet table and judging of that level instead. Nothing else about the level | `level=6` |
| `shoe` | The first cards after the burned one, without suits. The rest follow in an order that never changes | `shoe=10 6 5 A` |
| `seed` | Another order for the shoes, and other moments for the count checks | `seed=3` |
| `heat` | `off`, or where the pit boss starts: `glancing`, `closer`, `at-the-table` or `on-the-phone`. On if left out, except below level 7 | `heat=closer` |

With a `shoe` or a `seed` the same moves always give the same game. Cards are dealt from the first seat, on the right: with nobody else there, the player's first card, the dealer's, the player's second, and the one that's face down.

## Using the levels, the report card and saving

Every level is one entry in `LEVELS`, in `src/progress/levels.ts`: where, with whom, how fast, which aids, what it takes and how long it lasts. The table, the report card, the montage and the simulator all go by it, and `tools/simulator/levels.test.ts` holds it beside [game-design.md](game-design.md).

A game is one plain object, `Story`, and only the functions in `src/progress/story.ts` change it:

```ts
const story = newStory({ name, seed }); // or a level to begin at
goOn(story); // from the lesson to the table, from the report card to the montage, and so on
note(story, what); // whatever the player does at the table
getUp(story, { cash, heat, handsToGo, midShoe }); // another table, or the report card if that's enough
```

On the page, `Playthrough` in `src/ui/levels/playthrough.ts` joins that to a `Sitting` and saves both after every change. What it shares with Free Play is in `KeptGame`: saving, and noticing that another tab has the game now. Why it's built this way is in [ADR (architecture decision record) 0009](adr/0009-a-saved-game-holds-what-comes-next.md).

| To | Use |
|---|---|
| **Put a scene, a lesson or a rule card before a level** | A line in `PARTS`, in `src/ui/levels/parts.ts`: `{ before: [{ scene: 'opening' }, { lesson: 'doubling' }, { screen: RuleCard }] }`. They come in that order, then the plain page. `partsFor` says what somebody sees now. A lesson with `watched: true` is only there while the pit boss is switched on. Those come last, because a saved game keeps its place as a number. `after` comes once the level is passed, before the montage. A screen gets a bookmark to keep. **Before another try there are only the lessons,** each with a button to skip it |
| **Answer a wrong play right away** | `answersAtOnce` of the level, in `levels.ts`. What's said is made in `at-once.ts` from the grade alone, so it can't know anything that isn't on the table. `at-once.test.ts` plays every hand of up to four cards and works out each reason again: a new sentence needs a line in its `REASONS`, or it says that nobody has checked it |
| **Change how the dealer speeds up** | `src/progress/streak.ts`. `story.streak` has the right counts in a row and how many speeds that has brought, and `paceAfter` says how fast it goes. It begins again with every try. After a change, measure it with `node e2e/how-fast.ts` |
| Let the player skip a whole level | `onSkipLevel`, which every screen gets. It's `skipLevel` in `story.ts` |
| Try a scene there first | `?story=3&before=opening` |
| Change what a level asks for | Its line in `levels.ts`, then `npm run simulate missing-skills` |
| **Make sure that something comes up in a level** | `picksShoes: true`. When a skill line hasn't come up once the first hands with help are over (`helpedHands`), one of the shoes after that is shuffled until it does, in `src/progress/next-shoe.ts`. Nobody may be able to tell which one, or they could stand on everything in that one. After a change there, try that. It costs them a little: see [simulation-results.md](research/simulation-results.md) |
| Read a report card | `gradesOf`, `failedOn`, `isPassed`, and `skills` for the skill lines, all in `report-card.ts` |
| Know which aids there are right now | `aidsAt(level, broughtBack, hands)` |
| Work out the chance of going broke | `chanceOfGoingBroke` in `going-broke.ts`. For a new town, `npm run simulate count-facts` measures what it needs |
| Let somebody begin further on | `storyFromReno` in `story.ts` is a new game that begins at level 6. The test before it is `RenoTest` in `src/ui/lessons/reno-test.ts`, its screens are in `BeginInReno.tsx`, and `Beginning` in `LevelsPage.tsx` decides who gets to see it: `isThere` says whether a new game would take another one's place |
| Say how many decks are left | `showsDecksLeft` in `SittingOptions`. The levels go by `showsDecksLeft` in `levels.ts`: only between the lesson on dividing and the one on judging |
| Say something around a level | `words.ts` in `src/ui/levels/`, which a test checks for words that give the player a gender |
| **Say how far the finished story goes** | `FINISHED_LEVEL` in `src/progress/levels.ts`, and nothing else. Whoever has passed that level comes to a page that says what's next (`ComingNext.tsx`), and carries on from there by themselves once the number is higher. What it says for each level is in `COMING` in `words.ts`. A level that's tried out by its address (`?story=6`) goes on past it |
| **Give a town its rule card** | `{ screen: RuleCard }` in the town's first level. The pages come from `rulePages` in `rules.ts`: a line in `WHATS_NEW`, then every rule that isn't the last town's, then one page for those that are. They're made from the engine's own and played out by `rules.test.ts`. The hands to try are in `RULE_HANDS`, written like a lesson with `part: null` |
| Say what the time after a level brought in | `meantimeAfter` in `words.ts` |
| Change the scene for going broke, or give another place one | `BROKE` in `broke.ts`: one for the first time in a try, and two short ones that take turns. Such a scene has `lends: true`, and its lines can say `{stake}` and `{owed}`. The line about the count needs a `shuffled` beside its `say`: that's what's said when the dealer has just shuffled. Where the player is in it is kept in `story.at`, which nothing else uses at the table |
| Have a dealer talk | `TALK` in `src/ui/game/dealer-words.ts`, by level, and `TALK_IN_FREE_PLAY`. `setTalk` quiets one at once. `dealer-words.test.ts` keeps it off the game: no cards, bets, counts, or whether anything was right. What's said right after a shuffle comes soon after a count check, so read it as an answer to one |
| Make another page between two tables | `Screen` in `Screen.tsx`, with the way on in `next` |
| Test a whole level without a page | `Player` in `testing/robot.ts` plays levels card by card, with any skill missing, and can leave the table or close the page at any moment. `playTo('report card')` gets you there |
| Open the page at some moment | The same robot, and `openAt` in `e2e/levels.spec.ts` |

**When what's saved changes shape**, such as a new field in `Story` or `SavedSitting`:

1. Add an upgrade to the end of `UPGRADES`, in `src/progress/save.ts`. It gets a game as the last version saved it, and gives it back as this one does.
2. Run `node e2e/keep-a-save.ts`, and commit the new files in `src/ui/levels/testing/saves/`. Never change the old ones.
3. `saves.test.ts` then loads every version there has been, and plays on.
4. **A part that's put before another one moves everybody's place.** `story.at.part` is a number, so somebody in the middle of a lesson would be back in something else. Move it along in the upgrade, as version 3 does for level 4.
5. **A table in Free Play is saved the same way, in a place and with a version of its own.** So a new field in `SavedSitting` needs an upgrade in `FREE_PLAY_UPGRADES` too, in `src/progress/free-play.ts`, and `node e2e/keep-a-save.ts free-play`. One in `Story` doesn't, and one in `FreePlay` needs only that.

Every merge goes out to the test version, and somebody may be in the middle of a game there. So only when a version hasn't been merged yet is it enough to run the script again with `--again`.

### Opening the page at a level

| Part | What it does | Example |
|---|---|---|
| `story` | Begins at that level, with a saved game of its own. Without it, or without a number, it's the game itself, from the title on | `story=6` |
| `straight` | Leaves out the scenes and lessons before each level | `story=2&straight` |
| `pace`, `motion` | As above, instead of the level's own | `pace=full` |
| `seed` | Settles every shoe and every question | `seed=3` |
| `shoe` | The first cards after the burned one, at the first table | `shoe=10 6 5 A` |
| `before` | A scene before the first table | `before=opening` |
| `finished` | The player's own game, with the story finished up to that level | `finished=6` |

Coming back to the same address carries on. "Begin again at level 6", behind the settings button, doesn't. The saved games are `the-long-count.game` and `the-long-count.trial` in the browser's storage. The volumes, the settings and Free Play are apart from both.

## Using Free Play

A table of the player's own is a `TableChoice`, and everything about it follows from that in `src/progress/free-play.ts`, without a browser: `rulesOf`, `placeOf`, `checksFor` and `judgedBy`. `FreePlay` is what's kept: that choice, the table with its chance, and the numbers for this visit and altogether. `Visit` in `src/ui/free-play/visit.ts` joins it to a `Sitting`, as `Playthrough` does for the Story.

| To | Use |
|---|---|
| Add something to pick | A field in `TableChoice` and `USUAL_TABLE`, a row in `Setup.tsx`, and what it does in the functions above. Then add it to `every-table.test.ts` |
| Pick another table | `pickTable(choice, seed, last)`. What's still bet at the last one stays there, and the sum of all the numbers comes along |
| Count something else | `Numbers` and `noteInFreePlay`. `helpWith` says which aids make an answer easier, and `seen` which of them were on the table since the last hand |
| Say something there | `words.ts`, which a test holds to two short sentences |
| Prove that every table is right | `every-table.test.ts`. Somebody plays at all 640 mixes of decks, seats, rules and heat, gets a lot wrong and closes the page, while `Referee` works out every cent, count and judgment again from the cards that were shown. It uses nothing of the game's own. `HANDS=200` in front of the command plays that many hands at each |

- **Money in the numbers is only written down between two hands,** when everything has been shown. The table knows sooner how a hand ends, and that would give it away.
- **`?free-play`** opens the screen where a table is picked. `seed`, `shoe`, `pace` and `motion` work there too. It's the same Free Play as from the title, and not one to try things at.

## Using a deck against the clock

The rules are in `src/progress/deck-clock.ts`, without a browser and without a clock: `turnOver(run, now)` gets the time handed in. `DeckGame` in `src/ui/deck/deck-game.ts` runs one deck after another, and `<DeckPage>` shows it. It's a part before level 4 (`ADeckOfYourOwn.tsx`) and a button on the title.

| To | Use |
|---|---|
| Change where it stops, or how much the count can change up to there | The constants at the top of `deck-clock.ts`. `guessers.test.ts` plays guessers of every kind, and none of them may get through more than 1 time in 20 |
| Add a guesser | `luck(guess, decks)` in `src/ui/deck/guessers.test.ts`. The guesser gets the cards since the last question and the count they were told there |
| Know the best time | `useBestTime(bestTime)` in a component, in tenths of a second. `bestTime.offer(result)` compares and keeps it. It's in the browser's storage as `the-long-count.best-time`, and only a better one ever replaces it. Whoever tries out a level by its address has another one, `trialTime` |
| Settle the order of the cards | `seed` in the address. Each deck after the first is still another one, and the times are none of the player's own. A browser test that's about those uses `settleChance` in `e2e/at-the-clock.ts` |
| Count one down in a browser test | `countDown(page)` in the same file, with mistakes if you want them |
| Test how fast somebody taps, or when | `bringTheClock(page)` in the same file, before the page is opened. The test then holds the page's clock and moves it on, 100 milliseconds for each press. A busy computer loses half a second now and then, and a press that comes that late is one that's meant |

## Using the settings

`settings` in `src/ui/settings.ts` is the one place for everything that goes for the whole game: `reduceMotion`, `heat`, `talk`, `speedsUp` for the dealer in the Story, and `pace` for Free Play. The sound has its own, with the same idea. Why it's apart from every game is in [ADR (architecture decision record) 0010](adr/0010-settings-belong-to-the-player.md).

| To | Use |
|---|---|
| Read one in a component | `useSettings()`. It changes with whatever is set anywhere, in another tab too |
| Set one | `settings.set({ heat: false })` |
| Add one | A field in `Settings`, its usual value and what it may be, in `src/progress/settings.ts`. Then a row in `PlayerSettings.tsx`, and it's everywhere that settings can be opened |
| Show them somewhere new | `<SettingsDialog title="…"><PlayerSettings /></SettingsDialog>`. Mute and the volumes come by themselves. A part with a `data-part` is named at the edge of the window for as long as it's below it |
| Have a table follow them | `follow` of `Playthrough` or `Visit`. It never saves a game of the Story |

## Using the sound

Everything that can be heard is one of the recordings in `public/sounds/`. `RECORDINGS` in `src/audio/recordings.ts` lists them, one to a line, with what each is for. Open the page at `?sounds` to hear every one by itself, with its credit, and a button that plays only the join of a room. If you don't like one, its name there is all it takes to have it taken out.

### Taking a sound out, or swapping it

| To | Do this |
|---|---|
| Take one out | Delete its line in `RECORDINGS`. The others for the same moment take over, and with none left it's silent. Nothing else has to change. The file and its credit can go too, together |
| Swap one | Put the new file in `public/sounds/`, change the name on its line, and write its credit |
| Give a moment one more to choose from | Add a line with the same `plays` |
| Make one louder or softer | The `volume` beside its name, in `SOUNDS`, `ROOMS` or `TUNES` in the same file |
| Give a new place its sound | A line in `PLACES` there, with the name that scenes use for the picture. `npm run check` names any place without one |

### Finding a recording and making it fit

1. **Read its license yourself**, on its own page. It has to be CC0 or CC BY. For music, both the recording and the tune have to be free. Nothing synthesized, no famous performer, no voice that can be understood.
2. **Download it to an empty folder outside the repository**, and never run anything that comes with it.
3. **Cut it and convert it.** This keeps 0.3 seconds from 1.2 seconds in, fades the end, and strips everything that isn't sound:

   ```bash
   ffmpeg -ss 1.2 -t 0.3 -i in.wav -af "afade=t=out:st=0.27:d=0.03,volume=6dB" -ac 1 -b:a 96k -map_metadata -1 -write_xing 0 -id3v2_version 0 public/sounds/chip-lands-6.mp3
   ```

4. **Bring it to the level of the others**, by changing `volume` in that command: the loudest hundredth of a second at −15 dB for a small sound, −23 LUFS (loudness units below full scale) for a room, and −20 for music. `ffmpeg -i in.mp3 -af ebur128 -f null -` measures the last two. Rooms and music are saved at 56k.
5. **For a room**, the end has to run into the beginning, and the file needs a quarter of a second more of that at both ends. `loop` on its line is how many seconds go around.
6. **Write its credit** in [audio-credits.md](audio-credits.md). `npm run check` fails without one, or if the license isn't one of those.

### Playing it

`sound` in `src/ui/sound.ts` is the one player that the whole game shares. `src/audio/` knows nothing about cards or scenes, and `src/ui/table-sounds.ts` says which event makes which sound.

| To | Use |
|---|---|
| Give a new event a sound | `setOff` in `table-sounds.ts` for when it starts to move, `landing` for when it lands |
| Play something halfway through a movement, as the riffles do | `moved` in the listener that `playTable` gives to the table. It's told how far the picture is at every step. Never use a timer: it goes wrong after a pause, or when the player changes the dealing speed |
| Say where we are | `usePlace('reno')`. Its room and music cross over from the last place, and carry on where they're the same. A table gets its place from `place` in `playing.ts` |
| Quiet everything for a while | `useHold('why', on)`. A paused `<Table>` already does |
| Let the player set it | `<SoundSettings />`, which needs nothing around it, and `<MuteKey>` at the table |
| Play something else | `sound.play('chip lands')`, which says nothing if it can't be heard right now |

- **A sound may never tell the player anything about the game.** It's the same for every card, and for a win and a loss. `table-sounds.test.ts` checks both. The one thing that's heard is a streak: a chip from the second right count in a row on, and a handful for every third (`Game.tsx`). A single right answer is as quiet as a wrong one.
- **It's never the only sign of something.** Many people play with the sound off.
- **Nothing is ever played late, or in a heap.** What can't be heard at its moment is left out, and ten of the same at one moment are one.
- **Browser tests hear it** by watching the browser's own audio, in `e2e/sound.spec.ts`. They check what was asked to play, and when. Nobody has to listen.

## Writing a scene

A scene is a file in `src/story/scenes/`. Its name is the scene's name, and there's no list to add it to. It's plain data, in the shape of `SceneScript` in `src/story/script.ts`, so the editor offers every person, pose and place.

```ts
import type { SceneScript } from '../script.ts';

export default {
  title: 'A word from the house',
  panels: [
    {
      place: 'reno',
      shot: 'medium',
      people: [
        { who: 'gus', pose: 'stand', at: 34 },
        { who: 'lorraine', pose: 'sit', at: 68, enters: 'right' },
      ],
      steps: [
        { say: 'It’s four in the morning. It has been for hours.' },
        { who: 'gus', say: 'She with you, {name}?', about: 'lorraine' },
        {
          replies: [
            { say: 'Never seen her before.', about: 'lorraine', then: [{ who: 'lorraine', say: 'Charming.' }] },
            { say: 'She counts for two.', about: 'lorraine', then: [{ who: 'gus', say: 'I’ll pretend I’m deaf.' }] },
          ],
        },
        { who: 'gus', say: 'Finish your drinks.', doing: { gus: 'phone' } },
      ],
    },
  ],
} satisfies SceneScript;
```

Then look at it in both window sizes, at `?scene=` and the file's name, and run `npm run check`.

| To | Write |
|---|---|
| Start a new picture | Another panel. A new `shot` of the same place is a new panel too |
| Put somebody in it | `who`, `pose`, and `at` from 0 (left) to 100 (right). They face the middle unless `facing` says otherwise. 30 to 70 is safe in every shot, and people need about 25 between them |
| Come closer | `shot: 'medium'` or `'close'`, and `on` for whom it looks at |
| Move the picture | `move`: `closer` if left out, or `left`, `right`, `still`. `enters` walks somebody in |
| Have somebody do something for one line | `doing` on that line. They go back to their pose after it, so a reply can't change the picture for good |
| Have the narrator say it | `say` alone. `voice: 'The radio'` is for anybody who isn't in the cast |
| Use the player's name | `{name}`, anywhere in a line or a reply |
| Have Earl lend money | `lends: true` on the scene. Its lines can then say `{stake}`, and `{owed}` for what he's owed with it. `shuffled` on a line is what's said instead when the count has just started again |
| Let the player answer | `replies`, two or three of them, each with one to four lines in `then` |
| Leave out the crowd | `empty: true` |
| Show nothing at all | `place: 'dark'` |
| Say what a picture shows, for people who can't see it | Nothing. It's written from the place and the poses. `shows` replaces it when that isn't enough |

- **Lines are short:** 120 letters at most, counting the name as 20, and 48 for a reply. One idea to a line. If it needs a comma and a dash, it's two lines.
- **A reply can't lead anywhere.** There's nowhere to write it. What follows is the same whatever is picked, so write the next line to make sense after every answer.
- **The player has no gender**, and a line that gives them one fails `npm run check`. Every "she", "man", "sir" and so on counts, unless the line says who it's about: `about: 'lorraine'`, `'someone'` for anybody else, or `'nobody'` for "Man, that's cold." Words said to somebody's face need `to` instead: "Yes, sir," with `to: 'calloway'`. "Mr. Pruitt" and "Miss Voss" are fine as they are. The words are in `src/story/player-words.ts`: add to them when one gets through.
- **Never show the player**, or draw anything that could be them: no hand, no shadow, nobody with their back to us. In the kitchen, their chair is empty.
- **Anybody who sits needs a table**, and gets one: the picture puts a blackjack table in front of them wherever there isn't one.
- **The browser tests** open every picture of every scene, and fail if the words or a button cover a face.

### Playing a scene

```tsx
<ScenePlayer
  scene={SCENES.get('opening')!}
  name={name} // as tidyName leaves it
  from={kept} // a bookmark, or nothing for the beginning
  onMove={(bookmark) => {}} // every new line: keep this
  onDone={() => {}} // played or skipped, and it doesn't say which
  reduceMotion={null} // true, false, or null for the computer's own setting
/>
```

- **A bookmark is plain data.** Save it with `JSON.stringify`, and hand back whatever you find: a damaged one starts from as near as it can.
- **The name** comes from `<NameScreen onName={…} />`, already tidied. To show it anywhere else, use `<PlayerName>`, which keeps it from turning the words around it backward. Leave room for 20 of the widest letters.
- **`<Title>`** takes `carryOn` when there's a game to go back to, and more buttons as its children.
- **The story never imports the table**, and the other way around. `src/main.tsx` joins them, and fetches each only when it's needed.

### Looking at the story

| Address | What it shows |
|---|---|
| `?scene` | A list of everything below |
| `?scene=title`, `?scene=name` | The title screen, and the name. With `&name=Sam`, the title offers to carry on |
| `?scene=opening` | A scene. The address follows along, so it opens again at the same line |
| `&at=2.3` | From the second picture's third step. `&at=2.4.1.1` is the first line after its first reply |
| `&name=Sam` | The player's name. Casey if left out |
| `&motion=reduced`, `&motion=full` | Instead of the computer's own setting |
| `?scene=outlines`, `?scene=people`, `?scene=places` | The art kit |
| `?scene=place-reno` | One place, filling the window, with everything moving |

### Drawing somebody new

People are in `src/story/art/people/`, crowds in `crowd.ts` and places in `places/`. Everything is a list of points, joined by smooth lines: `shape('0,0 40,-20 80,0*')`, where a star makes a sharp corner. `limb` makes an arm or a leg from its joints, and `sliver` makes a fold or a highlight.

- **A person six feet tall is 1,000 high**, with the floor at 0 and up negative. A table is 410. Everybody faces right.
- **Leave shapes black.** The rim of light is added by itself, on the side the place's light comes from. Add `sliver`s where cloth folds, and `paper` only for shirts, cards and cuffs.
- **A new person, pose or place** goes in the `index.ts` beside it, with a few words for people who can't see it. The types, the checks and the lists pick it up from there.
- **Check the outline.** Show it all black, with nothing but its description, to somebody who hasn't seen it. That test has already caught a hat that looked like a beak, and noses that made two people into ugly caricatures.

## Writing a lesson

A lesson is a file in `src/ui/lessons/scripts/`. Its name is the lesson's name, and there's no list to add it to. It's plain data, in the shape of `LessonScript` in `src/ui/lessons/script.ts`. It's taught at a real table, by the engine, with the cards you choose.

```ts
import type { LessonScript } from '../script.ts';

export default {
  title: 'Standing pat',
  steps: [
    {
      part: 'why',
      deal: { hand: '10 6', dealer: '6 10', next: 'K' },
      say: 'You’ve got 16, and I’ve got a 6. What do you do?',
      ask: 'play',
      right: 'stand',
      wrong: 'Careful. Anything over a 5 sinks you.',
      then: 'You did nothing, and I busted.',
      source: 'the-rules-the-lessons-teach',
      teaches: [{ hands: 'hard 16', against: '6', play: 'stand' }],
    },
    { part: 'show', say: 'A 2 through 6 is trouble for me.', source: 'how-often-the-dealer-busts' },
    {
      part: 'try',
      say: 'So which one do you want me to show?',
      ask: 'pick',
      picks: [
        { name: 'A five', card: '5', right: true, say: 'That’s the one.' },
        { name: 'A nine', card: '9', say: 'I’d like that better than you would.' },
      ],
      source: 'how-often-the-dealer-busts',
    },
  ],
} satisfies LessonScript;
```

Then:

1. Look at it in both window sizes, at `?lesson=` and the file's name.
2. Put it before its level, in `PARTS` in `src/ui/levels/parts.ts`.
3. Run `npx vitest run src/ui/lessons`. It says what's wrong with the lesson, and how long it takes.

| To | Write |
|---|---|
| Deal a hand | `deal`, with the ranks in the order they're dealt. Without it, whatever is on the table stays there |
| Only say something | `say`, and nothing to `ask` |
| Have a hand played | `ask: 'play'`, with the one play that's `right`, or `'no insurance'`. The rest of the hand goes by the chart, with the cards in `next` |
| Offer two or three answers | `ask: 'pick'`. `card` draws a card on the button. `all: true` has them all tried, and then none is wrong |
| Let the player choose the dealer's next card | `holds: true` in `deal`, `plays: ['stand']`, and `next` in each pick |
| Have every card called as it lands | `ask: 'each card'`. The one that's face down is asked about once it's turned over |
| Write on every card what it counts | `cardValues: true` |
| Ask for the running count | `ask: 'count'`, on the strip or typed as at the table. What's right is never written down: it's what the cards come to that have landed since the shuffle. After a wrong answer every card says what it counts |
| Ask for a bet | `ask: 'bet'`, with chips on a clear table. What's right is what the level's bet table says at the count so far, or at `count` if the step has one, divided by `decks` if the table goes by the true count. `low` and `high` are for a bet that's too small or too big |
| Show the bet table | `betTable: true` |
| Seat somebody beside the player | `other: 'J 9'` in `deal`. They go before the player, and play by the chart with the cards in `next` |
| Go on with the same deck | `sameDeck: true` in `deal`. The last hand is cleared away, and the count goes on |
| Shuffle | `shuffles: true`. The count is 0 then |
| Teach it in Earl's kitchen, whatever the level | `kitchen: 'matchsticks'`, or `kitchen: 'dollars'` for the level's own bets |
| Teach it in Lorraine's motel room | `motel: true`, with the level's own bets |
| Show decks to divide by | `decks`, on any step: ½, 1, 1½, 2, 3 or 4. The running count is beside them: `count`, or what the cards on the table come to. `shares: true` writes on each deck what it gets, where that comes out even |
| Ask for the true count | `ask: 'true count'`, with `decks` and `count`. Without `decks`, the player has to look at the tray. What's right is never written down |
| Begin in the middle of a shoe | `after: { cards: 40, count: 5 }`: so many cards are in the tray, and that's the running count by then. Hands that this step deals come from the rest |
| Ask for the decks left | `ask: 'decks left'`, with `marks: 'whole'` or `'half'`. What's right is what the level would take, from the cards that are really in the tray |
| Put marks beside the tray | `trayMarks: [0.5, 1]`: where the pile reaches with so many decks in it |
| Clear a hand into the tray at the end | `clears: true` in `deal` |
| Show the count of this very table | `running: true` for the running count, and `trueCount: true` for the true count that the hand is played by |
| Ask for a play that goes by the count | `ask: 'play'`, also with `right: 'insurance'`. The rule in `teaches` gets `from: 4` or `below: 4`, the true count where it changes, and is held against the count-based plays |
| Show the list of the five | `countPlays: true` |
| Have a pit boss there | `pit: 'glancing'`, or any other stage. Then `ask: 'lever'` with the `lever` to use, which does what it does at a real table. What was bet is `bets: { last: 1, now: 4 }` in `deal`, and an empty `hand` is a hand sat out |
| Have somebody else teach | `who: 'lorraine'` |
| Ask for something else that's new | Another kind of step: a shape in `script.ts`, what happens in `lesson.ts`, its buttons in `TeachingTable.tsx`, its texts in `textsIn` in `problems.ts`, and what a good student does in `testing/student.ts` |

**The rules every lesson is held to,** by `lessons.test.ts`:

- **Why, then show, then try.** The first step deals a hand and asks something, so that there's something to touch at once.
- **Two sentences at the most,** in everything that's ever on the screen, and 14 words in a sentence.
- **Under 45 seconds,** and 3 minutes for all of a level's lessons, for somebody who reads 200 words a minute.
- **A source for every step:** a heading in [counting-math.md](research/counting-math.md), written as a link to it has it. When one isn't enough, a list of them. Null is for a step that says nothing about the game, and it can't have a number in it.
- **Only what no chart disagrees with.** Write each rule down as data too, in `teaches`. It's held against every published chart, for one deck to six and with both kinds of dealer. A hand that's asked about has to have one right play in all three towns. The words are read as well, wherever they say "against": "Double it against a 3 through 6" needs a rule in `teaches` with the same cards and the same play, and "only" needs rules for all the other cards too. Say it another way, and nobody checks it but you.
- **Nothing that gives the player a gender,** as for every other text. See below.
- **Numbers are worked out.** `testing/numbers.ts` reads every number in every text and works it out again: a count, a total or a bust from the cards that are on the table at that moment, what a card counts from the counting code, a rule from `teaches` and the charts, a true count from the count and the decks beside it, a bet from the bet table, and how often or how much from the tables in `docs/research/`. Then every number is changed by one, every plus to a minus, and a few words that say which way is good, such as "higher" and "your side", or when a card counts. Each of those has to be noticed. Whatever is said about a face-down card has to be read as well, because turning that rule around touches no number. The same goes for dividing, rounding, the decks left, “the count” and whom to count: `NEEDS_READING` has the words. **What's said about the five plays is held against the whole chart,** in `count-plays.test.ts`: each sentence, for every hand, every dealer's card and every count, beside the published table. One that it can't read fails, so a new one needs a line there. A wrong sentence without any of those words, and without a number, still gets through, so somebody has to read it. The pick that's right is worked out too. When it says "nobody can check the 7", either say it the way another text does, or add a line to `READINGS` that reads yours.

**What no test can work out,** so somebody has to read it:

- **Whether the words are clear, or say something wrong without a number in them.** "Cross out the pairs" passed every test, and the first fresh reader took it for two 10s. Have two readers who know blackjack read a new lesson out of context, explain it back and count a few hands, and new ones after every rewrite.
- **"One" when it isn't a number of cards,** as in "one bad hand", and any other word that only compares: more, most, higher, about even at any count but zero.
- **Texts in `NOT_WORKED_OUT`** in `lessons.test.ts`. There's one, about a thousand hands, from a simulation in section 10.
- **Whether a wrong answer's words fit the mistake.** They fit every wrong answer there is, so they can't say what the player did.
- **That the source says it.** A test makes sure that the heading is there, and not what's under it.

**`?lesson`** lists them all. `&at=3` begins at the third step, `&again` is how it looks on another try, and `?lesson=skip-test` is the test before the first one. Its hands are `HANDS` in `skip-test.ts`.

**How it fits together:** `Lesson` runs a script and `SkipTest` runs the test, both without a page. `<TeachingTable>` shows whichever it's given. For something else at a table with somebody talking, such as the hand to try on a rule card, a lesson with two or three steps is the quickest way.

## Words outside the scenes

The player has no gender anywhere. `src/every-word.test.ts` reads every piece of text in the code, in every file but the scenes, which have a check of their own. So a text you add is checked without your doing anything. When it stops on a "he" that's about Earl or a pit boss, add that text to the list at the top of the test, with who it's about.

## Screenshots in a pull request

`screenshot()` in `e2e/screenshot.ts` saves what the player sees to `reports/screenshots/`, for both windows. To show them in a pull request without keeping them in the repository:

1. Commit them on the branch, in `docs/screenshots/`, and push.
2. Note that commit's ID, then remove them in the next commit.
3. Link each as `https://raw.githubusercontent.com/jjwinskill/the-long-count/<commit ID>/docs/screenshots/<file>.png`.

The links keep working after the merge, and the squash leaves no images on `main`.

## Serving it somewhere else

The build expects to be served from `/the-long-count/`. For another address, set `BASE_PATH`, with a slash at both ends. The preview of a link needs a whole address, so say which site it's on, too:

```bash
BASE_PATH=/skill/the-long-count/ SITE_ORIGIN=https://joshua.win npm run build
```

The finished site is in `dist/`. The browser tests run at that address, `/skill/the-long-count/`, so that anything which only works one folder higher fails there.

**The licenses go along by themselves:** `sounds/credits.md`, `sounds/README.txt`, `font-licenses.txt`, and `licenses.md` with those of the libraries. The About page at `?about` links to all of them.

## A release

joshua.win builds a pinned commit of `main`, as [orchestrator.md](orchestrator.md#publishing-to-joshuawin) says. Before that:

1. `npm run check`, `npm run e2e`, `npm run prove:all` and `npm run break:ui`.
2. Read the helpline's own page again, and [gambling-help.md](research/gambling-help.md) with it.
3. `node e2e/keep-the-release.ts <name>`, and a line for it in `src/ui/testing/releases.test.ts` and `e2e/release.spec.ts`. From then on these saved games have to open, for good.
4. `node tools/site/pictures.ts`, if the title or the table looks different.

### How long the first screen takes

`e2e/first-screen.spec.ts` holds how much has to be fetched before the title is there, and that the page itself names all of it (`tools/site/first-screen.ts`). It doesn't measure time, because that says more about the computer. Measured by hand on December 30, 2026, until the title can be pressed, with 1.6 megabits a second and 150 milliseconds there and back, which is how Lighthouse imitates a mid-range phone:

| Processor | Before | With everything named in the page |
|---|---|---|
| 4 times slower than a Mac's, as Lighthouse has it | 2.6 seconds | 2.0 |
| 6 times | 2.7 | 2.1 |
| 10 times | 2.9 | 2.4 |

Every 20 kilobytes more take a tenth of a second.
