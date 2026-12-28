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
