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

- **Broke:** in `src/ui/App.css`, changed `height: 100dvh` to `120dvh`.
- **Saw:** failed in both windows: only 0.83 of the page was in view, where all of it was expected.

### `e2e/page.spec.ts` the page asks search engines not to list it

- **Broke:** in `index.html`, removed the `robots` line.
- **Saw:** failed in both windows: no element matched `meta[name="robots"]`.

### `e2e/page.spec.ts` there is no robots.txt

- **Broke:** added a `public/robots.txt`.
- **Saw:** failed in both windows: expected 404, received 200.

## The table

The first group needs no browser. Each break was made in a copy of the project, one at a time.

### `src/table/layout.test.ts` any mix of hands, in both layouts > nothing overlaps, except the cards of one hand

- **Broke:** in `src/table/layout.ts`, moved the second seat on the phone 13.5 pixels to the right, from `x: 586.5` to `x: 600`.
- **Saw:** a list of clashes where none was expected, starting with "card 4 of seat 0, hand 0 is on card 0 of seat 1, hand 3", with the mix of hands that showed it.

### `src/table/layout.test.ts` any mix of hands, in both layouts > no card covers the rank of another

- **Broke:** in `src/table/layout.ts`, laid cards closer together by changing `NEXT_CARD` from 0.469 to 0.4.
- **Saw:** "card 1 of seat 0, hand 0 covers the rank of card 0 of seat 0, hand 0", with only two cards in the hand.

### `src/table/layout.test.ts` any mix of hands, in both layouts > the suits of the player's own cards show too, with up to five cards in each hand

- **Broke:** in `src/table/layout.ts`, always laid rows as close together as they go, by changing `ROOMY_ROW` from 0.66 to 0.44.
- **Saw:** "card 1 of seat 2, hand 0 covers the suit of card 0 of seat 2, hand 0".

### `src/table/layout.test.ts` any mix of hands, in both layouts > every rank is big enough to read

- **Broke:** in `src/table/layout.ts`, made the other players' cards smaller after a split on the phone, from 32 wide to 24.
- **Saw:** "the rank of card 0 of seat 0, hand 0 is 7.5 high", where at least 10 was expected.

### `src/table/layout.test.ts` any mix of hands, in both layouts > everything is on the felt, and nothing is where the controls go

- **Broke:** two breaks, one at a time. In `src/table/layout.ts`, moved the first seat on the phone from `x: 701` to `x: 720`. Then moved the discard tray from `x: 227` to `x: 200`.
- **Saw:** first, "card 0 of seat 4, hand 0 is under the aids". Then "insurance money of seat 4 is on the furniture".

### `src/table/layout.test.ts` any mix of hands, in both layouts > the tray, the chips, the shoe and the cut card are clear of each other

- **Broke:** in `src/table/layout.ts`, moved the cut card on the phone from `x: 534` to `x: 560`.
- **Saw:** the place of the cut card in a list of clashes, where an empty list was expected.

### `src/table/playback.test.ts` playing events back > every event is shown once and in order, however often the speed changes or is skipped

- **Broke:** two breaks, one at a time. In `src/table/playback.ts`, made `skip` empty the queue instead of showing what's in it. Then made it stop too early, by counting every step as an event.
- **Saw:** "seed 1: skipping left some out" both times. The second break wasn't caught at first, because the test had usually shown everything before it skipped. The test now checks after every skip.

### `src/table/playback.test.ts` playing events back > at full speed the first cards land 0.6 seconds apart

- **Broke:** in `src/table/pace.ts`, made the pause after a dealt card 320 instead of 220.
- **Saw:** the gap was off by 100, where at most 5 was expected.

### `src/table/playback.test.ts` playing events back > each pace is slower than the next

- **Broke:** in `src/table/pace.ts`, made `brisk` as slow as `medium`.
- **Saw:** 3 different speeds where 4 were expected.

### `src/table/playback.test.ts` playing events back > at the slowest pace nothing happens until a tap, and then one card comes

- **Broke:** in `src/table/pace.ts`, removed `'card-dealt'` from the events that wait for a tap.
- **Saw:** 3, 7, 12 and 13 cards were out before each tap, where 0, 1, 2 and 3 were expected.

### `src/table/playback.test.ts` playing events back > leaving the slowest pace lets the cards come by themselves

