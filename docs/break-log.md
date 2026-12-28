# Break log

Proof that each test outside the core can fail. Core tests are proved by `npm run prove` instead. The reason is in [ADR (architecture decision record) 0003](adr/0003-a-test-counts-only-after-it-has-failed.md).

**To add an entry:** break the feature the way a real mistake would, run the test, write down what you saw, and undo the break. `npm run check` fails if a test has no finished entry, and prints the heading it needs.

```markdown
### `e2e/table.spec.ts` cards > every rank can be read

- **Broke:** in `src/table/card.ts`, changed the rank's size from 18 to 6.
- **Saw:** failed in the phone window: "expected 6 to be at least 14". Passed on desktop.
```

- **The heading** is the test's file, then its full name with any groups, joined by `>`.
- **Broke** says exactly what to change, so that anyone can repeat it.
- **Saw** is what the failure said. "It failed" isn't enough, because a test can fail for the wrong reason.
- A test that runs in both windows needs one entry. Remove the entry when you remove the test.

---

## The page

### `e2e/page.spec.ts` the page opens with the name of the game and no errors

- **Broke:** two breaks, one at a time. In `src/ui/App.tsx`, emptied the `<h1>`. Then in `src/main.tsx`, added `console.error('oops')`.
- **Saw:** failed in both windows each time. First "element(s) not found" for the heading "The Long Count", then a list of errors holding "oops" where an empty list was expected.

### `e2e/page.spec.ts` the page fits its window without scrolling

- **Broke:** in `src/ui/App.css`, changed `min-height: 100dvh` to `120dvh`.
- **Saw:** failed in both windows: only 0.83 of the page was in view, where all of it was expected.

### `e2e/page.spec.ts` the page asks search engines not to list it

- **Broke:** in `index.html`, removed the `robots` line.
- **Saw:** failed in both windows: no element matched `meta[name="robots"]`.

### `e2e/page.spec.ts` there is no robots.txt

- **Broke:** added a `public/robots.txt`.
- **Saw:** failed in both windows: expected 404, received 200.

## The address it's served from

### `tools/site/base-path.test.ts` BASE_PATH > moves every file the page loads to another address

- **Broke:** in `vite.config.ts`, removed the line `base,`.
- **Saw:** the script and the stylesheet were listed as loading from `/assets/` instead of `/skill/the-long-count/`.

### `tools/site/base-path.test.ts` BASE_PATH > is refused without its slashes, instead of building a page that loads nothing

- **Broke:** in `vite.config.ts`, changed the slash check to `if (base === '')`.
- **Saw:** "promise resolved instead of rejecting": the bad address was built without complaint.

## Lint rules

### `tools/lint/lint.test.ts` folder imports > each folder can import exactly what the plan allows

- **Broke:** in `tools/folders.ts`, let `src/story` import from `src/audio` too.
- **Saw:** the list for `src/story` had an extra "src/audio".

### `tools/lint/lint.test.ts` folder imports > no folder can import the files that start the app

- **Broke:** in `tools/lint/folder-imports.ts`, let through any import from a place that isn't in the table, by adding `|| !isFolder(to)` to the line that returns early.
- **Saw:** 0 complaints from all nine folders, where 1 each was expected.

### `tools/lint/lint.test.ts` folder imports > every way of writing an import is checked

- **Broke:** in `tools/lint/folder-imports.ts`, renamed `TSImportType` so that imports written inside a type went unchecked.
- **Saw:** the sixth of eight ways got through, with "undefined" in place of the complaint.

### `tools/lint/lint.test.ts` folder imports > a folder missing from the table is refused

- **Broke:** in `tools/lint/folder-imports.ts`, made the rule skip every folder that isn't in the table.
- **Saw:** no complaint about `src/cheats/`, where one was expected.

### `tools/lint/lint.test.ts` core code > random numbers are refused

