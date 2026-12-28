# Decisions log

Calls made without the owner, for a veto. Newest first. Decisions the owner made are in [decisions.md](decisions.md).

To change one, say so in any session. The orchestrator then updates `game-design.md` and any later checklist it affects.

## Orchestrator, after session 2, 2026-12-27

| Call | Why |
|---|---|
| Sitting out a hand isn't offered when nobody else has a bet | A dealer doesn't deal to an empty table. It only comes up in Free Play, with heat on and no other players |
| A saved game also keeps the count and the cards since the shuffle | The table alone doesn't know what the player has already seen |
| Core code and money get independent reviewers, and screens and story get lighter checks | Mistakes in the odds are invisible to a player. The owner agreed to this split |

## Session 2: blackjack engine, 2026-12-27

The documents don't settle these. Each is what's usual at an American table, and all three towns share it unless it says otherwise.

| Call | Why |
|---|---|
| The dealer's first card is face up and the second is face down. With an ace or a ten showing, the dealer checks for blackjack before anyone plays | The usual American way. Nobody loses a doubled or split bet to a blackjack |
| One card is burned after every full shuffle, without being shown. Shuffling the discard tray in the middle of a round burns none | Our research describes burning for the period |
| Any two cards worth ten can be split, such as a king and a 10 | The usual rule. The chart never does it, but the player may |
| A hand that reaches 21 is finished without asking | No sensible choice is left, and it keeps the pace up |
| After a split, the first hand gets its second card and is played out before the other hand gets one | How a dealer does it, and it sets the order the cards are counted in |
| A bust hand loses at once and a blackjack is paid on its turn, before the dealer plays | As at a real table |
| Insurance costs exactly half the bet. "Even money" isn't a separate question | Insuring a blackjack comes to the same thing when blackjack pays 3 to 2 |
| A double is for exactly the first bet, not less | One less thing to explain. It only matters to a player who's short of cash |
| Bets are whole dollars | Every payout then comes out to an exact cent, 6 to 5 included |
| The cut card sits after 55% of one deck, which is 29 cards. Six decks use 75%, like four | "A bit over half" needed a number, and six decks had none. Session 4 can change both |
| When the cut card comes out, the round is finished and then the dealer shuffles | The usual rule |
| If one deck runs out in the middle of a round, the dealer shuffles the discard tray to finish it. The count then starts from the cards still on the table | As at a real table. With five players it happens about once in 50,000 rounds, by a quick simulation |
| Players sit down and leave between rounds only | Keeps a round simple. Nothing planned needs more |
| Core code can't read the clock, rename `Math` or use `globalThis`, and lint enforces it | Any of them could bring chance in by a side door. The orchestrator's review found the gap |
| The lint tests may take 30 seconds instead of 5 | One took 5.2 seconds on GitHub's slower machine and failed the pipeline by chance. What they check hasn't changed |

## Orchestrator, after session 1, 2026-12-27

| Call | Why |
|---|---|
| Session 1 merged with one box open, the live address, which was checked right after | GitHub Pages only publishes from `main`, so nothing could be there before the merge |
| `main` has no protection rule on GitHub | It would also block the plan updates that go straight to `main`. The orchestrator's own rule is what stops a red merge |
| Session 14 also tests in WebKit | iPhones use it, and the phone comes first. Everything until then is tested in Chromium |
| Sessions 2 and 8 gained a build line each, and sessions 14 and 19 name the full proof command | Things session 1 found out that later sessions need |

## Session 1: project skeleton, 2026-12-27

| Call | Why |
|---|---|
| A test that only crashes doesn't count as catching a break | A break in shared setup crashes every test near it, even empty ones. Details are in [ADR (architecture decision record) 0004](adr/0004-a-crash-is-not-a-catch.md) |
| Every test outside the core needs a break log entry, not only browser tests, and `npm run check` enforces it | The rule is that a test that has never failed doesn't count. This makes it impossible to forget |
| Code that no test covers is listed by `npm run prove`, but doesn't fail it | The agreed rule judges tests, not coverage |
| Core code can't use any package at all | Keeps it free of browser code, and quick to simulate |
| The phone window in browser tests is a phone-sized touch window in Chromium, not Safari | One browser keeps the pipeline quick. An iPhone uses a different one, so a check there is worth adding before the first release |
| TypeScript 6, although 7 is out | The lint tool doesn't support 7 yet |
| Screenshots are shown in pull requests but not kept in the repository | Nineteen sessions of images would make it slow to download |
| The page shows the game's name and says there's nothing to play yet | A blank page looks broken to anyone who finds the address |

## Planning, 2026-12-27

| Call | Why |
|---|---|
| Cash minimums for each level between the agreed town amounts | The owner set the amounts per town. These fill the steps, and session 4 tests them |
| How many other players sit at each level | Starts empty and fills to four by level 9, following "very basic to start, then more players" |
| Which aid fades at which level | Applies the agreed three steps to the agreed lesson order |
| How often count checks happen | Applies "every hand early, random later" |
| Level 1 isn't graded on count | Counting starts at level 2 |
| A true count within 1 is right until level 8 | People can only judge decks roughly at first |
| At a good count, a right bet is at least twice the smallest bet | Turns "raised at a good count" into something the game can check |
| Doubling after a split: yes in Hot Springs and Las Vegas, no in Reno | Often allowed on the Strip. Nothing was found for the other two |
| Why Earl hates Calloway: fired and blacklisted for refusing to cheat a customer | Gives the grudge a cause. The owner asked for a grudge about how he was treated |
| Pit boss names: Dub Hensley, Gus Lindqvist, Mr. Pruitt | One per town was agreed, without names |
| Calloway's man who set up the player and Lorraine is Mr. Pruitt | Uses the existing cast |
| Heat starts in Reno at level 7 instead of Las Vegas | The agreed lesson order puts managing heat in level 7, which is Reno |
| GitHub Pages is also hidden from search engines | Matches how joshua.win treats the game |
