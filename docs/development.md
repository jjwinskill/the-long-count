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

The same three run on every pull request. Each merge to `main` runs `check` again and updates [the test version](https://jjwinskill.github.io/the-long-count/).

`npm run prove` compares with `origin/main`, so run `git fetch` first if it's old. A change to the proof itself makes it prove everything.

## Where code goes

The folder table is in [plan.md](plan.md), and `tools/folders.ts` is the copy that lint enforces. Change both together. Files directly in `src/` start the app and join the folders together, so they can import from any of them.

**In the core** (`engine`, `counting`, `progress`, `heat`), lint also refuses browser code, random numbers, timers and packages. Have the caller pass in what's needed: a shoe, or somewhere to save.

**End imports with `.ts`**, as in `import { deal } from './deal.ts'`. The tools run directly in Node, which needs it.

## Tests

- **Next to the code**, as in `hi-lo.ts` and `hi-lo.test.ts`. Browser tests are in `e2e/`.
- **Import the file being tested**, not an index file that passes it on. `npm run prove` uses that import to decide which tests a change affects.
- **Shared helpers for core tests** go in a `testing/` folder, as in `src/engine/testing/`. The proof doesn't break those.
- **No checks inside shared setup** such as `beforeEach`. Lint refuses them, because they make empty tests look useful.
- **Core tests** are proved by `npm run prove`. The reasons are in ADRs (architecture decision records) [0003](adr/0003-a-test-counts-only-after-it-has-failed.md) and [0004](adr/0004-a-crash-is-not-a-catch.md).
- **Every other test** needs an entry in the [break log](break-log.md), or `npm run check` fails and names it.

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