- **Broke:** in `eslint.config.js`, switched off both rules that name `random`: changed `object: 'Math'` to `'Maths'`, and removed the first line of `coreSyntax`. Either one alone still catches it.
- **Saw:** `Math.random()` got through in all four core folders.

### `tools/lint/lint.test.ts` core code > Math is only allowed as Math.name, so random numbers cannot hide

- **Broke:** two breaks, one at a time. In `eslint.config.js`, removed the entry in `coreSyntax` that names `Math`. Then removed `globalThis` from `notRepeatable`.
- **Saw:** first, the six ways to rename or look into `Math` got through in all four core folders, such as `const m = Math` followed by `m['random']()`. Then the two ways that reach it through `globalThis` did.

### `tools/lint/lint.test.ts` core code > the clock is refused

- **Broke:** two breaks, one at a time. In `eslint.config.js`, removed `Date` from `notRepeatable`. Then removed `globalThis` from it.
- **Saw:** first, `Date.now()`, `new Date()`, `Date()`, a clock as a default value and a renamed `Date` got through in all four core folders. Then `const g = globalThis` followed by `g.Date.now()` did.

### `tools/lint/lint.test.ts` core code > browser code is refused

- **Broke:** in `eslint.config.js`, removed `...globals.browser` from the list of forbidden names.
- **Saw:** `document`, `window` and `requestAnimationFrame` got through in all four core folders.

### `tools/lint/lint.test.ts` core code > a comment cannot switch the rules off

- **Broke:** in `eslint.config.js`, set `noInlineConfig` to `false`.
- **Saw:** no complaint about a random number under a switch-off comment, where "Chance enters in one place" was expected.

### `tools/lint/lint.test.ts` core code > ordinary code, and tests that use Vitest, are let through

- **Broke:** in `tools/lint/folder-imports.ts`, emptied `CORE_TEST_PACKAGES`.
- **Saw:** an unexpected complaint that `src/engine/` may not import the package "vitest".

### `tools/lint/lint.test.ts` tests > a skipped test is refused

- **Broke:** in `eslint.config.js`, left only `only` in the list of refused test options.
- **Saw:** 0 complaints about `test.skip`, where 1 was expected.

### `tools/lint/lint.test.ts` tests > a check inside shared setup is refused

- **Broke:** in `eslint.config.js`, changed `(before|after)` to `(after)`.
- **Saw:** 0 complaints about a check inside `beforeEach`, where 1 was expected.

### `tools/lint/lint.test.ts` tests > random numbers are refused in any test

- **Broke:** in `eslint.config.js`, removed `...tests` from the files covered by the random number rule.
- **Saw:** 0 complaints about `src/ui/a.test.tsx`, where 1 was expected.

## The proof

### `tools/prove/prove.test.ts` npm run prove:all > names every test that catches nothing, and no others

- **Broke:** in `tools/prove/witness.ts`, set `onItsOwnCheck` to `true` for every failure, so that crashes counted.
- **Saw:** the two empty tests hiding behind crashed setup were each credited with 3 breaks, and only the third was named. It also failed by itself once, because Vitest listed the files in another order. The proof now sorts them.

### `tools/prove/prove.test.ts` npm run prove:all > passes when every test catches something

- **Broke:** in `tools/prove/verdict.ts`, looked up `'nothing'` among the witnessed failures instead of the real test.
- **Saw:** a good test was shown as "caught 0", and "PROVED" was missing.

### `tools/prove/prove.test.ts` npm run prove:all > refuses two tests with one name, since one can hide the other

- **Broke:** in `tools/prove/verdict.ts`, removed the line that records a repeated name.
- **Saw:** one "adds the cards" was shown with 3 catches. The empty test with the same name wasn't mentioned.

### `tools/prove/prove.test.ts` npm run prove:all > says so when a test already fails

- **Broke:** in `tools/prove/cli.ts`, changed `process.exit(1)` to `process.exit(0)` under "Some of these tests already fail".
- **Saw:** the command ended with 0, meaning success, where 1 was expected.