- **Broke:** in `src/table/playback.ts`, kept waiting for a tap that was already being waited for, whatever the new pace.
- **Saw:** no card had come after a second at full speed.

### `src/table/playback.test.ts` playing events back > it says when everything has been shown, at the moment the last event lands

- **Broke:** in `src/table/playback.ts`, counted the pause after the last event as something still to be shown.
- **Saw:** nobody was ever told, where one message after 38 events was expected.

### `src/table/playback.test.ts` playing events back > a new pace takes over halfway through a move, without starting it again

- **Broke:** in `src/table/playback.ts`, left out how much of the move was already done.
- **Saw:** the card had started but wasn't shown in the time that was left.

### `src/table/shown.test.ts` what the screen shows > it always ends up the same as the table, in long games with no sense to them

- **Broke:** in `src/table/shown.ts`, put the new hand after a split last, instead of right after the old one.
- **Saw:** the game stopped at the first difference and printed both: what the screen showed, and what the table was.

### `src/table/shown.test.ts` what the screen shows > a table that was already in progress is shown as it is, and carries on from there

- **Broke:** in `src/table/shown.ts`, left out the dealer's face-down card when starting from a table in progress.
- **Saw:** the dealer had one card, where a second one lying face down was expected.

### `src/table/shown.test.ts` what the screen shows > a card keeps its key when its hand is split, so that it can be followed there

- **Broke:** in `src/table/shown.ts`, gave the card that moves to the new hand a new key.
- **Saw:** key 7 where key 4 was expected.

### `src/table/between.test.ts` from one moment to the next > with reduce motion, nothing is ever between two places

- **Broke:** in `src/table/between.ts`, ignored the setting.
- **Saw:** "packet-0 moves during "shuffled"", where nothing was expected to move.

### `src/table/between.test.ts` from one moment to the next > with reduce motion, what is new fades in and what is gone fades out

- **Broke:** in `src/table/between.ts`, drew new things at once instead of fading them in.
- **Saw:** "deck doesn't fade in", then the same for bets and cards.

### `src/table/between.test.ts` from one moment to the next > nothing jumps: everything starts where it was and lands exactly where it belongs

- **Broke:** in `src/table/between.ts`, put things that were already on the table straight at their new place across.
- **Saw:** "card-3 jumps at "dealer-dealt"".

### `src/table/between.test.ts` from one moment to the next > a bet stays where it was put when it is doubled, paid or pushed

- **Broke:** in `src/table/layout.ts`, centered the piles of chips as a group, so that the bet slid aside when another pile came. This is how it was at first, and a reviewer noticed it.
- **Saw:** "bet-1 moved at "played"".

### `src/table/between.test.ts` from one moment to the next > the discard tray fills up hand by hand, and ends with every card that was cleared

- **Broke:** in `src/table/between.ts`, counted every card as soon as the dealer began to clear the table.
- **Saw:** "filled too soon: 1 8 8 8", with 8 all the way to the end.

### `src/table/between.test.ts` from one moment to the next > a card comes out of the shoe face down and lands face up

- **Broke:** in `src/table/between.ts`, dealt cards face up from the start.
- **Saw:** 1, meaning face up, where 0 was expected.

### `src/table/between.test.ts` from one moment to the next > the face-down card shows nothing until it is turned over

- **Broke:** in `src/table/between.ts`, turned every dealt card over on its way, the face-down one too.
- **Saw:** over 1,500 moments where it was partly turned, where none was expected.

### `src/table/tray.test.ts` the discard tray > its height is true to the number of cards, for 1, 2, 4 and 6 decks

- **Broke:** in `src/table/tray.ts`, rounded the height to whole pixels.
- **Saw:** a height of 1 where 0 was expected: cards that add nothing, and others that add too much.

### `src/table/tray.test.ts` the discard tray > a deck is as thick as a real one: a quarter as high as a card is wide

- **Broke:** in `src/table/tray.ts`, changed `DECK_THICKNESS` from 0.245 to 0.35.
- **Saw:** 22.05 millimeters where less than 16 was expected.

### `src/table/tray.test.ts` the discard tray > a full pile fits in the tray, and half a deck can be told apart on a phone

- **Broke:** in `src/table/tray.ts`, drew the cards as wide as fits, without leaving room for a full pile.
- **Saw:** the pile's top was at −13, above the edge of the screen, where 2 or more was expected.

