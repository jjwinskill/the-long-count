# Decisions log

Calls made without the owner, for a veto. Newest first. Decisions the owner made are in [decisions.md](decisions.md).

To change one, say so in any session. The orchestrator then updates `game-design.md` and any later checklist it affects.

## Session 4: simulator and the game's numbers, 2026-12-28

Every number here comes from [simulation-results.md](research/simulation-results.md).

**Bets**

| Call | Why |
|---|---|
| The four-step bet table from decision 30 stays: 1, then 2 at +2, 4 at +3 and 8 at +4. **Worth a look:** 2, 4, 6, 8, 10 from +2 is slightly better | Six others were tried at four decks. That one goes broke just as often and wins $5 more per 100 hands at level 9, and $4 more at level 6. It needs 9% fewer hands until skill beats luck at four decks, and 22% fewer in Reno. The bar for a change was 10% at four decks. The four steps reach their top bet at +4 instead of +6, so there's less to keep track of. The others that win more also go broke more often. The rule for choosing was written down before the first run, and leans toward the owner's table on purpose |
| The level 5 table from decision 56 stays too | It wins $6.70 more per 100 hands than flat bets |
| On the last night, Earl's advice is to bet 16 at a true count of +5 or higher | By the bet table alone, four tries in ten last more than 200 hands. With this the middle try takes 90 instead of 159, and it still reaches the money 73% of the time instead of 76%. It's a line in a scene, not an aid or a rule. All of decision 48's amounts stay |
| The last night has no minimum number of hands to grade. It ends when the money's there, and whatever was played is graded | A level needs at least 30 graded bets, but 1 night in 11 is over sooner, and with Earl's advice 1 in 6. A perfect player would win the money and still have to go on, and could lose it again. The grades still stop gamblers: someone who bets 8 at every count gets the money 69% of the time and never passed in 40,000 nights |

**The table**

| Call | Why |
|---|---|
| The cut card stays after 55% of one deck, and 75% of six | One deck then gives 5.5 rounds to a player alone and 3 to a table of three. That's close to the usual "Rule of 6", players plus rounds make six, in [counting-math.md](research/counting-math.md) |

**Money**

| Call | Why |
|---|---|
| The minimum cash for each level stays as drafted | A careful player goes broke in about 1 visit in 360 at level 6, and never did in 100,000 visits to any other level |
| A montage pays the step from this level's minimum to the next one's for a bare pass, and twice that for top grades. In between it goes by how far each grade is from its pass mark to 100%, averaged | Easy to say on a report card, and it follows the owner's amounts. After level 6 that's $3,000 to $6,000 |
| If that isn't enough to reach the next minimum, the montage makes up the difference | Decision 47 says a pass always reaches it, and a bad night can cost $1,000 at level 6 |
| Everyone sits down on the last night with exactly $750,000. Whatever they had above $200,000 is added to what they leave with | Decision 48 fixes both amounts, and a player with top grades arrives with about $400,000 |

**The simulator**

| Call | Why |
|---|---|
| A margin of error is two standard errors, so the truth is inside it 19 times out of 20 | The usual choice, and stricter than the one in earlier sessions' quick runs |
| "Typical length" means the middle try, and the average is reported beside it | A few very long tries pull the average up. With Earl's advice both are between 30 and 200 hands. By the bet table alone only the middle try is |
| On a simulated report card, an insurance answer counts as a play | It's one of the five count-based plays. Session 8 decides it for the real one |
| The simulator's player misses each card with the same chance, and everyone else at the table plays the chart for the smallest bet | Simple enough to explain. Real mistakes come in clumps |

## Orchestrator, after session 3, 2026-12-28

| Call | Why |
|---|---|
| The true count is asked for only when dividing by the decks left changes the answer | In Reno about one deck is usually left, so the running count is nearly the true count. Asked at random, a player who never divides is right about 97% of the time |
| Levels 6 to 9 ask for something on top of the owner's pass marks: bets that were raised at good counts, and count-based plays that were made. Session 8 works out what | Most counts are bad ones, so a player who never raises is right about 81% of the time, and the mark is 85%. In a short level, luck is enough to pass |
| Sessions 4 and 5 run at the same time | Neither needs the other, and they work in different folders |