### `tools/prove/prove.test.ts` npm run prove > puts only changed tests, and tests of changed code, on trial

- **Broke:** in `tools/prove/scope.ts`, put every core test on trial, changed or not.
- **Saw:** `src/heat/old.test.ts`, which hadn't changed, was on trial too.

### `tools/prove/prove.test.ts` npm run prove > looks deeper before naming a test whose own imports hold nothing to break

- **Broke:** in `tools/prove/cli.ts`, switched off the second round by changing `wider.toBreak.length > 0` to `< 0`.
- **Saw:** "Also breaking" was missing, and a good test was shown as "caught 0".

### `tools/prove/prove.test.ts` npm run prove > says which changed code has no tests at all

- **Broke:** in `tools/prove/cli.ts`, removed the line that says "NO TESTS".
- **Saw:** the output never mentioned that nothing tests `src/engine/hand.ts`.

### `tools/prove/prove.test.ts` npm run prove > says so when no core code changed

- **Broke:** in `tools/prove/cli.ts`, made the early exit for "nothing changed" impossible to reach.
- **Saw:** the output said "Breaking: nothing" and carried on, where "nothing to prove" was expected.

### `tools/prove/prove.test.ts` a report that stopped at the first failure is refused

- **Broke:** in `tools/prove/verdict.ts`, changed `disableBail !== true` to `disableBail === undefined`.
- **Saw:** the incomplete report was accepted, where an error was expected.

## The simulator

### `tools/simulator/game.test.ts` a simulated player > knows the same count as the game does, even when the shoe runs out in mid-round

- **Broke:** two breaks, one at a time, in `tools/simulator/game.ts`. After a shuffle in mid-round, started counting from the second card (`#counted = 1`). Then removed `end -= 1`, so that the face-down card was counted at once.
- **Saw:** the count was wrong 621 times, then 4,449 times, where 0 was expected.

### `tools/simulator/game.test.ts` a simulated player > who does everything right is graded right every time, at every level

- **Broke:** two breaks, one at a time, in `tools/simulator/player.ts`. Read whole decks by rounding up (`Math.ceil`). Then taught the count-based plays from level 9 instead of 8.
- **Saw:** first 60 wrong bets at level 6. Then 70 wrong plays and 27 wrong insurance answers at level 8.

### `tools/simulator/game.test.ts` a simulated player > who lacks one skill loses marks for that one and no other

- **Broke:** two breaks, one at a time, in `tools/simulator/player.ts`. Made a player who never divides divide after all. Then made a player with the chart alone use the count for plays.
- **Saw:** each time an empty list of lost marks, where "trueCounts, bets, plays, insurance" and then "plays, insurance" were expected.

### `tools/simulator/game.test.ts` a simulated player > misses as many cards as it was told to

- **Broke:** in `tools/simulator/game.ts`, halved the chance of missing a card.
- **Saw:** a player who should miss half the cards kept 0.77 of the count, where 0.5 was expected.

### `tools/simulator/game.test.ts` a simulated player > meets the same shoes as any other player with the same seed

- **Broke:** in `tools/simulator/game.ts`, took mistakes from the same source of chance as the cards (`this.#slips = this.#cards`).
- **Saw:** the list of 20 shoes was different for a player who misses cards.

### `tools/simulator/game.test.ts` what a level has taught > is betting by the count from level 5, and playing by it from level 8

- **Broke:** two breaks, one at a time, in `tools/simulator/player.ts`. Taught betting at level 4. Then taught the count-based plays at level 7.
- **Saw:** a list of bets that didn't match at level 4, then plays that didn't at level 7.

### `tools/simulator/game.test.ts` what a level has taught > ways of betting that the game never teaches do what they are called

- **Broke:** two breaks, one at a time, in `tools/simulator/player.ts`. Made `waitFor` start one count late. Then made `FLAT` bet twice the smallest bet.
- **Saw:** the smallest bet at +3, where 20 times as much was expected. Then $2 at every count, where $1 was expected.