### `src/table/chips.test.ts` a pile of chips is worth exactly what was bet or won

- **Broke:** in `src/table/chips.ts`, ended a pile after 5 chips.
- **Saw:** a list of 290 amounts that came out wrong, starting with $14.

### `src/table/words.test.ts` what the labels say > a soft hand has two totals until its player stands

- **Broke:** in `src/table/words.ts`, forgot whether the hand was finished.
- **Saw:** "7/17" where "17" was expected.

### `src/table/words.test.ts` what the labels say > every way a hand can end has its own words, and says what it won or lost

- **Broke:** in `src/table/words.ts`, showed what a push won instead of the bet that comes back.
- **Saw:** "18 Push, $0" where "18 Push, $50" was expected.

### `src/table/words.test.ts` what the labels say > a doubled bet is written as the two piles it lies in, where there is room for two

- **Broke:** in `src/table/words.ts`, wrote the whole bet after the "2 ×" instead of half of it.
- **Saw:** "2 × $520" where "2 × $260" was expected.

### `src/table/words.test.ts` what the labels say > the dealer has no total until the face-down card is turned over

- **Broke:** in `src/table/words.ts`, gave the dealer a total from the first card on.
- **Saw:** "6" where nothing was expected.

## Chosen situations, and the table that plays itself

### `src/ui/situation.test.ts` a situation asked for in the address > is dealt exactly as asked, with empty seats left empty

- **Broke:** in `src/ui/situation.ts`, skipped empty places in the list of bets. This was a real mistake, and this test found it.
- **Saw:** a bet of $25 where $200 was asked for.

### `src/ui/situation.test.ts` a situation asked for in the address > starts with as many cards in the tray as asked

- **Broke:** in `src/ui/situation.ts`, removed the line that sets the discards.
- **Saw:** 1 card in the tray where 156 were asked for.

### `src/ui/situation.test.ts` a situation asked for in the address > says what is wrong when it cannot be dealt

- **Broke:** in `src/ui/situation.ts`, removed the check that a card exists.
- **Saw:** "There aren't that many of 1 in the shoe" where ""1" isn't a card" was expected.

### `src/ui/situation.test.ts` a situation asked for in the address > is not there when the address does not ask for one

- **Broke:** in `src/ui/situation.ts`, dealt a 10 and a 6 when nothing was asked for.
- **Saw:** a whole situation where nothing was expected.

### `src/ui/demo/players.test.ts` the table that plays itself never gets stuck, with all five seats playing

- **Broke:** in `src/ui/demo/players.ts`, never let anybody buy more chips.
- **Saw:** a long list of "bet: not-enough-cash", where no action was expected to be refused.

## The table in a browser

### `e2e/table.spec.ts` the table deals and plays by itself

- **Broke:** in `src/ui/demo/Demo.tsx`, removed the first `playOn()`.
- **Saw:** failed in both windows: nothing on the table after 20 seconds, where "Dealer:" was expected.

### `e2e/table.spec.ts` five hands with the player split to four are all on the table

- **Broke:** in `src/table/shown.ts`, put the new hand after a split last, instead of right after the old one.
- **Saw:** failed in both windows: the 8 of spades and the 8 of clubs had changed places, with the cards that came to them.

### `e2e/table.spec.ts` the cards that are asked for are really drawn

- **Broke:** in `src/table/nodes.ts`, drew the back of a card on both sides.
- **Saw:** failed in both windows: no difference at all between a 6 and a king.

### `e2e/table.spec.ts` the pile in the discard tray is as high as the cards that were played

- **Broke:** in `src/table/nodes.ts`, always drew the pile as high as a full one.
- **Saw:** failed in both windows: one deck more added −1 rows of dots on the phone and 1 on desktop, where more than 9 was expected.

### `e2e/table.spec.ts` reduce motion follows the computer, and a card then fades in without flying

- **Broke:** in `src/table/table-screen.ts`, ignored the computer's own setting.
- **Saw:** failed in both windows: hundreds of dots changed between the shoe and the hand, 724 on the phone, where 0 was expected.

### `e2e/table.spec.ts` turning or resizing the window draws the layout that fits

- **Broke:** in `src/table/table-screen.ts`, stopped watching the size of the window.
- **Saw:** failed in both windows. The phone kept its layout in a desktop window, and the other way around.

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
