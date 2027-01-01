# Implementation plan

The whole build, split into 19 sessions, with one more, 15b, that the owner added after the first release. One orchestrator session runs them in order, following [orchestrator.md](orchestrator.md). What to build is in [game-design.md](game-design.md); why is in [decisions.md](decisions.md) and [adr/](adr/).

**The rule:** a session is done only when every box in its checklist, and every box in the shared checklist, is checked and the orchestrator has verified it. Nothing that depends on it starts before then.

## Status

The orchestrator keeps this table current. States: waiting, building, checking, done, stopped.

| # | Session | Needs | State | Pull request |
|---|---|---|---|---|
| | **Phase 0: foundation** | | | |
| 1 | Project skeleton and test proof | | done | [#1](https://github.com/jjwinskill/the-long-count/pull/1) |
| 2 | Blackjack engine | 1 | done | [#3](https://github.com/jjwinskill/the-long-count/pull/3) |
| 3 | Counting, strategy and grading | 2 | done | [#4](https://github.com/jjwinskill/the-long-count/pull/4) |
| 4 | Simulator and the game's numbers | 3 | done | [#6](https://github.com/jjwinskill/the-long-count/pull/6) |
| | **Phase 1: prototype** | | | |
| 5 | The table | 2 | done | [#5](https://github.com/jjwinskill/the-long-count/pull/5) |
| 6 | Controls and count checks | 3, 5 | done | [#8](https://github.com/jjwinskill/the-long-count/pull/8) |
| 7 | Heat | 4, 6 | done | [#10](https://github.com/jjwinskill/the-long-count/pull/10) |
| | **Phase 2: Hot Springs and Free Play** | | | |
| 8 | Levels, money and saving | 4, 6 | done | [#11](https://github.com/jjwinskill/the-long-count/pull/11) |
| 9 | Story scenes and art kit | 1 | done | [#7](https://github.com/jjwinskill/the-long-count/pull/7) |
| 10 | Levels 1 and 2 | 8, 9 | done | [#12](https://github.com/jjwinskill/the-long-count/pull/12) |
| 11 | Levels 3 to 5 | 10 | done | [#13](https://github.com/jjwinskill/the-long-count/pull/13) |
| 12 | Free Play and settings | 7, 8 | done | [#14](https://github.com/jjwinskill/the-long-count/pull/14), [#15](https://github.com/jjwinskill/the-long-count/pull/15) |
| 13 | Sound | 5, 9 | done | [#9](https://github.com/jjwinskill/the-long-count/pull/9) |
| 14 | First release | 11, 12, 13 | done | [#16](https://github.com/jjwinskill/the-long-count/pull/16), and [joshua-win #100](https://github.com/jjwinskill/joshua-win/pull/100) |
| | **Phase 3: Reno** | | | |
| 15 | Reno and level 6 | 14 | done | [#17](https://github.com/jjwinskill/the-long-count/pull/17) |
| 15b | A livelier table | 15 | done | [#18](https://github.com/jjwinskill/the-long-count/pull/18) |
| 16 | Levels 7 and 8 | 15b | done | [#19](https://github.com/jjwinskill/the-long-count/pull/19), and [joshua-win #101](https://github.com/jjwinskill/joshua-win/pull/101) |
| | **Phase 4: Las Vegas** | | | |
| 17 | Las Vegas and level 9 | 16 | waiting | |
| 18 | The Finale | 17 | waiting | |
| 19 | Full release | 18 | waiting | |

**Side by side:** sessions 4 and 5 ran at the same time, and so did 6 and 9. Sessions 7 and 13 did too. Everything else runs one at a time.

**No planned stops:** the orchestrator runs from session 1 to session 19, and only a stop rule or a limit in [orchestrator.md](orchestrator.md) pauses it.

## Tech

| Part | Choice |
|---|---|
| Language and build | TypeScript in strict mode, Vite, npm |
| Table | PixiJS |
| Menus, lessons and scenes | React |
| Unit tests | Vitest |
| Automated breaks | Stryker, with its Vitest runner |
| Browser tests | Playwright, in a phone-sized and a desktop-sized window |
| Pipeline | GitHub Actions |
| Test version | GitHub Pages, updated on every merge to `main` |
| Release | joshua.win, the same way it ships Mahjitos: the site builds a pinned commit of this repository |

| Folder | What's in it | May import from |
|---|---|---|
| `src/engine/` | Blackjack rules, as in [ADR (architecture decision record) 0001](adr/0001-headless-engine-with-a-supplied-shoe.md) | nothing |
| `src/counting/` | Hi-Lo, true count, chart, count-based plays, bet tables | `engine` |
| `src/heat/` | Suspicion and levers | `engine`, `counting` |
| `src/progress/` | Grades, aids, levels, money, montage, saving | `engine`, `counting`, `heat` |
| `src/table/` | PixiJS table | all of the above |
| `src/story/` | Scenes, script, art kit | `progress` |
| `src/audio/` | Playback | nothing |
| `src/ui/` | React screens, both control layouts, and what joins the levels, the story and the sound | all of the above |
| `tools/` | Simulator, test proof check | `engine`, `counting`, `progress`, `heat` |

The first four folders are the **core**: no browser code, and covered by automated breaks.

## Shared checklist

Every session, on top of its own list. These boxes stay empty here, because each session's pull request carries its own checked copy:

- [ ] The feature was built, then tested, then broken on purpose, in that order
- [ ] Every new test has been seen to fail: `npm run prove` passes for core code, and every other test has an entry in `docs/break-log.md`. A browser test noticed its break three times in a row in each window, because one that looks too early only notices it now and then
- [ ] Every new or changed browser test passed a dozen times by itself in each of its windows, eight at once
- [ ] Tests that aren't about chance use mocks or a stacked shoe. Tests that are about chance use a fixed seed
- [ ] The full test run passes twice in a row with identical results
- [ ] `npm run check` passes: types, lint, formatting, unit tests, build
- [ ] The pipeline is green on the pull request
- [ ] Anything visible was looked at, in both layouts, and the screenshots are in the pull request
- [ ] The words used match `GLOSSARY.md`, and new terms were added to it
- [ ] Calls made without the owner are in `docs/decisions-log.md`
- [ ] The pull request has the plain-English report: what works now, what was broken on purpose, what caught it, and what's left
- [ ] No personal details, private paths or secrets anywhere in the change

---

## Phase 0: foundation

### Session 1: Project skeleton and test proof

**Goal:** an empty page that builds, tests, deploys and can prove its own tests.

**Build**
- The project with the tech and folders above, and lint rules that enforce the import column
- `npm run check`, `npm run e2e` and `npm run prove`
- `npm run prove`: runs Stryker with its stop-at-first-failure option turned off, reads the report, and fails if any test caught no break
- Pipeline on every pull request, and GitHub Pages on every merge
- Pull request template with the report headings, and an empty `docs/break-log.md` with its format explained

**Checklist**
- [x] The page opens from the GitHub Pages address, on a phone-sized and a desktop-sized window
- [x] `npm run prove` passes on a small sample module with useful tests
- [x] Adding a test that asserts nothing useful makes `npm run prove` fail and name that test. The proof is in the report, then the bad test is removed
- [x] The Stryker report from the Vitest runner lists every test that caught each break. If it doesn't, another way to get this was found and written up as an ADR
- [x] A forbidden import, such as `engine` importing `ui`, fails lint
- [x] A failing test blocks the pipeline, shown on a throwaway pull request that was then closed
- [x] Pages asks search engines not to list it, and there is no robots.txt

### Session 2: Blackjack engine

**Goal:** correct blackjack for every town, with no screen.

**Build**
- Cards, a shoe handed in from outside, one to five seats, betting, dealing, hit, stand, double, split, insurance, dealer play, payouts
- Rule sets for the three towns, plus the options Free Play needs, including 6 to 5
- The cut card, burn card, reshuffle, and an early shuffle that can be asked for
- Events for every card revealed, in order, so counting and replay can follow
- One definition of a card's rank, in the engine. The sample module from session 1, `src/counting/hi-lo.ts`, then uses it instead of its own

**Checklist**
- [x] A stacked-shoe test for each: blackjack, both have blackjack, bust, push, double, split, split to four hands, split aces, insurance won and lost, dealer soft 17 under both rules
- [x] Reno refuses doubles other than 10 and 11, and refuses doubling after a split
- [x] The dealer's face-down card isn't in any event or player view until it's turned over
- [x] An illegal action is refused and changes nothing
- [x] Replaying the same shoe and actions gives an identical event list
- [x] Money in equals money out over a long fixed-seed run
- [x] No use of browser code or random numbers inside `src/engine/`, enforced by lint

### Session 3: Counting, strategy and grading

**Goal:** the game knows the right count, bet and play at any moment.

**Build**
- Running count, true count, decks left at whole and half decks, rounding down
- The basic strategy chart, the five count-based plays, both bet tables
- Grading for counts, bets and plays, with "either answer is right" where rules or decks differ
- Replay data for a wrong count check

**Checklist**
- [x] The full chart matches the published one, cell by cell, with its source noted
- [x] Every disagreement between charts listed in `counting-math.md` accepts either answer
- [x] Each count-based play flips at exactly its number, tested one below, at, and one above
- [x] The face-down card isn't counted until it's turned over
- [x] Negative counts round down properly, with examples
- [x] Bets grade as in `game-design.md`, including a very large bet at a good count
- [x] A whole deck counts to 0

### Session 4: Simulator and the game's numbers

**Goal:** every number a player relies on has been checked by playing it out.

**Build**
- A simulator that runs the real engine across all processor cores, with fixed seeds. How good its player is can be set, skill by skill, because sessions 7 and 8 try out players who are missing one
- Runs for house edge, both bet tables, each town, the money climb, the montage and the last night
- `docs/research/simulation-results.md`, and updates to every **(start)** number it settles

**Checklist**
- [x] House edge from a fresh shuffle is within 0.03 percentage points of the published figures in `counting-math.md`, for 1, 2, 4 and 6 decks, over at least 100 million hands each
- [x] Reno's edge is measured, and is within 0.03 percentage points of the 0.75% that session 3 found published
- [x] The level 5 and level 6 bet tables beat flat betting, by a stated amount
- [x] The four-step table is compared with at least two alternatives at four decks, and the better one is adopted
- [x] A montage pays at least the next minimum for a bare pass, and clearly more for top grades
- [x] A player who bets right reaches the last night's money in at least two of three tries, at a typical length of 30 to 200 hands. If not, the amounts are changed until they do
- [x] A small version runs in the pipeline in under a minute and gives identical results every time. Since session 12 each study has a time limit of its own instead of one minute for them all, because slow computers in the pipeline ran out of it

## Phase 1: prototype

### Session 5: The table

**Goal:** a table that looks real and deals smoothly.

**Build**
- The wide five-seat table from the mockup in PixiJS: felt, rail, chips, cards, light, the tipped discard tray
- Animation for dealing, turning, betting, paying and clearing, driven only by engine events
- Dealing speeds from tap-to-continue to full casino speed

**Checklist**
- [x] Five hands, including a player who has split to four, fit without overlap on an 844 by 390 phone window
- [x] Every card's rank can be read at that size
- [x] The discard tray visibly grows, and its height matches the cards played
- [x] Holds 60 frames a second at full speed on this computer, with the measurement in the report
- [x] Reduce motion replaces movement with simple fades
- [x] No pixel art, and no image files that weren't made for this game

### Session 6: Controls and count checks

**Goal:** a playable blackjack game with counting help.

**Build**
- Phone and desktop layouts as in `game-design.md`
- Chip betting, all plays, card values, running count, true count, bet advice and play advice
- The table that plays by itself goes away, because now there's a player
- Count checks with the replay

**Checklist**
- [x] A browser test plays a full stacked shoe in each layout, using only that layout's controls
- [x] Desktop can be played start to finish with the keyboard alone
- [x] Phone buttons are at least 44 pixels, and none sits over a card
- [x] A count check hides every aid and starts at 0
- [x] A wrong count replays the right cards in the right order
- [x] A card is counted when it lands on the screen and never before, at every dealing speed, after skipping ahead and with reduce motion
- [x] The true count is asked for when dividing changes the answer. In simulated runs of levels 6 and 7, a player who gives the running count instead gets fewer than half of those checks right
- [x] Holding the phone upright asks the player to turn it
- [x] Each aid can be always on, on request or gone, on its own

### Session 7: Heat

**Goal:** a version of heat worth judging.

**Build**
- Suspicion, the pit boss's four stages, four levers, early shuffles, being thrown out, and the off switch
- Sitting out a hand is only offered while someone else has a bet, because nobody deals to an empty table
- The simulator plays with heat. `tools/` may then import `heat` too, so the folder table and the lint rule change with it
- The pit boss from the art kit in `src/story/art/`, if the table wants a picture of them

**Checklist**
- [x] Following the bet table one step at a time for a typical session doesn't get the player thrown out, shown by simulation
- [x] Jumping from the smallest bet to eight times it, over and over, does
- [x] Each lever changes suspicion and has its cost, tested separately
- [x] Grades are identical with heat on and off for the same shoe and actions
- [x] All four stages can be told apart with the sound off
- [x] Nothing the pit boss or a lever does gives away the count, or a card that hasn't landed
- [x] `docs/heat-notes.md` lists what to watch for when judging whether it's fun

## Phase 2: Hot Springs and Free Play

### Session 8: Levels, money and saving

**Goal:** the frame every level hangs on.

**Build**
- Level flow: lesson, table, report card, montage, next level
- True counts judged on a line of their own from level 6, on top of the owner's pass marks. A level then goes on until at least one has been asked for
- What asking for an aid costs, which nobody has decided yet
- What being thrown out, or walking away, means in the middle of a level
- An address of their own for the levels, because levels 1 to 5 have no lessons or scenes yet. The plain address stays the table to try things at until session 10
- Passing, failing and bringing an aid back; minimum cash; restarting; going broke and Earl's stakes
- Saving in the browser, with a version number so later updates don't lose progress. Core code can't reach the browser's storage, so it's handed somewhere to save. A saved table doesn't know which cards the player has seen, so the count and the cards since the shuffle are saved with it. So is anything that has happened at the table but hasn't been shown yet, and everything about the pit boss
- The simulator uses these levels and this montage, and its own copies of them are deleted

**Checklist**
- [x] Each pass mark is tested just below and just at the line
- [x] Nobody passes without the level's skill. Over 1,000 simulated tries, a player who never raises the bet passes level 6 or 7 less than 1 time in 20. So does one who never divides in level 6 or 7, and one who plays the chart alone in level 8 or 9. Before anything is added, the simulator has them at about 35%, 55% and 45%. A player who does everything right always passes. The owner's pass marks stay as they are, and something can be asked for on top
- [x] Failing one grade brings back only the aid tied to it
- [x] Going broke in any level always leads back to a playable state
- [x] Closing the tab mid-hand and coming back loses nothing that was earned, and can't be used to undo a loss, to get out of a count check, or to make the pit boss forget
- [x] Being thrown out or walking away isn't a way out of a count check, or out of a failing grade
- [x] A save from an older version still loads, and a damaged one starts fresh with a clear message
- [x] The chance of going broke on the report card matches the simulator

### Session 9: Story scenes and art kit

**Goal:** noir scenes that can be written quickly.

**Build**
- A scene player: panels, simple animation, text, a few replies, tap or key to advance, skip
- An art kit drawn in code: Earl, Lorraine, Calloway, three pit bosses, crowds, and backgrounds for each place
- Title screen and the name input. It shows before the table has loaded, so it loads its own typefaces and doesn't wait for PixiJS

**Checklist**
- [x] Every character can be recognized by silhouette alone, shown side by side in the report
- [x] Clothes suit each place
- [x] A scene plays, skips and resumes in both layouts
- [x] Any name up to 20 characters fits, including accents and emoji, and an empty one is refused kindly
- [x] A check over the whole script fails on any word that genders the player
- [x] Replies change only the lines that follow

### Session 10: Levels 1 and 2

**Goal:** the kitchen table, and the lessons that set the tone.

**Build**
- The skip test, basic strategy lessons (including splitting, doubling and insurance), the card value lesson, and both levels
- The opening scene, from the draft that session 9 left in `src/story/scenes/`
- The plain address opens the title from now on. The table to try things at keeps an address of its own
- The proof in the pipeline is split into parts that run side by side, because it took 23 of its 30 minutes for session 8

**Checklist**
- [x] Every lesson has a why, a show and a try
- [x] The first touch comes within 10 seconds, and no screen has more than two short sentences
- [x] Passing the skip test goes to level 2; failing it says kindly what to work on
- [x] Each claim in a lesson points to its source in `counting-math.md`
- [x] A fresh reader (a subagent told it knows blackjack but not counting) can explain back why low cards are +1, from the lesson alone
- [x] A browser test passes and fails each level
- [x] The scene before level 1 says the player's own name, and a test notices when it says another
- [x] The mistakes on the report card carry the number of the hand they happened in, also after the player has left a table. Today no test would notice if they didn't
- [x] Every part of the proof finishes in under 20 minutes in the pipeline, together they still cover everything that `npm run prove` does, and a test that catches nothing still fails it
- [x] No word outside the scenes gives the player a gender either: lessons, rule cards, report cards and whatever the dealer says go through the same check as the script, and so does anything added later

### Session 11: Levels 3 to 5

**Goal:** the Hot Springs act, start to ejection.

**Build**
- The club, its rule card, the slow chatty dealer, three lessons, three levels, the scenes through March 28, 1964
- The short scene for going broke, with Earl and his stake. Until now it's a plain panel

**Checklist**
- [x] The rule card appears on arrival and explains the town's rules
- [x] Aids fade exactly as in the table in `game-design.md`
- [x] The level 5 betting lesson says why a higher count is worth a bigger bet, with an amount
- [x] The ejection happens for every player, whatever they win
- [x] A browser test plays from the title screen to the end of the act
- [x] A number in a lesson that can be worked out, such as a count or a bet, is checked against the cards on the table and the game's own tables. Today a wrong sum, or "a 2 through 6 is minus 1", would pass every test
- [x] Going broke brings the short scene, and the player is back at the same table after it, also when the page was closed in between

### Session 12: Free Play and settings

**Goal:** just let people play.

**Build**
- The Free Play setup screen, its table, simple statistics, and settings for sound, motion, heat and speed
- A list of the lessons so far, to take again at any time

**Checklist**
- [x] A new visitor can be playing within three taps
- [x] Every combination of decks, seats and rules starts a game, tested in bulk, including heat with no other players
- [x] Choosing 6 to 5 shows what it costs in dollars
- [x] Free Play never changes Story progress, and a table that's closed in the middle of a hand is there again afterward, or the page says that it won't be
- [x] Heat at one deck says beforehand that following the bet table exactly draws a lot of attention there, or it's made fairer
- [x] Every lesson of a level that the player has reached can be taken again, also the ones they skipped, and nothing in the Story changes
- [x] The dealer's talk in Hot Springs can be switched off, as the pit boss can. The cards, the grades and the count checks are the same without it
- [x] A setting changed at a table, on the title or in Free Play is the same everywhere afterward, also after the page was closed
- [x] The rules of a table in Free Play are one tap away while playing, made from the rules that the engine plays by, as in the Story

### Session 13: Sound

**Goal:** real sound, properly credited.

**Build**
- Recordings for cards, chips, rooms and sparse jazz for each place, playback, and volume controls

**Checklist**
- [x] Every file is in `docs/audio-credits.md` with its source, author, license and a link, and each license page was opened and read
- [x] A check fails if an audio file has no credit
- [x] No license forbids changes or commercial use. For music that goes for the tune as well as the recording, because each has an owner of its own
- [x] Nothing plays before the player's first tap, and mute is remembered
- [x] The first screen doesn't wait for music to load
- [x] A page plays every sound by itself, so that the owner can listen to each one and judge it

### Session 14: First release

**Goal:** Hot Springs and Free Play, live.

**Build**
- Fixes from a full playthrough, the About page (with the current national gambling helpline, checked at its source because the number changed in 2026), a README with screenshots, and the release pipeline to joshua.win

**Checklist**
- [x] A full playthrough in both layouts, with every problem fixed or logged
- [x] Whoever plays on after Hot Springs in the released game comes to something that looks finished and says what's next, and never to a level without its lessons. Their saved game carries on from there once Reno is out
- [x] The full proof, `npm run prove:all`, passes on all core code
- [x] Breaks are also made in the code around the table (`src/ui/game/`) and in the levels' screens, as session 7 did. Each one that a player could notice and no test did gets a test
- [x] An automated accessibility check finds nothing serious on any screen, Free Play and the lists included, and the keys that screen readers announce have names and not symbols
- [x] The credits for the sound are on the live page, as their licenses ask
- [x] The browser tests also pass in WebKit, the engine behind Safari on an iPhone, because every earlier session tested in Chromium only
- [x] The first screen is ready in under 3 seconds on a simulated mid-range phone
- [x] Saved games made by the released version are kept in the tests, because from here on people have progress to lose. Two tabs, coming back with the Back button and a private window were tried in WebKit too
- [x] The game works when it's built for `/skill/the-long-count/` and served from there: every address, sound, credit and license
- [x] After this repository's pull request is merged, the site builds it at a pinned commit of `main` and serves it at `/skill/the-long-count/`, following the site's own instructions for Mahjitos
- [x] The live page still tells search engines not to list it, and the game isn't named in any robots.txt
- [x] The typefaces' license is on the live page beside the game, as it asks
- [x] `docs/morning-notes.md` tells the owner what to play and what to judge, starting with heat

## Phase 3: Reno

### Session 15: Reno and level 6

**Build**
- The Reno casino, its rule card, two decks, the true count lesson and level, meeting Lorraine

**Checklist**
- [x] The rule card says what changed from Hot Springs, and doubling only on 10 or 11 gets a hand to try. It says outright that a 9, and a hand with an ace, can't be doubled here, because level 1 teaches both
- [x] The lesson shows why +9 can mean two different bets
- [x] A fresh reader can work out a true count from the lesson alone
- [x] The scenes set up Lorraine's history without explaining it all
- [x] Going broke in Reno has Earl in the casino. Either he can be there in this story, or that scene changes
- [x] Saves from the first release carry on into Reno
- [x] Somebody who finished Hot Springs and lost the saved game to Safari's week can begin in Reno without playing five levels again. Nobody gets there by accident, and a game that's there is never touched by it
- [x] The warning about that week isn't shown in a game opened from the Home Screen, where it isn't true
- [x] Whoever passes level 6 comes to a page that says what's next, in words that were read again, until level 7 is finished

### Session 15b: A livelier table

Added on 2026-12-30: decisions 68 to 70.

**Goal:** less waiting, an answer at once, and a reason to come back.

**Build**
- Counting down a deck against the clock, in Earl's scene before level 4 and from the title at any time, with a best time to beat
- A word at once after a wrong play in the early levels, and a streak of right counts that feels good
- A dealer who speeds up as the counts come out right, and eases off after a slip

**Checklist: a deck against the clock**
- [x] The player turns the cards at their own speed, says the count, and sees their time and whether it was right. A wrong count shows where it slipped, as at the table
- [x] A best time can't be had by flicking through. A whole deck comes to zero, so with one card left out there are only three possible answers, and the best guess is right 38% of the time. With five it's still 20%. A robot that never counts gets a best time in at most 1 try in 20
- [x] The time to aim for traces to its source in `docs/research/counting-math.md`, which was opened and read again
- [x] Nobody needs a time, or a right answer, to go on with the Story, and nobody is told off for being slow
- [x] It works on a phone, with a keyboard alone, with a screen reader and with reduced motion
- [x] The best time is there after closing the page, a second tab can't undo it, and starting a new game doesn't delete it
- [x] Every button on the title is in sight and can be pressed on the smallest phone, 568 by 320, with a saved game and without one. Since "Begin in Reno" there's no room for one more in that column

**Checklist: an answer at once**
- [x] At levels 1 to 3 a wrong play is answered right away: what was right, and why, in two short sentences at the most. From level 4 on, plays wait for the report card, as before
- [x] It comes after the play has been graded, never where either play is right, and gives nothing away: not the count, the face-down card or a card that hasn't landed
- [x] It never covers a card or a button, holds up the hand or changes a grade
- [x] The tests before level 1 and before Reno don't get it. There nobody says which hand was wrong until the end
- [x] A streak of right counts is seen and heard, and felt without sound and with reduced motion too. It ends without a word of blame, and says nothing about an answer that hasn't been given

**Checklist: speed is the reward**
- [x] Right count checks make the dealer faster, step by step, and a wrong one eases off a step. It's never slower than the level's own speed, and never faster than full speed. Where the dealer waits for a tap, nothing changes
- [x] At level 4, somebody who counts right waits 10 seconds or less for their first decision once they're in their stride, where it's about 20 today. The whole level takes them 15 to 20 minutes, as the design says. Both were measured at real speed
- [x] The player notices why it got faster, and can keep the dealer at the level's own speed in the settings. What the settings say about the dealing speed is true again
- [x] The speed is the same after closing the page in the middle of a level. In Free Play it stays what the player picked
- [x] Reno's rule card says that the dealer goes faster there. That's still so for somebody whose dealer in Hot Springs had sped up all the way, or the card says something else

**Checklist: all three**
- [x] The simulator's players pass and fail as often as before
- [x] Every saved game from before opens and goes on, the first release's too
- [x] A test reads what's said about money in the scenes for going broke and before beginning in Reno. After session 15 the stake and the debt could be swapped in Earl's line, and the loan could be named wrong, without one noticing
- [x] Fresh players tried each of the three at real speed, on a phone and at a desktop, and said what they noticed

### Session 16: Levels 7 and 8

**Build**
- Judging the discard tray, heat in the Story, the five count-based plays, the truce, the second ejection

**Checklist**
- [x] The tray lesson accepts whole decks, then half decks, and never anything finer
- [x] The player is told before level 7 begins that it also asks for the decks left, early and late in the shoe, and that a shoe they leave only counts for what went wrong in it
- [x] How thick a deck looks in the tray traces to a source in `docs/research/`, before a lesson teaches players to judge it
- [x] The heat lesson introduces each lever by using it, and says that doubling the bet and no more is always safe and still right
- [x] Each of the five plays gets a hand where the count changes the answer
- [x] Earl says that "never take insurance" has changed, as he promised at level 1
- [x] With heat off, both levels still work and the ejection still happens
- [x] Nothing about heat sounds like the chip that lands after a right count, because that sound says something about an answer now
- [x] Somebody who counts right needs 15 to 20 minutes for level 7, and as long for level 8. Both were measured at real speed, with a dealer who speeds up and a pit boss to look at
- [x] What's said about the levers and the five plays still holds when somebody takes it for a rule. A test checks each sentence about a play against the whole chart
- [x] The settings say from which level on the pit boss is there, as nobody could get that far before
- [x] Free Play no longer says that the Story teaches the count-based plays "later". A test fails on purpose until it's changed
- [x] Lorraine said "One week" before level 6. The scene before level 7 says why she's still there
- [x] The table in her motel room doesn't say "Kitchen matches", as the one in Earl's kitchen does
- [x] Reno is released to joshua.win, and the release checks from session 14 pass again. What the released version saves is kept in the tests, as the first release's is, with a best time and a dealer held at one speed in it

## Phase 4: Las Vegas

### Session 17: Las Vegas and level 9

**Build**
- A casino on the Strip to play in, because the art kit only has the street
- The Strip, its rule card, four decks, full speed, distractions, Lorraine's signals and joining mid-shoe, the truth about who talked

**Checklist**
- [ ] The rule card says what changed from Reno, including the dealer standing on soft 17
- [ ] The signal lesson is clear enough that a fresh reader gets the count from it
- [ ] The player sits down mid-shoe at the right count, with the tray at the right height
- [ ] Distractions never cover a card or a control
- [ ] Every aid is gone
- [ ] Somebody who counts right needs 15 to 20 minutes for level 9, and as long for level 6. Both were measured at real speed. After session 16 they took about 31 and 25
- [ ] However the two get shorter, nobody gets through more often without the skill than before, on a first try or a second. Everybody who has tried to cheat at levels 7 and 8 tries these two as well
- [ ] Level 9 keeps its pass marks and lets no wrong count through, as long as the owner hasn't said otherwise. The report says what its new length does to somebody who slips once
- [ ] The scene says who really talked, and nothing before it does
- [ ] Joining in the middle of a shoe survives closing the page, leaving the table, and a second try
- [ ] Lorraine's signal can be followed without color, without sound, with reduced motion and with a screen reader
- [ ] Nothing that distracts moves with reduced motion on, and nothing in it sounds or looks like a word about an answer
- [ ] "Deal", the settings and the sound button are inside every window that isn't a phone's, also one that's higher than it's wide. Since session 6 a part of "Deal" has been outside in a window less than 850 pixels wide, and all of it in one of 720
- [ ] Tests that play one particular game still notice their breaks after levels 6 and 9 have changed. In session 16 one had gone blind that way
- [ ] No browser test fails because the pipeline's computer is slow. The one that sits down in Free Play after two taps did, and the slowest part takes up to 15 minutes
- [ ] Whoever has finished Las Vegas sees what's next, and every game saved by the release with Reno opens and goes on

### Session 18: The Finale

**Build**
- Calloway's casino, the opening montage, the last night, retries, the ending, credits

**Checklist**
- [ ] The last night needs both the money and the grades, with all four combinations tested
- [ ] A retry is quick, and changes its opening lines
- [ ] Going broke on the last night has a scene that fits it. Until now it's the ones from the Strip, with a small stake from Earl
- [ ] The simulator's success rate for the last night is confirmed again with the finished rules
- [ ] The player settles up with Earl, for any amount owed
- [ ] The ending pays off Earl's grudge, Lorraine, and the photo in the casinos' book

### Session 19: Full release

**Build**
- A complete playthrough, a balance pass, a writing pass, and the release

**Checklist**
- [ ] A complete playthrough in both layouts, from name to credits
- [ ] The Story takes about 3 hours, estimated from hand counts and dealing speed
- [ ] Every Story line was reread for tone, period and continuity
- [ ] The full proof, `npm run prove:all`, passes on all core code
- [ ] Every entry in `docs/decisions-log.md` is up to date for the owner's veto
- [ ] The page before each level says first what matters most. Before level 8 there are 13 lines under "To pass", and that's a lot to read
- [ ] The buttons at a table, and the ones that lead on, go by when a finger went down and not by when the page hears of it, as the deck against the clock does. On a phone that's stuck for a moment, the second tap of a double tap could press what has only just appeared
- [ ] The complete game is live on joshua.win, and the release checks from session 14 pass again

---

## Later

Not in this plan: a how-to-play tutorial for complete beginners, more practice drills with skill breakdowns, and other counting systems.