### `tools/simulator/game.test.ts` what a level has taught > a player who cannot make the smallest bet is broke, and one who just can is not

- **Broke:** two breaks, one at a time, in `tools/simulator/game.ts`. Called a player broke only at $0. Then called one broke who had exactly the smallest bet.
- **Saw:** a player with $4.50 at a $5 table wasn't broke. Then one with $5 was.

### `tools/simulator/game.test.ts` a true count check > lets one off through until level 7, and nothing off from level 8

- **Broke:** two breaks, one at a time, in `tools/simulator/grades.ts`. Let one off through at every level. Then at none.
- **Saw:** all of them let through at level 8 or 9, where less than 0.3 was expected. Then only 0.14 at level 6, where all of them should be.

### `tools/simulator/game.test.ts` count checks > come before the shuffle, and a wrong answer is put right by the replay

- **Broke:** two breaks, one at a time, in `tools/simulator/grades.ts`. Never asked just before a shuffle. Then let the player carry on from the wrong count.
- **Saw:** at level 5, 168 checks before 334 shuffles. Then 456 times a wrong count after a check, where 0 was expected.

### `tools/simulator/game.test.ts` a report card > is judged by itself, not by the average of them all

- **Broke:** in `tools/simulator/grades.ts`, judged every report card by the average of all of them.
- **Saw:** 3 passes, where 2 was expected.

### `tools/simulator/game.test.ts` a report card > with nothing asked has nothing wrong

- **Broke:** in `tools/simulator/grades.ts`, took no counts asked for no counts right.
- **Saw:** 0 passes, where 1 was expected.

### `tools/simulator/game.test.ts` a report card > passes on its line and not below it, with insurance among the plays

- **Broke:** two breaks, one at a time, in `tools/simulator/grades.ts`. Left insurance out of the plays. Then didn't look at the counts.
- **Saw:** first, 100% of plays right instead of 98%. Then a pass with 94% of counts right, where 95% is needed.

### `tools/simulator/game.test.ts` the other players > play the chart for the smallest bet, and never insure

- **Broke:** two breaks, one at a time, in `tools/simulator/game.ts`. Gave the other players the player's own bet. Then let them play by the count (`bestPlay(this.table, this.running)`).
- **Saw:** first, bets of $10 among the $5 ones. Then some of their plays were graded wrong.

### `tools/simulator/game.test.ts` a quick shuffle > gives every card the same chance of every place that can be dealt

- **Broke:** in `tools/simulator/game.ts`, picked only from the first deck (`DECK - place`).
- **Saw:** one card was 20 standard deviations away from its fair share, where less than 5 was expected.

### `tools/simulator/statistics.test.ts` a rate > counts every round the same, however the rounds are spread over the chunks

- **Broke:** in `tools/simulator/statistics.ts`, took the average of the chunks' own rates.
- **Saw:** 0.5 a round, where 0.25 was expected.

### `tools/simulator/statistics.test.ts` a rate > the difference between two is the first less the second

- **Broke:** in `tools/simulator/statistics.ts`, took the first from the second.
- **Saw:** -0.3, where 0.3 was expected.

### `tools/simulator/statistics.test.ts` a margin of error > holds the truth about 19 times in 20

- **Broke:** two breaks, one at a time, in `tools/simulator/statistics.ts`. Made the margin one standard error instead of two. Then took the size of the first chunk for the usual size.
- **Saw:** the truth was inside it 689 times in 1,000, then 814 times, where at least 922 was expected.

### `tools/simulator/statistics.test.ts` a margin of error > is right for a difference too, and far smaller when both had the same luck

- **Broke:** in `tools/simulator/statistics.ts`, added the two runs' luck together instead of taking one from the other.
- **Saw:** the margin held the truth all 1,000 times, which is far too wide. At most 978 was expected.

### `tools/simulator/statistics.test.ts` a margin of error > is right for a share of tries

- **Broke:** in `tools/simulator/statistics.ts`, left out `(1 - value)`.
- **Saw:** the margin held the truth 999 times in 1,000, where at most 978 was expected.

