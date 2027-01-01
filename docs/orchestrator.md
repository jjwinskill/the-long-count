# Orchestrator guide

For the session that runs the build. It starts a session for each step of [plan.md](plan.md), checks the result, merges it, archives the session and moves on. It doesn't write the game itself.

## Starting it

The owner opens a new session in this repository, in auto mode, and sends:

```text
Run the build in docs/orchestrator.md. You have my OK to do what it describes without asking me: start a new session for each step, merge its pull request when its checklist passes, push plan updates to main, archive the session, download freely licensed audio, and publish the game to joshua.win from session 14 on. Keep going until you hit a stop rule.
```

If it ever goes quiet, this picks it up again:

```text
Carry on with the build.
```

## Before the first session

1. Read `CLAUDE.md`, `GLOSSARY.md`, and in `docs/`: `plan.md`, `game-design.md`, `decisions.md`, `decisions-log.md`.
2. Confirm this session is in auto mode. Sessions it starts can't have more permission than it has, and anything less stops overnight to ask.
3. Ask the app to keep the computer awake until this session is idle.
4. Confirm `main` is clean and up to date, and that `gh` is signed in.
5. Confirm Remote Control is off for this session. While it's on, every new session waits for a message from the owner, even if they aren't using it. If it's on, ask them to switch it off.
6. Check plan usage. Don't start a session with less than 10% of the weekly limit left.

## The loop

1. **Pick** the first session in the status table that's waiting and whose needs are all done.
2. **Update** local `main` with `git pull --ff-only`, because new worktrees are cut from it.
3. **Start** it with the brief below, in its own worktree cut from `main`, with a name like `s02-engine`. Set its row to building.
4. **Wait.** End the turn. The app continues the orchestrator when the session finishes. Don't poll.
5. **Check** it (next section). Set its row to checking.
6. **Send back** what failed, to the same session, naming the exact box and what was seen. Count each round. Afterward, check what changed and run all the commands again.
7. **Merge** with a squash merge once every box is verified. Never merge with a red or missing pipeline. GitHub won't stop you: `main` has no protection rule, so that plan updates can be pushed. A box about a live address can only be proven after the merge, so check it then, before recording the session as done. Look at the job that updates the live page too: after session 12 it failed on a slow computer, though the pull request had been green.
8. **Record** it: check the boxes in `plan.md`, set the row to done, link the pull request, and add a short entry to `docs/build-journal.md`. Commit this to `main`. While a session is open, leave `decisions-log.md` alone on `main`: the session adds to the top of it too, and the two would clash.
9. **Archive** the session, after confirming its work is merged and its worktree has nothing left to keep.
10. **Look ahead.** Did this session change anything for later ones? Add work, reorder it, or edit later checklists, and log why in `decisions-log.md`. Boxes can be added or made clearer. Never remove or loosen one to get past it.
11. **Go again.** After session 2 only, first look at the process itself: did starting, checking, merging and archiving work as written here? Fix this guide if not, then carry on without waiting.

## Checking a session

A session's report is a claim. Check the work itself.

**Match the depth to the risk**, as the owner agreed on 2026-12-27. Go deep where a mistake would be invisible to a player: counting, the odds, grades and money. For screens, scenes and sound, mostly look, listen and play. Don't repeat a check the session has already done well. Look where it didn't.


- Check out the branch in a clean worktree and run `npm run check`, `npm run e2e` and `npm run prove`. Run the first two one after the other, twice, with nothing else running: side by side on this computer they slow each other down until something runs out of time, as it did in session 11. The proof uses every processor core for minutes, so run it by itself, and compare its result with the pipeline's. Wait for each command. Nothing may be left running when the turn ends, for the reason under Known limits.
- The browser tests are too long for one command since session 14, with four windows. Run them in eighths since session 16, two at a time, each in a copy of its own, with `--shard=1/8` and so on. A pair takes 5 to 7 minutes. Put a slow one with a quick one: the third and the fourth are the slowest.
- Go through both checklists box by box, and find the evidence for each. No evidence means not checked.
- **Look for shaky browser tests.** In a copy, make the page appear late: wait a second and a half before the first import in `src/main.tsx`, then run them all. A test that reads the page without waiting then fails every time. One from session 9 passed several clean runs before it failed. When comparing two runs, compare how each test came out, not only which ones ran.
- Pick two tests from the break log, repeat their breaks, and confirm they fail as described. Make sure that each break still changes the code, and that the test fails for the reason it gives. After session 14's last commit three of its breaks changed nothing any more, and one of the orchestrator's only crashed. Give each break its own copy of the worktree (`cp -Rc` is instant on a Mac), so they can run side by side. Run a browser test several times against its break (`--repeat-each=6`): one of session 11's noticed it only every other time, and so did three older ones.
- Run every new browser test by itself, a dozen times in each window with eight at once (`--repeat-each=12 --workers=8`). One of session 12's passed for the session and in the pipeline, and failed 2 times in 26.
- After a change to how often a level asks something, or to how long it is, repeat every break of the tests that play one particular game. They still pass, and can have stopped noticing. One of session 16's had.
- For core code there's no break log. Break it by hand in ways the session didn't list, the way a real mistake would, and see whether a test notices. The proof breaks a chart one row at a time, so after any change to a chart, change each cell too.
- Anything the later sessions stand on also needs a few fresh reviewers, each with one question and its own copy, and someone else to try to refute what they report. In session 2 this found three tests that promised more than they checked. Reviewers run in the background, so the session being built runs them itself, before it opens its pull request, and reports what they found.
- Open the game and look at anything visible, in both layouts.
- Try by hand what no test covers: a browser that can't draw, one that can't save, no connection, the smallest window. Both of session 14's mistakes turned up that way.
- Read the change for work outside the session's scope, removed tests, and loosened checks.
- Look for private paths and names in every commit of the branch, and not only in the end result: `git log -p origin/main..HEAD`. A test tool's leftover file got into one commit of session 10 that way, and was taken out again before the pull request.