## Session 3: counting, strategy and grading, 2026-12-27

**Judging the count**

| Call | Why |
|---|---|
| Decks left means the cards still in the shoe. The dealer's face-down card has been dealt, so it isn't left, and it isn't counted until it's turned over | It's what the glossary says: decks left to deal. One card changes the answer by a fiftieth of a deck |
| The game reads decks left to the nearest half deck. Exactly halfway goes to the higher one, and less than half a deck is read as half | Two published sources use the nearest half deck, and the owner ruled out anything finer |
| When the real amount is within an eighth of a deck of halfway between two marks, both readings are right, and so is everything that follows from either | Nobody can tell 1.2 decks from 1.3 by eye. An eighth of a deck is 6 cards, and it's a judgment, not a published number |
| In the middle of a round, decks left can be judged from the shoe or from the discard tray | Most players use the tray, which doesn't have this round's cards yet. With a full table that's about a quarter of a deck |
| With half a deck or more left, the true count worked out from the exact number of cards is always right too | The truth shouldn't be marked wrong. With less than half a deck left, the exact number would need a finer reading than the game ever asks for |
| Through level 7, whole decks and half decks are both right, for bets too. From level 8 it's half decks only | The design accepts whole decks first and half decks later |
| A true count through level 7 is right if it's within 1 of the game's own, or if it follows from a fair reading in whole decks | Within 1 alone would mark one in five good readings in whole decks wrong. Adding 1 on top of those readings let a player pass without dividing at all |

**Plays**

| Call | Why |
|---|---|
| "Either answer" means the chart the game teaches, or the published chart for exactly that number of decks and that dealer. Nothing else | It covers every disagreement in our research, and only where it's real. In Reno that's one hand, a pair of 6s against a 2. In Las Vegas it's three, and in Hot Springs 13 |
| Free Play with one or two decks and a dealer who stands on soft 17 has its own published charts too | Our research didn't list them. They're now in section 3 |
| Two decks, dealer stands on soft 17, soft 18 against an ace: hit and stand are both right | The source's chart says to hit, and its text says to stand |
| Doubling on 10 or 11 only, but also after a split, splits the same pairs as ordinary doubling after a split | The second source has a chart for this mix, and that's what it shows |
| A double that isn't allowed becomes a hit, but soft 18 and 19 stand. A pair that can't be split is played as its total, and two aces are hit | This is what the published charts say to do |
| The five count-based numbers are the same at every number of decks | They're the owner's (decision 57), and the published ones for six decks. With one or two decks the exact points are a little different. Insurance is worth taking earlier, at about +1.4 and +2.4. With 16 against a 10 at exactly 0, hitting is a little better for two cards and standing for three or more, and over all of them it's a tie. Using one set cost about 2% of the win rate at one deck and nothing measurable at two |
| Count-based plays are for a hard total of any number of cards. A pair of 8s against a 10 is split first, and only stands if it can't be split | The published numbers are for the total. Splitting 8s isn't on the list, so it doesn't change |
| Insurance goes by the count alone, even for a player holding a blackjack | It's a bet on the dealer's card. The player's own cards are already in the count |
| A player who can't pay for insurance is right to turn it down | It's the only answer they have |
| Before level 8, a play that only the count makes right is graded wrong, and so is any insurance | It hasn't been taught yet, and the chart is what's being graded |

**Bets**

| Call | Why |
|---|---|
| At a good count, a player who can't afford twice the smallest bet has to bet everything they have, in whole dollars | They can't do more than that, so it's right |
| At a good count, anything between the smallest bet and twice that is wrong | The design says at least twice |
| When a shuffle is due, the next bet is graded by a count of 0 | It's dealt from a new shoe, so the old count means nothing |
| Sitting a round out isn't graded | It's a way to cool the heat, not a bet |
| A bet is on the highest step of the bet table that it reaches | Heat needs this to tell how far a bet jumped |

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