### `tools/simulator/statistics.test.ts` how many times as much > is right 19 times in 20 when both runs had the same luck

- **Broke:** in `tools/simulator/statistics.ts`, took the second run's luck away once, instead of as many times as the first rate is higher.
- **Saw:** the margin held the truth 565 times in 1,000, where at least 922 was expected.

### `tools/simulator/statistics.test.ts` how much more often something happened > counts only the tries that came out differently, both in the difference and the margin

- **Broke:** two breaks, one at a time, in `tools/simulator/statistics.ts`. Made the margin of a difference one standard error instead of two. Then forgot to take the second player away.
- **Saw:** the margin held the truth 588 times in 1,000, then never, where at least 922 was expected.

### `tools/simulator/statistics.test.ts` summing up > the usual swing is the standard deviation of one round

- **Broke:** in `tools/simulator/statistics.ts`, didn't take the average away.
- **Saw:** 3.54, where 1.87 was expected.

### `tools/simulator/statistics.test.ts` summing up > the middle one is in the middle by size, not by place

- **Broke:** in `tools/simulator/statistics.ts`, sorted the numbers like words (`toSorted()`).
- **Saw:** 1, 20, 3, 9, where 1, 9, 20, 100 was expected.

### `tools/simulator/tasks.test.ts` many rounds > add up to what the table says it paid

- **Broke:** in `tools/simulator/tasks.ts`, looked at the player's cash after the round instead of before it.
- **Saw:** 0 bets won in all, where the table had paid 363.

### `tools/simulator/tasks.test.ts` many rounds > are sorted by the count they were bet at

- **Broke:** in `tools/simulator/tasks.ts`, divided by the whole shoe instead of the cards left in it.
- **Saw:** an average bet of 1.07 at a count of 0, and 2.99 at +1, where exactly 1 was expected at both.

### `tools/simulator/tasks.test.ts` many tries > stop at the money, at the last chip, or when time is up

- **Broke:** in `tools/simulator/game.ts`, called a player broke who still had exactly the smallest bet (`<=`).
- **Saw:** 43 tries stopped for no reason, where 0 was expected.

### `tools/simulator/tasks.test.ts` many tries > stop as soon as they can, not a round later

- **Broke:** in `tools/simulator/tasks.ts`, kept playing with exactly the goal in hand (`<= goal`).
- **Saw:** two tries that ran on.

### `tools/simulator/tasks.test.ts` a graded try > plays the same game, and passes on its grades alone

- **Broke:** two breaks, one at a time, in `tools/simulator/tasks.ts`. Didn't show the round to whoever grades it. Then let the money pass for good grades.
- **Saw:** each time, a player who bets big at every count passed far more than 5 nights in 100.

### `tools/simulator/tasks.test.ts` a climb > carries the money from each table, through its montage, to the next table

- **Broke:** in `tools/simulator/tasks.ts`, started every level with its minimum cash.
- **Saw:** the player arrived at level 5 with $1,510 instead of $1,825.

### `tools/simulator/tasks.test.ts` a climb > says where the player went broke, and still goes on from there

- **Broke:** in `tools/simulator/tasks.ts`, wrote down the next level instead of this one.
- **Saw:** level 7, where level 6 was expected.

### `tools/simulator/montage.test.ts` a montage > pays the step to the next minimum for a bare pass, and twice that for top grades

- **Broke:** in `tools/simulator/montage.ts`, paid `step * average` instead of `step * (1 + average)`.
- **Saw:** a bare pass paid $0 at every level.

### `tools/simulator/montage.test.ts` a montage > pays in between for grades in between, and every grade counts the same

- **Broke:** in `tools/simulator/montage.ts`, didn't divide the bets grade by how far it could go.
- **Saw:** perfect bets alone paid $3,150, where $4,000 was expected.

### `tools/simulator/montage.test.ts` a montage > always gets a player to the next minimum, whatever happened at the table