## Notes between sessions

The app gives every session the orchestrator starts one shared notes folder, outside this repository. Sessions leave a short hand-over there for the later ones that need it, and briefs point to it. It isn't public or permanent, so anything needed for good belongs in [development.md](development.md) or an ADR (architecture decision record).

## The brief

Each session starts fresh, so its brief carries what it needs:

```text
You are building session <N>, "<name>", of The Long Count.

Read first: CLAUDE.md, GLOSSARY.md, docs/game-design.md, docs/decisions.md, and
session <N> plus the shared checklist in docs/plan.md.

Build only that session. Its folders: <folders>. Other sessions running now: <none, or
their folders, which you must not touch>.

Work in this order for each feature: build it, write its tests, then break it on purpose
and confirm the tests catch it. Follow docs/adr/0003.

From earlier sessions you should know: <two or three facts, or "nothing special">. Read their
hand-over notes in the shared notes folder, and leave one there for the sessions after you.

You're finished when every box in both checklists is true, and a pull request is open with
the plain-English report and evidence for each box. Don't merge it. Don't edit docs/plan.md.

If something isn't decided, choose, log it in docs/decisions-log.md and carry on. Don't stop to
ask the owner, because nobody is there to answer. If you hit a stop rule in
docs/orchestrator.md, stop and say which one.

End with a short message: the pull request link, any box you couldn't verify, and what later
sessions need to know.
```

## Stop rules

Stop and ask the owner only when:

- A decision in `decisions.md` turns out to be impossible or wrong
- Something costs money, or needs a new account or password
- It would touch anything outside this repository. The exception is publishing this game to joshua.win from session 14 on, as below
- The same session has failed its checklist three times

When stopping, set the row to stopped, write what happened and the choices in `docs/morning-notes.md`, and send the owner a notification. Then carry on with any session that doesn't depend on the stopped one.

Everything else gets decided, logged and carried on, including whether heat is fun. It has an off switch, so the owner can judge it later.

## Publishing to joshua.win

Allowed from session 14, once the pipeline exists, for this game only:

- Follow the site repository's own instructions, and copy how it ships Mahjitos: a pinned commit, changed in a pull request there.
- Touch only what serves this game, and add no link to it. That's the owner's call.
- First merge the release here, then pin that merge there. Its browser tests ran on the pull request. A later note pushed straight to `main` never had them, and a commit of a branch isn't on `main` after a squash merge. The how-to is `docs/agents/the-long-count.md` in the site's repository.
- The site says that the owner merges the Mahjitos pull requests in person. That's about Mahjitos. For this game the owner's OK came when the build began (decision 65).
- Never name the game in a robots.txt. As of December 2026 the site has none, and keeps every page out of search engines with a header. The game inherits that. If either has changed, stop and ask.
- Merge the site's pull request only when its own checks pass, then open the live page and check it. "Checks" has to say success, and not skipped.
- Never rewrite the history of `main` here, because the site's pin points into it. Going back to an older version is only safe while it can read the games that a newer one has saved. Since session 16 the oldest that can is `5b71cbe`, so GitHub's Revert in the site's repository would be a mistake.

## Known limits

- **Sleep:** a closed lid stops everything, even with the computer kept awake.
- **What may start a session:** the app lets the orchestrator start one only in a turn that the owner started, or in the unbroken run of turns that finished sessions start after it. A finished background task also starts a turn, and that breaks the run. So check, merge and start the next session all in one turn, with nothing left running in the background. After session 2 this cost a wait for the owner. While Remote Control is switched on for this session it's stricter, whether or not the owner is using it: only a turn that begins with their own message may start one. That stopped the build after session 3. After sessions 11, 14, 15b and 16 a start was refused too, with Remote Control off and nothing left running. All of them came after several turns in a row that no message from the owner had begun, but after session 12 the same thing worked. So count on one click per session. Don't work around any of this. Set the row back to waiting, propose the next session as a card with its whole brief, so that one click starts it, and notify the owner. Start as many sessions as can run side by side when they answer.
- **Long silence:** the app may stop continuing the orchestrator after many automatic turns with no message from the owner. How many isn't documented. The status table is always current, so "Carry on with the build" is enough to resume.
- **Proof time:** in the pipeline the proof runs in five parts of at most 20 minutes, and a sixth job gives the verdict. The slowest part took 9½ after session 10. If one passes 15, add another part, as [development.md](development.md) says. On this computer `npm run prove:all` took 10 minutes after session 7, with nothing else running, and that's as long as one command may take here. Now that it has parts, run them one after another with `npm run prove:all -- --part 1/5` and so on, and then `npm run prove:all -- --join`.
- **Two sessions at once:** they share one computer. Tell each what the other is doing, and to repeat any timing that looks off. Whichever finishes second brings `main` into its branch and runs everything again before it's merged.
- **Usage:** when the weekly limit is nearly gone, finish the session in progress, write `docs/morning-notes.md`, and stop.
- **After a crash or restart:** trust the status table and GitHub over memory. List linked sessions before starting anything, so that no session is started twice.

## Each morning

`docs/morning-notes.md` tells the owner, in under a page: what got finished, the link to play it, what to try, what was decided without them, and anything waiting on them.