- **Broke:** in `tools/simulator/montage.ts`, removed the top-up to the next minimum.
- **Saw:** a player who had lost everything arrived with $10,000, where $20,000 was expected.

### `tools/simulator/montage.test.ts` the levels > are the ones in the design, down to the money

- **Broke:** five breaks, one at a time. In `docs/game-design.md`, raised level 8's minimum cash to $12,000. Then in `tools/simulator/levels.ts`, took one player away from level 7, passed level 9 at 90% of counts, started the last night with $700,000, and took one player away from it.
- **Saw:** each time, the row or the amount that had been changed didn't match.

### `tools/simulator/crew.test.ts` spreading work over the processor cores > gives the results in the order they were asked for, whoever finishes first

- **Broke:** in `tools/simulator/crew.ts`, returned the results in the order they came in.
- **Saw:** with three workers, the longest task's results came last instead of first.

### `tools/simulator/crew.test.ts` spreading work over the processor cores > says so when something goes wrong, instead of waiting forever

- **Broke:** in `tools/simulator/crew.ts`, ignored a worker's error.
- **Saw:** the test waited until its time ran out.

### `tools/simulator/crew.test.ts` spreading work over the processor cores > cuts tries into pieces without changing any of them

- **Broke:** three breaks, one at a time. In `tools/simulator/study.ts`, gave each piece a seed by its own number instead of its first try's. Then in `tools/simulator/tasks.ts`, gave every graded visit in a piece the same seed, and then every climb.
- **Saw:** many tries lasted another number of rounds. Then report cards, and then amounts of cash, that repeated the ones before them.

### `tools/simulator/studies.test.ts` the small version of every study > gives the same numbers on every computer, within a minute

- **Broke:** in `src/counting/bets.ts`, changed the highest bet from 8 to 6.
- **Saw:** the tables that use the bet table didn't match the ones written down.

### `tools/simulator/studies.test.ts` the small version of every study > is dealt cards that no other study gets

- **Broke:** in `tools/simulator/studies/climb.ts`, gave two studies the same seed.
- **Saw:** 13 different seeds, where 14 was expected.

### `tools/simulator/studies.test.ts` the full version of every study > stays with its own seeds, and has a place on the page with the same headings

- **Broke:** four breaks, one at a time. In `tools/simulator/studies/climb.ts`, played 200,000 climbs. In `bet-tables.ts`, stopped at 1,000 hands in a full run. In `tools/simulator/study.ts`, put the studies' seeds only 100 apart. On the page of results, removed the end marker of `towns`.
- **Saw:** 200,000 climbs, where 100,000 is the most that keeps the levels' seeds apart. A heading that said "in 1,000 hands", where the page says 10,000. Seeds outside the first study's own. Then the headings of every later study under `towns`.

### `tools/simulator/studies.test.ts` the full version of every study > plays at least 100 million hands for each house edge

- **Broke:** two breaks, one at a time, in `tools/simulator/studies/house-edge.ts`. Played a tenth of the hands. Then did so without saying it in the table.
- **Saw:** 40 million, where at least 100 was expected. Then 100, 40, 40, 40 and 40 million played, where the table said 1,000 and 400.

### `tools/simulator/studies.test.ts` the tables > compare in the direction that they say

- **Broke:** two breaks, one at a time, in `tools/simulator/studies/bet-tables.ts`. Swapped the two sides of the "goes broke" comparison. Then swapped the two sides of the wins.
- **Saw:** the columns were 44 points apart, then 0.18, where they should agree to within rounding.

### `tools/simulator/studies.test.ts` the tables > try the bet tables that they name

- **Broke:** in `tools/simulator/studies/bet-tables.ts`, made the slow climb bet 10 at +5.
- **Saw:** the third table bet 10 where 8 was expected.

### `tools/simulator/studies.test.ts` the tables > refuse a last night that was cut short

- **Broke:** in `tools/simulator/studies/last-night.ts`, put up with one unfinished try.
- **Saw:** nothing was refused, where "1 tries stopped" was expected.

### `tools/simulator/studies.test.ts` the house edge > is compared with every published figure for these games

- **Broke:** in `tools/simulator/studies/house-edge.ts`, typed 0.45 instead of 0.54 for two decks.
- **Saw:** 0.45 beside the 0.54 on the research page.

### `tools/simulator/studies.test.ts` the house edge > counts as close enough only when the margin leaves no doubt

- **Broke:** two breaks, one at a time, in `tools/simulator/studies/house-edge.ts`. Allowed 0.3 instead of 0.03. Then let any edge that was low enough through.
- **Saw:** "Yes" where "Too close to call" was expected. Then "Yes" for an edge that's 0.05 too low.

### `tools/simulator/studies.test.ts` the house edge > is close to the published one, even in a short run

- **Broke:** in `tools/simulator/player.ts`, turned the answer about insurance around.
- **Saw:** one game was 0.30 points away from its published edge, where less than 0.25 was expected.

### `tools/simulator/studies.test.ts` hands until skill beats luck > is when the average win has caught up with the usual swing

- **Broke:** two breaks, one at a time, in `tools/simulator/studies/bet-tables.ts`. Left out the square in the number of hands. Then left it out in the comparison.
- **Saw:** 0.1 thousand hands, where 10.0 was expected. Then 50% fewer hands, where 75% fewer was expected.

### `tools/simulator/studies.test.ts` hands until skill beats luck > never comes for someone who loses on average

- **Broke:** in `tools/simulator/studies/bet-tables.ts`, removed the line that says "Never".
- **Saw:** 10 thousand hands for a player who loses.

### `tools/simulator/studies.test.ts` how often something happened > has a margin, except when it almost never or almost always did

- **Broke:** in `tools/simulator/study.ts`, only made an exception for never.
- **Saw:** "100.0 ± 0.0%", where "3,999 in 4,000" and "4,000 in 4,000" were expected.

### `tools/simulator/studies.test.ts` the page of results > gets a study's tables in that study's place, and nothing else changes

- **Broke:** in `tools/simulator/results-page.ts`, left out everything after the tables.
- **Saw:** the rest of the page was gone.

### `tools/simulator/studies.test.ts` the page of results > is left alone when a study has no place in it, or only half of one

- **Broke:** two breaks, one at a time, in `tools/simulator/results-page.ts`. Only refused when the markers were missing and in the wrong order at once. Then only looked for the first marker.
- **Saw:** nothing was refused either time, where an error was expected.

### `tools/simulator/studies.test.ts` the page of results > gets every study from one command, but never a small run

- **Broke:** two breaks, one at a time, in `tools/simulator/cli.ts`. Refused to write full runs instead of small ones. Then read the page only once, at the start.
- **Saw:** first, a small run was written onto the real page of the copy. Then only the last of two studies was on the page.

## This log's own check

### `tools/break-log/break-log.test.ts` the break log > names the tests that have no entry

- **Broke:** in `tools/break-log/missing.ts`, returned an empty list every time.
- **Saw:** an empty list, where "chips stack" was expected.

### `tools/break-log/break-log.test.ts` the break log > an entry for the same name in another file does not count

- **Broke:** in `tools/break-log/missing.ts`, compared test names without their files.
- **Saw:** an empty list: the entry for `e2e/other.spec.ts` covered a test in `e2e/table.spec.ts`.

### `tools/break-log/break-log.test.ts` the break log > an entry that leaves out what broke, or what was seen, does not count

- **Broke:** in `tools/break-log/missing.ts`, removed the check for a **Saw** line.
- **Saw:** an empty list: an entry with nothing after "Saw" was accepted.

### `tools/break-log/break-log.test.ts` the break log > an example inside a code fence does not count

- **Broke:** in `tools/break-log/missing.ts`, removed the step that skips code fences.
- **Saw:** an empty list: the example was accepted as a real entry.
