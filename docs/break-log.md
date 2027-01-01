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

- **Broke:** two breaks, one at a time. In `src/story/Title.tsx`, hid the `<h1>`. Then in `src/main.tsx`, added `console.error('oops')`.
- **Saw:** failed in both windows each time. First "element(s) not found" for the heading "The Long Count", then a list of errors holding "oops" where an empty list was expected.

### `e2e/page.spec.ts` the page fits its window without scrolling

- **Broke:** in `src/story/story.css`, made the title a fifth higher than the window.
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

### `src/table/layout.test.ts` any mix of hands, in both layouts > a card's value has room of its own on the card, wherever it's shown

- **Broke:** two breaks, one at a time, in `src/table/layout.ts`. Moved the values up a little, from 0.42 to 0.38 of a card's width. Then laid the rows of a long hand as close together as before there were any values.
- **Saw:** "the value of card 0 of seat 2, hand 0 is in the way", because it lay on the rank. Then "a value is missing in seat 0, hand 0", for a hand of seven on desktop.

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

### `src/table/playback.test.ts` playing events back > it says once each time it starts to wait for a tap, and never at another pace

- **Broke:** in `src/table/playback.ts`, said so in every frame.
- **Saw:** over a thousand times 0, where 0, 1, 2 and 3 cards were expected.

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

### `src/table/between.test.ts` from one moment to the next > no total and no card value is there before the card it belongs to has landed

- **Broke:** two breaks, one at a time, in `src/table/between.ts`. Let totals change while the card is still in the air. Then drew a card's value on it from the start.
- **Saw:** "$35, 10 at 0.001": a total of 10 when the card had only just left the shoe. Then "a value at 0.001".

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

### `src/table/words.test.ts` what each card counts is said too, when that aid is on

- **Broke:** in `src/table/describe.ts`, wrote the values as plain numbers.
- **Saw:** "5 of spades (1)" and "ace of spades (-1)", where (+1) and (−1) were expected.

## Chosen situations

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

## The table in a browser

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
- **Saw:** failed in both windows: 0.3 of the dots changed between the shoe and the hand, where 0 was expected.

### `e2e/table.spec.ts` turning or resizing the window draws the layout that fits

- **Broke:** in `src/table/table-screen.ts`, stopped watching the size of the window.
- **Saw:** failed in both windows. The phone kept its layout in a desktop window, and the other way around.

## A player at the table

The first group needs no page: a stand-in plays the events back with the same timing. The breaks and the script that repeats them were made in copies of the project, one at a time.

### `src/ui/game/sitting.test.ts` the count on the screen > moves when a card lands and never before, at every pace, tapping and skipping included

- **Broke:** in `src/ui/game/sitting.ts`, counted cards as they leave the shoe.
- **Saw:** "tap, as card-dealt starts: 1 instead of 0", and the same between and after moves.

### `src/ui/game/sitting.test.ts` the count on the screen > starts again from the cards on the table when the shoe runs out in the middle of a round

- **Broke:** in `src/ui/game/sitting.ts`, let the count run on when that happened.
- **Saw:** counts such as 1, 1, 1 and 1, where the cards on the table made 2, 0, 0 and −4.

### `src/ui/game/sitting.test.ts` a replay after such a shuffle has the cards in the order they landed, not seat by seat

- **Broke:** in `src/ui/game/sitting.ts`, took the cards from the table's own list. That's how it was at first, and a reviewer noticed it.
- **Saw:** the same cards in another order, all ten times.

### `src/ui/game/sitting.test.ts` nothing on the screen depends on a card that has not landed yet

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Said which plays are allowed while the last cards are still in the air. Then showed the cash from the table instead of from the screen.
- **Saw:** two tables that looked the same so far, but with "only-on-10-or-11" on one and doubling allowed on the other. Then with different cash before the dealer's last card.

### `src/ui/game/sitting.test.ts` a sitting never gets stuck, in any town, with any number of players

- **Broke:** in `src/ui/game/sitting.ts`, never offered more chips to a player who had none.
- **Saw:** 55 hands, where more than 300 were expected.

### `src/ui/game/sitting.test.ts` what the player can do > waits until everything has landed, and then says what the rules allow

- **Broke:** in `src/ui/game/sitting.ts`, accepted a play while cards were in the air.
- **Saw:** the hand was over before the player had seen it: the next bet, where a play was expected.

### `src/ui/game/sitting.test.ts` what the player can do > covers a whole round: splitting, doubling, hitting and standing

- **Broke:** in `src/ui/game/sitting.ts`, hit when the player doubled.
- **Saw:** the first hand won $25, where $50 was expected.

### `src/ui/game/sitting.test.ts` what the player can do > includes insurance, which is only there against an ace and when it can be paid

- **Broke:** in `src/ui/game/sitting.ts`, asked for the whole bet as its cost.
- **Saw:** $25, where $12.50 was expected.

### `src/ui/game/sitting.test.ts` a bet > grows chip by chip from the smallest one, and can be taken back or made again

- **Broke:** in `src/ui/game/sitting.ts`, had each new chip replace the ones before it.
- **Saw:** $100, where $175 was expected.

### `src/ui/game/sitting.test.ts` a bet > can be everything the player has, even when no chips make that exactly

- **Broke:** in `src/ui/game/sitting.ts`, ignored a chip that's worth more than what's left.
- **Saw:** $25, where the whole $37 was expected.

### `src/ui/game/sitting.test.ts` a bet > is on the table at once, however quickly the chips come

- **Broke:** in `src/ui/game/sitting.ts`, had each chip wait for the one before it to land.
- **Saw:** nothing on the table after four quick chips, where three were expected.

### `src/ui/game/sitting.test.ts` a bet > that loses the last chip leads to more chips, and then on with the game

- **Broke:** in `src/ui/game/sitting.ts`, gave the chips but didn't go on.
- **Saw:** the player was still out of chips, with $25.

### `src/ui/game/sitting.test.ts` what goes on the report card > is graded by the cards and the count from before the move

- **Broke:** in `src/ui/game/sitting.ts`, graded a hit after the card had come.
- **Saw:** a hit on 16 against a 10 was no longer about that hand, and was graded wrong.

### `src/ui/game/sitting.test.ts` what goes on the report card > has a wrong bet, a wrong play and wrong insurance as wrong

- **Broke:** in `src/ui/game/sitting.ts`, graded the opposite answer about insurance.
- **Saw:** wrong insurance came out as right.

### `src/ui/game/sitting.test.ts` what goes on the report card > goes by the chart alone before the count has been taught

- **Broke:** in `src/ui/game/sitting.ts`, always judged plays by the count.
- **Saw:** a hit that the chart asks for was graded wrong.

### `src/ui/game/sitting.test.ts` a bet is judged by whole decks or by half decks, whichever the level goes by

- **Broke:** in `src/ui/game/sitting.ts`, always judged by half decks. The orchestrator's check found that nothing noticed.
- **Saw:** at level 6, $50 was wrong, where it was expected to be right.

### `src/ui/game/sitting.test.ts` an aid > on request is there from the moment it is asked for until the next move, and is noted once

- **Broke:** in `src/ui/game/sitting.ts`, didn't put aids away after a move.
- **Saw:** card values, both counts and the advice were all still there.

### `src/ui/game/sitting.test.ts` an aid > can be switched at the table, each on its own

- **Broke:** in `src/ui/game/sitting.ts`, ignored the change.
- **Saw:** no running count, where −1 was expected.

### `src/ui/game/sitting.test.ts` an aid > says what to bet by the bet table

- **Broke:** in `src/ui/game/sitting.ts`, advised by a count of 0.
- **Saw:** $25, where $100 was expected.

### `src/ui/game/sitting.test.ts` an aid > says when insurance is worth it, by the count of every card so far

- **Broke:** in `src/ui/game/sitting.ts`, advised by a count of 0. The orchestrator's check found that nothing noticed.
- **Saw:** no insurance advised at a true count of 6, where it was expected.

### `src/ui/game/sitting.test.ts` an aid > for plays keeps quiet about ordinary hands while only the count-based ones are taught

- **Broke:** in `src/ui/game/sitting.ts`, said nothing at all for those hands.
- **Saw:** nothing, where "by the chart" was expected.

### `src/ui/game/sitting.test.ts` a count check > opens once the hand has been cleared away, and hides everything that knows the count

- **Broke:** in `src/ui/game/sitting.ts`, left the aids on during a check.
- **Saw:** card values and both counts, where nothing was expected.

### `src/ui/game/sitting.test.ts` a count check > leaves nothing behind for a screen reader either, however late the count was asked for

- **Broke:** in `src/ui/game/sitting.ts`, only replaced the last words when there was something new to say. That's how it was at first.
- **Saw:** "Running count −2." was still there while the count was being asked for.

### `src/ui/game/sitting.test.ts` a count check > that was right goes on to the next hand, and is noted

- **Broke:** in `src/ui/game/sitting.ts`, took a second answer to the same check.
- **Saw:** two answers on the report card, where one was expected.

### `src/ui/game/sitting.test.ts` a count check > that was wrong brings back the cards of that hand, in the order they were shown

- **Broke:** in `src/ui/game/sitting.ts`, handed over the cards in reverse.
- **Saw:** a 7 first, where a 10 was expected.

### `src/ui/game/sitting.test.ts` a count check > takes away what was asked for before it, so that it is not there again afterward

- **Broke:** in `src/ui/game/sitting.ts`, kept what had been asked for.
- **Saw:** a running count of −2 after the check, where none was expected.

### `src/ui/game/sitting.test.ts` a count check > comes before the shuffle that is due, and is about the shoe that is nearly gone

- **Broke:** in `src/ui/game/sitting.ts`, didn't say that a shuffle was due.
- **Saw:** the cards had been shuffled and one burned, and nothing was asked.

### `src/ui/game/sitting.test.ts` a count check > can be turned off and on again, without forgetting what was settled

- **Broke:** in `src/ui/game/sitting.ts`, started all over when checks were turned back on.
- **Saw:** a replay from 0, where one from −2 was expected.

### `src/ui/game/sitting.test.ts` every aid on the screen is said too when there is something to decide, and no other is

- **Broke:** in `src/ui/game/sitting.ts`, read out the running count as the true count.
- **Saw:** "Running count −2. True count −2.", where −1 was expected.

### `src/ui/game/sitting.test.ts` at the slowest pace every card is said by itself, while the table waits for the next tap

- **Broke:** in `src/ui/game/sitting.ts`, said nothing while the table waits.
- **Saw:** nothing at all, where "Bet: $25." and then "You: 10." were expected.

### `src/ui/game/sitting.test.ts` how a hand came out is said at every pace, before anything else comes

- **Broke:** in `src/ui/game/sitting.ts`, kept the result for later. A reviewer found that at the slowest pace nobody ever heard it.
- **Saw:** "You win $25, 19 against 17. Place your bet." in one go, where two were expected.

### `src/ui/game/sitting.test.ts` the other players > sit beside the player first, bet, and play the chart

- **Broke:** in `src/ui/game/sitting.ts`, filled the seats from the right.
- **Saw:** someone in the first seat, where the second was expected.

### `src/ui/game/sitting.test.ts` the other players > never take insurance, whatever the player beside them does

- **Broke:** in `src/ui/game/sitting.ts`, had them take it. The orchestrator's check found that nothing noticed.
- **Saw:** $12.50 and $25 on insurance beside the player, where nothing was expected.

### `src/ui/game/spoken.test.ts` what a screen reader says > is every card in the order it lands, and never what is face down

- **Broke:** in `src/ui/game/spoken.ts`, counted the seats from 0.
- **Saw:** "Seat 1: 10.", where "Seat 2: 10." was expected.

### `src/ui/game/spoken.test.ts` what a screen reader says > says how the hand came out, with both totals where they decided it

- **Broke:** in `src/ui/game/spoken.ts`, swapped the two totals.
- **Saw:** "You win $25, 18 against 19."

### `src/ui/game/spoken.test.ts` what a screen reader says > says which hand it is about after a split, and what a double adds

- **Broke:** in `src/ui/game/spoken.ts`, counted the hands from 0.
- **Saw:** "Hand 0: Push", where "Hand 1: Push" was expected.

### `src/ui/game/spoken.test.ts` what a screen reader says > says soft for a hand that an ace keeps from busting, and what insurance paid

- **Broke:** in `src/ui/game/spoken.ts`, left out the word "soft".
- **Saw:** "You have 17."

### `src/ui/game/spoken.test.ts` what a screen reader says > says when the last hand has come, and when the count starts from the cards on the table

- **Broke:** in `src/ui/game/spoken.ts`, said nothing about the cut card.
- **Saw:** only the cards, without the last hand before the shuffle.

### `src/ui/game/spoken.test.ts` what a screen reader says > is said once

- **Broke:** in `src/ui/game/spoken.ts`, didn't forget what had been said.
- **Saw:** "Dealer: 10." twice.

### `src/ui/game/wording.test.ts` a typed count can be written in every way people write numbers

- **Broke:** in `src/ui/game/wording.ts`, only took a hyphen as a minus.
- **Saw:** −2 with a real minus wasn't a number.

### `src/ui/game/wording.test.ts` typed decks can be halves, in every way people write those

- **Broke:** in `src/ui/game/wording.ts`, didn't take a comma for a decimal point.
- **Saw:** "1,5" wasn't a number.

### `src/ui/game/wording.test.ts` answers are written with their sign, and decks in halves

- **Broke:** in `src/ui/game/wording.ts`, always wrote the whole number before a half.
- **Saw:** "0½", where "½" was expected.

### `src/ui/game/wording.test.ts` how a check came out > says the right answer, and the other one when both are fair

- **Broke:** in `src/ui/game/wording.ts`, only ever named the game's own answer.
- **Saw:** "Right. It’s 1." to a player who had said 1½.

### `src/ui/game/wording.test.ts` how a check came out > shows the division behind a true count

- **Broke:** three breaks, one at a time, in `src/ui/game/wording.ts`. Left it out. Then, in session 15, said “rounded down” where nothing was. Then never told anybody that what they gave is the running count.
- **Saw:** "It’s +3, and you said +7." and nothing more. Then “rounded down” after +6 by 2 decks. Then “you said +7”, where “+7 is the running count” was expected.

### `src/ui/game/wording.test.ts` the chips on offer start at the smallest bet, or the chip just below it

- **Broke:** in `src/ui/game/wording.ts`, started below the smallest bet even when there's a chip for it.
- **Saw:** 50 cents at a $1 table, where $1 was expected first.

### `src/ui/game/wording.test.ts` advice names both plays when both are right

- **Broke:** in `src/ui/game/wording.ts`, named only the first.
- **Saw:** "Stand", where "Stand or Hit" was expected.

### `src/ui/game/playing.test.ts` without anything in the address it is a table in Reno, dealt from another shoe each time

- **Broke:** in `src/ui/game/playing.ts`, always dealt from the same seed.
- **Saw:** the same shoe twice.

### `src/ui/game/playing.test.ts` the address can set everything about the table

- **Broke:** two breaks, one at a time, in `src/ui/game/playing.ts`. Took any number of other players. Then ignored `decks`.
- **Saw:** first 9 players, where 4 was expected. Then two decks, where one was asked for.

### `src/ui/game/playing.test.ts` a level in the address brings that level’s checks, and what it judges by

- **Broke:** in `src/ui/game/playing.ts`, brought the count-based plays in at level 6. Then lost the last night's own numbers (`>` for `>=`).
- **Saw:** "count-based plays", where "chart" was expected. Then "There's no level 10".

### `src/ui/game/playing.test.ts` the first shoe can be chosen, after the card that is burned, and the same seed deals the same

- **Broke:** two breaks, one at a time, in `src/ui/game/playing.ts`. Stacked every shoe and not only the first. Then ignored `seed`.
- **Saw:** first the chosen cards again after the shuffle. Then the same shoe for two seeds.

### `src/ui/game/sitting.test.ts` a new choice for the count checks starts from the next hand, however long the last one had to go

- **Broke:** in `src/ui/game/sitting.ts`, waited until the next check that was planned already.
- **Saw:** the next bet, where a count check was expected.

### `src/ui/game/sitting.test.ts` a button that’s pressed twice, or when it isn’t its turn, changes nothing

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Took a play while the cards were still coming. Then took a second answer to a count check.
- **Saw:** the table had changed, where nothing should have.

### `src/ui/game/wording.test.ts` an aid that goes away is named, and nothing is said when none does

- **Broke:** in `src/ui/game/wording.ts`, named only the first of two.
- **Saw:** "The running count is hidden now", where "The running count and bet advice are hidden now" was expected.

## Playing in a browser

Five times faster than for a player, except where a test moves the clock itself.

### `e2e/play.spec.ts` a whole shoe can be played with only the controls of this window

- **Broke:** three breaks, one at a time. In `src/ui/game/Game.tsx`, ignored the letters for plays. In `src/ui/game/controls.tsx`, had "Same bet" deal instead of bet. In `src/ui/game/Game.css`, left out the ring around the plays.
- **Saw:** on desktop, the first hand never ended. On the phone, there was no second bet to deal. On desktop, "no outline" where "shown" was expected. The other window passed each time.

### `e2e/play.spec.ts` buttons are big enough for a thumb, and stay off the cards

- **Broke:** two breaks, one at a time. In `src/ui/game/Spot.tsx`, made every group of buttons a tenth wider than its place. Then in `src/ui/game/Game.css` and `src/table/layout.ts`, let buttons be lower, and gave the aids and the settings less room.
- **Saw:** failed in both windows: "Add $500 to your bet. before a bet, at 844 by 390 is over the table". Then "Card values… at 667 by 375 is 49.65625 by 37".
- **Broke, since the first release:** in `src/ui/game/Spot.tsx`, had them begin where the table's layout says, which is how it was. Until then this test only asked how big they are.
- **Saw:** on the phones, twelve pairs that lie on each other at 568 by 320, such as "Hit" and "Double" by 9 pixels.

### `e2e/play.spec.ts` a count check hides every aid, starts at 0, and stays off the discard tray

- **Broke:** two breaks, one at a time. In `src/ui/game/CountCheck.tsx`, started at 1. Then in `src/ui/game/Game.tsx`, kept the running count on the screen.
- **Saw:** failed in both windows: 1, where 0 was expected. Then one aid, where none was expected.

### `e2e/play.spec.ts` a card is counted when it lands, and not while it is in the air

- **Broke:** in `src/ui/game/sitting.ts`, counted cards as they leave the shoe.
- **Saw:** failed in both windows: +1, where 0 was expected.

### `e2e/play.spec.ts` each aid can be always on, on request or gone, on its own

- **Broke:** in `src/ui/game/controls.tsx`, showed a button for an aid that's gone.
- **Saw:** failed in both windows: four aids on the screen, where none was expected.

### `e2e/play.spec.ts` the settings take effect at once, and nothing moves while they are open

- **Broke:** three breaks, one at a time, in `src/ui/game/Game.tsx`. Ignored the pace that was chosen. Then ignored the count checks that were chosen. Then kept dealing while the settings were open. The orchestrator's check found that nothing noticed any of them.
- **Saw:** failed in both windows each time. No cards after the bet, where 19 was expected. Then no count check. Then cards that had landed behind the settings.

### `e2e/play.spec.ts` everything in the settings can be reached, and it says so when there is more below

- **Broke:** five breaks, one at a time. In `src/ui/SettingsDialog.tsx`, left out "More below: sound". Then had it go nowhere. Then in `Game.css`, let the line with "Done" scroll away. Then let what has the focus end up under that line or under the one at the bottom. Then made scrolling by hand impossible.
- **Saw:** failed on the phone each time, because on a desktop it all fits. First nothing that says there's more. Then it was still there after a tap. Then "Done" couldn't be reached. Then "Mute everything" was covered. Then the end couldn't be reached.

### `e2e/play.spec.ts` what each card counts is really drawn on it

- **Broke:** in `src/table/nodes.ts`, never drew the values.
- **Saw:** failed in both windows: the pictures with and without values were the same. At first this test passed anyway, because the aids beside the table were in the picture too. They're hidden for it now.

### `e2e/play.spec.ts` a tap on a button does not reach the table under it

- **Broke:** in `src/ui/Table.tsx`, listened for taps on everything instead of the table alone.
- **Saw:** failed in both windows: a card had come, and the count was +1 where 0 was expected.

### `e2e/play.spec.ts` quick taps that were meant for another button are not taken for a play

- **Broke:** in `src/ui/game/Key.tsx`, took every tap for a press.
- **Saw:** failed in both windows: the hand had been played while the taps were still going on. An earlier version of this test passed anyway, because it tapped between two buttons and stopped too soon.

### `e2e/play.spec.ts` someone who keeps pressing Hit gets a card every time it can be had

- **Broke:** in `src/ui/game/Key.tsx`, ignored quick taps that began on the very same button too. That's how it was at first, and the reviewer who checked the others' findings noticed it.
- **Saw:** failed in both windows: 8 with two cards drawn, where 14 with four was expected.

### `e2e/play.spec.ts` a second quick tap or a stray Enter does not answer a check or skip what comes of it

- **Broke:** three breaks, one at a time, in `src/ui/game/CountCheck.tsx`. Took every tap on the button after an answer for a press. Then took any Enter for an answer. Both are how it was at first, and reviewers noticed them. Then didn't take a typed 0 for an answer, because the box already said 0. That was a mistake in the first repair.
- **Saw:** on the phone, the cards had stopped coming. On desktop, the check had been answered. Then on desktop, no cards came, because nothing had been answered. The other window passed each time.

### `e2e/play.spec.ts` Tab goes to every button, and all the way around

- **Broke:** in `src/ui/game/Game.tsx`, moved the focus back to the plays whenever nothing had it. That's how it was at first, and a reviewer noticed it.
- **Saw:** failed in both windows: a list of buttons that were never reached, starting with "Add $25 to your bet."

### `e2e/play.spec.ts` holding a phone upright asks to turn it, and the hand waits

- **Broke:** in `src/ui/game/Game.tsx`, kept dealing while the phone was upright.
- **Saw:** failed in both windows: more cards on the table than when it was turned.

### `e2e/play.spec.ts` a button explains itself when it is held or pointed at, and says why it is off

- **Broke:** two breaks, one at a time, in `src/ui/game/Key.tsx`. Took letting go of a held button for a press. Then said nothing about why a button is off.
- **Saw:** on the phone, a third card and "26 Bust", where 16 was expected. Then no text in either window. The first break was a real mistake too: this test caught it when a later change brought it in.

### `e2e/play.spec.ts` what a button says about itself is never there any longer than it is so

- **Broke:** two breaks, one at a time, in `src/ui/game/Key.tsx`. Left a note as it was when what’s true about the button had changed, as it was at first. Then did that only for a key on the keyboard that was refused.
- **Saw:** failed on desktop each time. First “Add $25 to your bet.” with everything on the table already, where “That’s all you have.” was expected. Then “Only between hands.” was still there between two hands. It passed in the phone window, where a note always went with the buttons.
- **Broke, since the first release:** in `src/ui/game/Game.tsx`, let Backspace go back a page as well. That's how it was until the tests ran in WebKit.
- **Saw:** on a desktop in WebKit, the table was gone.

### `e2e/play.spec.ts` an answer can be flicked or typed, and typing nonsense is not an answer

- **Broke:** four breaks, one at a time. In `src/ui/game/NumberStrip.tsx`, ignored that the strip had moved, and had the button for one lower go up. Then in `src/ui/game/CountCheck.tsx`, took nonsense for a 0, and took Enter for an answer before anything had been typed. That last one is how it was at first, and a reviewer noticed it.
- **Saw:** on the phone, the answer was still 0 after the strip had moved, and then −1 where −3 was expected. On desktop, no word about it both times, because the check was over.

### `e2e/play.spec.ts` decks left are answered in half decks, with the tray in sight

- **Broke:** in `src/progress/count-check.ts`, gave decks steps of one.
- **Saw:** there was no ½ to tap on the phone, and 1.5 wasn't taken for an answer on desktop.

### `e2e/play.spec.ts` everything is read out once, and only after it can be seen

- **Broke:** two breaks, one at a time. In `src/ui/Table.tsx`, had the list of what's on the table read out as well. Then in `src/ui/game/spoken.ts` and `sitting.ts`, read out what the other player bets on the next hand.
- **Saw:** first, failed in both windows: `aria-live` was there, where it shouldn't be. The last one got through 9 times out of 30 on desktop, because the test had looked before that bet. It waits for the bet now, and it heard four things every time, where three were expected.

### `e2e/play.spec.ts` a player who has lost everything can take more chips and play on

- **Broke:** in `src/ui/game/controls.tsx`, had the button do nothing.
- **Saw:** failed in both windows: "Cash $0", where "Cash $25" was expected.

## The story

Each break was made in a copy of the project, one at a time.

### `src/story/player-words.test.ts` words that would give the player a gender > are found however they’re said

- **Broke:** two breaks, one at a time, in `src/story/player-words.ts`. Took "sir" and "sire" off the list. Then stopped turning curly apostrophes into straight ones.
- **Saw:** a list of lines that got through where none was expected, starting with "Good evening, sir.", and then with "Yes, ma’am."

### `src/story/player-words.test.ts` words that would give the player a gender > aren’t found where there are none

- **Broke:** two breaks, one at a time, in `src/story/player-words.ts`. Stopped treating "Mr. Pruitt" as a name. Then took every "miss" to be a person.
- **Saw:** "mr: Mr. Pruitt would like a word." where nothing was expected, and then "miss: Don’t miss a card."

### `src/story/player-words.test.ts` words that would give the player a gender > are fine about somebody else, as long as the line says who

- **Broke:** three breaks, one at a time, in `src/story/player-words.ts`. Let any `about` cover any word. Then allowed an `about` that nothing in the line needs. Then let it excuse a "miss" that's said to the player, too.
- **Saw:** no problems, where one was expected, all three times.

### `src/story/player-words.test.ts` nothing in the story’s own screens gives the player a gender

- **Broke:** in `src/story/Title.tsx`, wrote "An old man, a deck of cards, and a grudge." under the title.
- **Saw:** "Title.tsx: man", where nothing was expected. It really happened: that was the first version of the line.

### `src/story/player-words.test.ts` every scene file is checked, without being listed anywhere

- **Broke:** in `src/story/scenes.ts`, left one file out of the search for scenes.
- **Saw:** "last-night" was missing from the list of scenes.

### `src/story/read.test.ts` a scene that’s right has nothing wrong with it

- **Broke:** in `src/story/read.ts`, no longer let a line be about Earl.
- **Saw:** a problem with step 3, where none was expected.

### `src/story/read.test.ts` a reply has nowhere to lead: it can only be followed by lines

- **Broke:** two breaks, one at a time, in `src/story/read.ts`. Stopped refusing words it doesn't know. Then let a reply be followed by more replies.
- **Saw:** the ways to lead somewhere that got through: "a jump to another scene" and four others, then "more replies".

### `src/story/read.test.ts` every word in a scene is checked, wherever it’s written

- **Broke:** two breaks, one at a time, in `src/story/read.ts`. Left out who's speaking. Then left out what a picture shows.
- **Saw:** "a voice" got through the first time and "what the picture shows" the second, where nothing should.

### `src/story/read.test.ts` a mistake is named, with where it is

- **Broke:** two breaks, one at a time, in `src/story/read.ts`. Let Lorraine drive in a kitchen. Then let any word stand in curly brackets.
- **Saw:** the mistake that wasn't named: the driving, and then `{nmae}`.

### `src/story/read.test.ts` a scene with something wrong can’t be played at all

- **Broke:** in `src/story/read.ts`, only refused a scene with ten or more problems.
- **Saw:** no error, where one was expected.

### `src/story/read.test.ts` what plays is what was checked, whatever the script does afterward

- **Broke:** two breaks, one at a time, in `src/story/read.ts`. Checked a copy of the scene but played the original. Then left the copy open to changes.
- **Saw:** first "Your deal, sir.", a line that nobody had checked. Then no error when the place was changed.

### `src/story/read.test.ts` scenes are written in the scenes folder and nowhere else

- **Broke:** in `src/story/Title.tsx`, used the shape of a scene.
- **Saw:** "story/Title.tsx", where nothing was expected.

### `src/story/reader.test.ts` a scene is read line by line, through the lines after a reply, to its end

- **Broke:** in `src/story/reader.ts`, went on to the next step after the first line of a reply.
- **Saw:** "A two." was missing from what was said.

### `src/story/reader.test.ts` in every scene, whatever is answered, everything but the lines right after it is the same

- **Broke:** in `src/story/reader.ts`, moved further ahead after the second and third replies.
- **Saw:** two lines of "The last night in Hot Springs" were missing after one reply and not after another.

### `src/story/reader.test.ts` a question waits for an answer, and only for one it has

- **Broke:** in `src/story/reader.ts`, gave the first reply whenever somebody went on.
- **Saw:** a bookmark after the first reply, where the question was expected.

### `src/story/reader.test.ts` a bookmark kept as text picks up at the same line, from every line there is

- **Broke:** in `src/story/reader.ts`, forgot which reply had been given.
- **Saw:** the same place without its reply, in the second picture of "The last night in Hot Springs".

### `src/story/reader.test.ts` a damaged bookmark goes back only as far as it has to

- **Broke:** in `src/story/reader.ts`, didn't check that a step exists.
- **Saw:** step 4 of a picture that has one, where step 0 was expected.

### `src/story/name.test.ts` letters are counted as a person counts them

- **Broke:** two breaks, one at a time, in `src/story/name.ts`. Counted characters one by one. Then counted any chain of consonants as one letter.
- **Saw:** 4 letters in "Zoë" where 3 were expected, and 1 in a Hindi chain of 101.

### `src/story/name.test.ts` twenty letters are fine, and twenty-one aren’t, whatever they’re made of

- **Broke:** in `src/story/name.ts`, measured the name as a computer does.
- **Saw:** twenty of "é", typed as two characters each, were refused.

### `src/story/name.test.ts` a name with nothing in it to read is refused

- **Broke:** in `src/story/name.ts`, only refused an empty name.
- **Saw:** a list of the names that got through: spaces, joiners, marks with no letter and the rest.

### `src/story/name.test.ts` ordinary and unusual names are kept as they were typed

- **Broke:** in `src/story/name.ts`, took out everything that isn't a letter or a number.
- **Saw:** "🎰" and others came back empty.

### `src/story/name.test.ts` a name is tidied: spaces, hidden characters, and piles of marks

- **Broke:** two breaks, one at a time, in `src/story/name.ts`. Kept every accent. Then kept characters that can't be seen.
- **Saw:** a Z under 40 marks where 4 were expected, and then a hidden character inside "Anna".

### `src/story/name.test.ts` a refusal says what to do about it

- **Broke:** in `src/story/name.ts`, only said that the name is too long.
- **Saw:** "That’s too long.", where "23 letters" was expected.

### `src/story/art/art.test.ts` everybody can be drawn in every pose, with a face where the camera looks for it

- **Broke:** in `src/story/art/people/gus.ts`, put the face of one pose half a person too low.
- **Saw:** "gus, lean: face", where nothing was expected.

### `src/story/art/art.test.ts` the crowd is dressed for where it is, and there are tourists everywhere

- **Broke:** in `src/story/art/places/strip.tsx`, turned the tourist into a ranch hand.
- **Saw:** no tourist on the Las Vegas Strip, where one was expected.

### `e2e/story.spec.ts` a scene plays from its first line to its last

- **Broke:** in `src/story/reader.ts`, ended the scene with its first picture.
- **Saw:** failed in both windows: only the narrator's two lines were heard, and "Earl Tackett: Casey. That’s what you’re going with?" wasn't.

### `e2e/story.spec.ts` a scene can be skipped whole

- **Broke:** two breaks, one at a time, in `src/story/ScenePlayer.tsx`. Let the first Escape skip. Then made Skip and Escape go on by one line.
- **Saw:** first failed on desktop, where nothing asked for a second press. Then failed in both windows: the list of scenes never came up.

### `e2e/story.spec.ts` a scene that’s left is picked up again at the same line

- **Broke:** in `src/story/ScenePlayer.tsx`, stopped handing out the bookmark.
- **Saw:** failed in both windows: after opening the page again it was back at the question.

### `e2e/story.spec.ts` the second half of a double tap never skips a line

- **Broke:** in `src/story/ScenePlayer.tsx`, let a line take a press at once, by changing `LINE_SETTLES` from 420 to 0.
- **Saw:** failed in both windows: the line after "Mind the chair" was up.

### `e2e/story.spec.ts` a tap meant for the line before never picks a reply

- **Broke:** in `src/story/ScenePlayer.tsx`, let replies take a press at once, by changing `REPLIES_SETTLE` from 750 to 0.
- **Saw:** failed in both windows: the replies were gone, because one had been picked.

### `e2e/story.spec.ts` a key held down reads one line, and never picks a reply

- **Broke:** in `src/story/ScenePlayer.tsx`, treated every repeat of a held key as a press.
- **Saw:** failed in both windows: the replies were up, one line too far.

### `e2e/story.spec.ts` on a desktop, the keyboard is enough, and it’s always clear where it is

- **Broke:** two breaks, one at a time. In `src/story/ScenePlayer.tsx`, left the keyboard where it was when a new line came. Then in `src/story/story.css`, took away the outline.
- **Saw:** failed on desktop both times: nothing showed where the keyboard was. On the phone the test asks for the opposite, and passed.

### `e2e/story.spec.ts` a screen reader gets every line, who says it, and what the picture shows

- **Broke:** two breaks, one at a time, in `src/story/ScenePlayer.tsx`. Left out who says the line. Then described only what people do at first.
- **Saw:** failed in both windows both times: "Evening, Casey." with no name before it, and then no "Dub Hensley points at the door."

### `e2e/story.spec.ts` any name fits in every line it’s in, and nothing else is pushed off the screen

- **Broke:** two breaks, one at a time. In `src/story/Words.tsx`, never made a line smaller. Then in `src/story/story.css`, never let a name break.
- **Saw:** twenty wide dashes ran out of their box on desktop the first time. Twenty W's ran off sideways on the phone the second.

### `e2e/story.spec.ts` a name is typed once, refused kindly when it’s empty, and shown as plain text

- **Broke:** in `src/story/NameScreen.tsx`, accepted whatever was typed.
- **Saw:** failed in both windows: the refusal never came.

### `e2e/story.spec.ts` the title opens without waiting for the table, or fetching any of it

- **Broke:** two breaks, one at a time. In `src/main.tsx`, imported the table's page at the top. Then in `src/ui/levels/LevelsPage.tsx`, fetched the table together with the game.
- **Saw:** both times failed in both windows: PixiJS was among the scripts, where it wasn't expected. The second time only at the plain address.

### `e2e/story.spec.ts` with reduce motion on, or asked for by the computer, nothing moves

- **Broke:** two breaks, one at a time. In `src/story/Picture.css`, let the lamp sway whatever the setting. Then in `src/story/motion.ts`, ignored the computer's setting.
- **Saw:** failed in both windows: "sway" in a list that should be empty, first with the game's setting and then with the computer's.

### `e2e/story.spec.ts` buttons are big enough for a thumb, on the screen, and apart

- **Broke:** in `src/story/story.css`, made buttons 30 pixels high.
- **Saw:** failed in both windows: 30 where at least 44 was expected.

### `e2e/story.spec.ts` nothing ever covers a face

- **Broke:** in `src/story/Picture.tsx`, aimed the camera lower.
- **Saw:** failed on the phone, naming Earl and Lorraine in three pictures.

### `e2e/story.spec.ts` a phone held upright is asked to turn

- **Broke:** two breaks, one at a time. In `src/story/story.css`, left the scene showing behind the request. Then in `src/story/ScenePlayer.tsx`, let taps on the request through.
- **Saw:** failed on the phone both times: the line was visible, where it should be hidden, and then the scene was four lines further on.

### `e2e/story.spec.ts` a click with no press before it counts, because it’s all some screen readers send

- **Broke:** in `src/story/ScenePlayer.tsx`, only took a click after a press it had seen.
- **Saw:** failed in both windows: the replies never came up.

### `e2e/story.spec.ts` everybody, everywhere and every scene can be opened from the list

- **Broke:** in `src/story/Gallery.tsx`, misspelled the page of places.
- **Saw:** failed in both windows: nothing was drawn there.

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

### `tools/simulator/game.test.ts` decks left are judged by the marks a player goes by, and never less than the lowest

- **Broke:** in `tools/simulator/player.ts`, had a player who never divides judge in whole decks. Then had a player who takes every shoe for one deck look at the tray.
- **Saw:** 2, 1, 1 and 1 deck for that player, where 2, 1½, 1 and ½ were expected. Then 2, 1½, 1 and ½ for somebody who should have said 1 each time.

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

- **Broke:** two breaks, one at a time, in `src/progress/count-check.ts`, where session 6 moved this. Let one off through at every level. Then at none.
- **Saw:** all of them let through at level 8 or 9, where less than 0.3 was expected. Then only 0.22 at level 6, where all of them should be.

### `tools/simulator/game.test.ts` count checks > come before the shuffle, and a wrong answer is put right by the replay

- **Broke:** two breaks, one at a time, in `tools/simulator/grades.ts`. Never asked just before a shuffle. Then let the player carry on from the wrong count.
- **Saw:** at level 5, 168 checks before 334 shuffles. Then 456 times a wrong count after a check, where 0 was expected.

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

### `tools/simulator/crew.test.ts` spreading work over the processor cores > gives the results in the order they were asked for, whoever finishes first

- **Broke:** in `tools/simulator/crew.ts`, returned the results in the order they came in.
- **Saw:** with three workers, the longest task's results came last instead of first.

### `tools/simulator/crew.test.ts` spreading work over the processor cores > says so when something goes wrong, instead of waiting forever

- **Broke:** in `tools/simulator/crew.ts`, ignored a worker's error.
- **Saw:** the test waited until its time ran out.

### `tools/simulator/crew.test.ts` spreading work over the processor cores > cuts tries into pieces without changing any of them

- **Broke:** three breaks, one at a time. In `tools/simulator/study.ts`, gave each piece a seed by its own number instead of its first try's. Then in `tools/simulator/tasks.ts`, gave every graded visit in a piece the same seed, and then every climb.
- **Saw:** many tries lasted another number of rounds. Then report cards, and then amounts of cash, that repeated the ones before them.

### `tools/simulator/studies.test.ts` the small version of every study > gives the same numbers on every computer: $name

- **Broke:** 24 breaks, one at a time. In each study's own file in `tools/simulator/studies/`, changed its seed by 100, such as from 3 to 103 for `towns`.
- **Saw:** that study's own test failed each time, for all 24. In `towns`, the player's edge in Hot Springs by the chart alone was -0.40 ± 2.14%, where -2.37 ± 2.44% was expected. A margin alone is enough: in `six-to-five` the first difference was 1.386 ± 0.089, where 1.386 ± 0.094 was expected.

### `tools/simulator/studies.test.ts` the small version of every study > is written down once, in the order of the studies, with nothing else around it

- **Broke:** three breaks, one at a time. In `tools/simulator/small-results.md`, misspelled a study's name. Then in `tools/simulator/studies.ts`, swapped two studies, and then left one out.
- **Saw:** "## count" where "## counts" was expected, then "towns" before "one-chart", and then a heading in the file that belongs to no study.

### `tools/simulator/studies.test.ts` the small version of every study > is dealt cards that no other study gets

- **Broke:** in `tools/simulator/studies/climb.ts`, gave two studies the same seed.
- **Saw:** 13 different seeds, where 14 was expected.

### `tools/simulator/studies.test.ts` the full version of every study > stays with its own seeds, and has a place on the page with the same headings

- **Broke:** five breaks, one at a time. In `tools/simulator/studies/climb.ts`, played 200,000 climbs. In `bet-tables.ts`, stopped at 1,000 hands in a full run. In `tools/simulator/study.ts`, put the studies' seeds only 100 apart. On the page of results, removed the end marker of `towns`. In `heat.ts`, played 1,010,000 visits.
- **Saw:** 200,000 climbs, where 100,000 is the most that keeps the levels' seeds apart. A heading that said "in 1,000 hands", where the page says 10,000. Seeds outside the first study's own. Then the headings of every later study under `towns`. Then "expected [ 'heat', true, false ]", because the last visits would have had the next study's seeds.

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

### `tools/simulator/game.test.ts` many report cards > are each judged by themselves, and not by the average of them all

- **Broke:** two breaks, one at a time, in `tools/simulator/grades.ts`. Counted all of them as passed when the first one was. Then judged "the three grades alone" with the skill lines as well.
- **Saw:** first, 3 passed where 2 was expected. Then 0 passed on their grades, where 1 was expected.

### `tools/simulator/going-broke.test.ts` the report card’s chance of going broke is what happens in the simulator, within 3 points

- **Broke:** two breaks, one at a time, in `src/progress/going-broke.ts`. Began every visit at the best count instead of at 0. Then began with four fifths of the player's cash.
- **Saw:** first, no card said less than 8.8%, where at least one under 8% was expected. Then one was 11 points off, where less than 3 was expected.

### `tools/simulator/going-broke.test.ts` somebody who bets as they’re taught hardly ever goes broke, and the card says so too

- **Broke:** in `src/progress/going-broke.ts`, took every bet for four times what it was.
- **Saw:** the card said 37%, where less than 0.7% was expected.

### `tools/simulator/going-broke.test.ts` one evening’s card is close to it too, whatever counts came up

- **Broke:** in `src/progress/going-broke.ts`, took the bet at a count of +1 for the bet at every count above it.
- **Saw:** 28 points off, where less than 9 was expected.

### `tools/simulator/levels.test.ts` the levels are played where, against whom and how fast the design says

- **Broke:** four breaks, one at a time, in `src/progress/levels.ts`. Took a player away from level 7. Slowed level 8 down to medium. Moved level 9 to Reno. Then left the pit boss out of level 8.
- **Saw:** each time, the row of that level in the design didn't match: 3 players and not 2, "Brisk", "Las Vegas Strip", and a pit boss from level 7 on.

### `tools/simulator/levels.test.ts` the levels last as long as the design says

- **Broke:** two breaks, one at a time, in `src/progress/levels.ts`. Made the later levels 50 hands long. Then asked for only 5 count checks.
- **Saw:** 50, where 60 was expected, four times. Then 5 where 10 was expected.

### `tools/simulator/levels.test.ts` the levels take each aid away when the design says

- **Broke:** two breaks, one at a time, in `src/progress/levels.ts`. Left the running count on the table all through level 3. Then took the bet advice away from level 7.
- **Saw:** "always" where the design has "Always, then request", and "gone" where it has "Request".

### `tools/simulator/levels.test.ts` the levels are passed at the marks in the design

- **Broke:** in `src/progress/levels.ts`, passed level 9 with 90% of the counts right.
- **Saw:** 0.9, where the design has 95%.

### `tools/simulator/levels.test.ts` the levels ask for the count as often as the design says

- **Broke:** in `src/progress/levels.ts`, asked after 1 hand in 4 at level 6.
- **Saw:** 4, where the design has 3.

### `tools/simulator/levels.test.ts` the levels have the bets, the cash and the montages of the design

- **Broke:** two breaks, one at a time, in `src/progress/levels.ts`. Raised level 8's minimum cash to $12,000. Then started the last night with $700,000.
- **Saw:** first, the montage after level 7 paid $7,000 to $14,000, where the design has $5,000 to $10,000. Then $700,000, where it has $750,000.

### `tools/simulator/levels.test.ts` the report card’s chance of going broke uses the numbers that were measured

- **Broke:** two breaks, one at a time, in `src/progress/count-facts.ts`. Swapped two digits of one share. Then lost the minus sign of one edge.
- **Saw:** 4.71 where the results page has 4.17, and 1.54 where it has −1.54.

## The sound

The first group needs no browser. Each break was made in a copy of the project, one at a time.

### `src/audio/sound.test.ts` before and after the first tap > nothing is opened and nothing plays until the player taps something

- **Broke:** in `src/audio/sound.ts`, opened the audio without waiting for a tap, by dropping `this.#woken &&` from `#settle`.
- **Saw:** "expected 1 to be +0": the browser's audio was opened once before the tap.

### `src/audio/sound.test.ts` before and after the first tap > nothing is fetched before the first screen is up, and then the small sounds come first

- **Broke:** two breaks, one at a time, in `src/audio/sound.ts`, dropped `this.#asked &&` from `#settle`, then stopped the room from waiting for the small sounds in `#loadSmall` and `#arrive`.
- **Saw:** first the 34 small files where none were expected. Then "room-reno" in the list while one small file was still on its way. At first the second break wasn't caught, because the stand-in for the browser had every file at once. It can now be told that one is slow.

### `src/audio/sound.test.ts` before and after the first tap > somebody who has muted the game downloads none of it, until they want to hear it

- **Broke:** in `src/audio/sound.ts`, fetched everything even when muted, by dropping `&& !this.#volumes.muted` from `#settle`.
- **Saw:** the 34 small files where none were expected.

### `src/audio/sound.test.ts` a browser with no audio at all is silent, and isn’t asked again

- **Broke:** in `src/audio/sound.ts`, opened the audio without allowing for a refusal.
- **Saw:** "NotSupportedError: No audio device", on the first tap.

### `src/audio/sound.test.ts` a sound at the table > is never the same recording twice in a row, or quite the same speed

- **Broke:** in `src/audio/sound.ts`, picked from all the recordings, and not only from the others.
- **Saw:** "card-lands-4" and three more that came right after themselves. It wasn't caught at first, because chance in the test went around in a circle that never picked one twice.

### `src/audio/sound.test.ts` a sound at the table > comes from the side it’s asked to, and softer from further away

- **Broke:** three breaks, one at a time, in `src/audio/sound.ts`. Swapped left and right. Then only moved what's on the right. Then ignored how loud a sound was asked to be.
- **Saw:** first −0.44 where 0.44 was expected. Then 0 for both seats on the left. Then "expected 0.56 to be less than 0.34".

### `src/audio/sound.test.ts` a sound at the table > that can’t play right now is left out, and never comes later

- **Broke:** two breaks, one at a time, in `src/audio/sound.ts`, let `play` go ahead whatever was muted or on hold, then also when the audio wasn't running.
- **Saw:** a list where none was expected, starting with "while it’s muted" and "after it was muted".

### `src/audio/sound.test.ts` a sound at the table > that’s due while everything is coming back is still heard, but never late

- **Broke:** three breaks, one at a time, in `src/audio/sound.ts`, left out whatever comes before the browser is ready again, then played it however late that is, then ignored that it had been cut short in the meantime.
- **Saw:** no sound where one was expected, then one where none was expected, twice. The first was a real mistake that a reviewer found: back from another tab, the first card landed without a snap.

### `src/audio/sound.test.ts` a sound at the table > that’s over is forgotten, even when it’s cut short after that

- **Broke:** in `src/audio/sound.ts`, let a sound that's over be told to stop.
- **Saw:** a stop after 0.03 seconds, where none was expected. In a long game without a pause they would have piled up.

### `src/audio/sound.test.ts` a sound at the table > that comes many times in one moment is one sound

- **Broke:** in `src/audio/sound.ts`, let `play` start a sound however soon after the last one of its kind.
- **Saw:** 10 sounds where one was expected. A page that had been stuck for a moment used to play all of them at once.

### `src/audio/sound.test.ts` a sound at the table > that’s cut off by a pause doesn’t finish after it

- **Broke:** in `src/audio/sound.ts`, didn't cut what was still playing when everything goes quiet.
- **Saw:** the chips had no end, where 0.1 seconds was expected. It wasn't caught at first, because the test asked only whether they could still be heard at the very end, when they were over anyway.

### `src/audio/sound.test.ts` a sound at the table > that never comes holds up nothing but itself

- **Broke:** in `src/audio/sound.ts`, waited for every small sound for as long as it takes.
- **Saw:** no "music-reno" after "card-lands": one stuck file kept the music away for good.

### `src/audio/sound.test.ts` a sound at the table > that’s cut short the moment it starts doesn’t get loud first

- **Broke:** in `src/audio/sound.ts`, forgot what was set at this very moment, by changing `now + 0.001` in `ramp` to `now`.
- **Saw:** "expected 1 to be less than or equal to 0.35". It was a real mistake, found by reading and then measured in Chromium: the sound began at full volume.

### `src/audio/sound.test.ts` a sound at the table > that didn’t load is silence, and the others still play

- **Broke:** in `src/audio/sound.ts`, let `play` pick a recording that isn't there.
- **Saw:** three times "undefined" where "chip-lands-3" was expected twice.

### `src/audio/sound.test.ts` a place > gives way to the next one, and carries on where it’s the same

- **Broke:** in `src/audio/sound.ts`, left the old room on when another came.
- **Saw:** "room-kitchen" was still on beside "room-club".

### `src/audio/sound.test.ts` a place > that’s left while nothing can be heard doesn’t come back to say goodbye

- **Broke:** two breaks, one at a time, in `src/audio/sound.ts`, let a room take its usual time to go, whether or not it can be heard, then forgot about the ones that were on their way out when it went quiet.
- **Saw:** "expected 2.5 to be less than 0.05" each time: the old room had two and a half seconds left, and unmuting would have brought them back.

### `src/audio/sound.test.ts` a place > that somebody goes through while it’s muted isn’t downloaded, and the last one is there after

- **Broke:** in `src/audio/sound.ts`, fetched a place's room even when muted.
- **Saw:** "room-reno" in the list of downloads, where only the 34 small files and the room from before were expected.

### `src/audio/sound.test.ts` a place > that hasn’t changed leaves the band its rest

- **Broke:** in `src/audio/sound.ts`, let every message about the place set off the music, even when it's the same place.
- **Saw:** a second "music-kitchen" right after the first.

### `src/audio/sound.test.ts` a place > that’s left before its room has loaded is never heard

- **Broke:** in `src/audio/sound.ts`, dropped the check that we're still in the same place once a room has loaded.
- **Saw:** "room-club" after "room-reno". It wasn't caught until the test had a slow file.

### `src/audio/sound.test.ts` a place > has a room that goes around where the list says

- **Broke:** in `src/audio/sound.ts`, ended the loop a tenth of a second early, at `loop` where it says `LEAD + loop`.
- **Saw:** "expected 22.9 to be close to 23".

### `src/audio/sound.test.ts` a place > has music that comes, goes, and leaves a long rest before it comes again

- **Broke:** in `src/audio/sound.ts`, let the next tune follow after three seconds.
- **Saw:** two tunes where one was expected.

### `src/audio/sound.test.ts` a place > starts no music while everything is on hold

- **Broke:** in `src/audio/sound.ts`, played the next tune without asking whether it could be heard.
- **Saw:** "music-reno" where only the room was expected.

### `src/audio/sound.test.ts` going quiet > stops everything where it is, and carries on from there

- **Broke:** in `src/audio/sound.ts`, only turned it down, without stopping it.
- **Saw:** "expected 'running' to be 'suspended'".

### `src/audio/sound.test.ts` going quiet > a new volume can be heard behind the settings for a moment, and only that kind

- **Broke:** two breaks, one at a time, in `src/audio/sound.ts`, let every kind be heard, then let a sample play for somebody who has muted it or is in another tab.
- **Saw:** first a volume of 0.056 for a kind that should have been at 0, then four sounds where three were expected. The second was a real mistake that this test found.

### `src/audio/sound.test.ts` going quiet > a sample ends when the settings close, whatever else is on hold

- **Broke:** in `src/audio/sound.ts`, ignored the message that the settings have closed.
- **Saw:** a volume of 0.078 where 0 was expected.

### `src/audio/sound.test.ts` going quiet > moving a volume gives a few chips and not a hail of them

- **Broke:** three breaks, one at a time, in `src/audio/sound.ts`, played a chip for every step of the slider, then none for the last step of a quick move, then one after the settings had closed.
- **Saw:** "expected 5 to be less than 4". Then the last chip came at 0.06 seconds, where it should have been after 0.27, when the slider stopped. Then two chips where one was expected. The second was a real mistake that a reviewer found.

### `src/audio/sound.test.ts` going quiet > unmuting in the settings is enough to hear what’s set there

- **Broke:** in `src/audio/sound.ts`, played the sample without waiting for the small sounds.
- **Saw:** no chip where one was expected. It wasn't caught at first, because the stand-in for the browser had every file at once. In the test they now take a moment, as they do for a player.

### `src/audio/sound.test.ts` going quiet > each kind has a volume of its own

- **Broke:** in `src/audio/sound.ts`, gave every kind the table's volume.
- **Saw:** 0.056 for a kind that was turned off, where 0 was expected.

### `src/audio/volumes.test.ts` what the player has set > is there again next time

- **Broke:** in `src/audio/sound.ts`, dropped `keepVolumes` from `set`.
- **Saw:** the usual volumes, not muted, where the ones that were set were expected.

### `src/audio/volumes.test.ts` what the player has set > follows a change made somewhere else, such as another tab

- **Broke:** in `src/audio/sound.ts`, let `readAgain` do nothing.
- **Saw:** `muted: false` where `muted: true` was expected.

### `src/audio/volumes.test.ts` what the player has set > is as usual wherever what was kept makes no sense

- **Broke:** in `src/audio/volumes.ts`, took any number for a volume.
- **Saw:** 11 for the table and −1 for the room, where 7 was expected.

### `src/audio/volumes.test.ts` what the player has set > can be changed where the browser keeps nothing

- **Broke:** in `src/audio/volumes.ts`, let `keepVolumes` fail when storage does.
- **Saw:** "QuotaExceededError: The quota has been exceeded."

### `src/audio/volumes.test.ts` what the player has set > is kept apart from the game itself

- **Broke:** in `src/audio/volumes.ts`, kept the volumes as `the-long-count`.
- **Saw:** one name in storage where two were expected: the saved game was overwritten.

### `src/audio/recordings.test.ts` the list of recordings > has nothing on it that isn’t there, and nothing twice

- **Broke:** in `src/audio/recordings.ts`, wrote `riffle-5` for `riffle-4`.
- **Saw:** "riffle-5" where nothing was expected.

### `src/audio/recordings.test.ts` the list of recordings > has no room that goes around for longer than it lasts

- **Broke:** in `src/audio/recordings.ts`, let Reno go around after 25 seconds and not 23.
- **Saw:** "room-reno has -1.46 s over".

### `src/audio/recordings.test.ts` the list of recordings > is a few megabytes in all, with small sounds that are really small

- **Broke:** in `src/audio/recordings.ts`, gave a landing card the music from Reno.
- **Saw:** "expected 593606 to be less than 500000".

### `src/main.test.ts` every place in a scene has a line for what’s heard there, even if that’s nothing

- **Broke:** in `src/audio/recordings.ts`, removed the line for the alley.
- **Saw:** "alley" where nothing was expected.

### `src/ui/table-sounds.test.ts` the table’s sounds > a card slides when it leaves the shoe, and snaps when it lands

- **Broke:** in `src/ui/table-sounds.ts`, left out the snap of the face-down card.
- **Saw:** seven sounds where eight were expected.

### `src/ui/table-sounds.test.ts` the table’s sounds > skipping ahead makes one sound, and not one for every card

- **Broke:** in `src/ui/table-sounds.ts`, played every event right away.
- **Saw:** 40 sounds where one was expected.

### `src/ui/table-sounds.test.ts` the table’s sounds > a card that’s made to land early stops sliding

- **Broke:** in `src/ui/table-sounds.ts`, didn't stop what was in the air.
- **Saw:** a slide that was never cut, where "cut: 100" was expected.

### `src/ui/table-sounds.test.ts` the table’s sounds > a shuffle has two riffles, and they go by the picture

- **Broke:** two breaks, one at a time, in `src/ui/table-sounds.ts`, left the riffles out, then played them too early in the picture.
- **Saw:** first only "deck down" where two riffles were expected before it. Then "expected 0.15 to be close to 0.28", which is how far the picture was.

### `src/ui/table-sounds.test.ts` the table’s sounds > chips are heard when they land, and not when none move

- **Broke:** in `src/ui/table-sounds.ts`, paid out chips for a push.
- **Saw:** "chips spill" where nothing was expected.

### `src/ui/table-sounds.test.ts` the table’s sounds > everything that moves is heard, and each thing in its own way

- **Broke:** three breaks, one at a time, in `src/ui/table-sounds.ts`. Left out the cut card, then the cards that go back into the shoe in the middle of a round, then the dealer sweeping up.
- **Saw:** nothing where a sound was expected, each time.

### `src/ui/table-sounds.test.ts` the table’s sounds > each seat is heard from the side it’s on, and further away than the player’s own

- **Broke:** three breaks, one at a time, in `src/ui/table-sounds.ts`. Swapped left and right. Then put every seat all the way to its side. Then made each as loud as the player's own.
- **Saw:** first the two seats on the right were heard from the left. Then "expected 9.09 to be less than 0.6". Then "expected 1 to be less than 1".

### `src/ui/table-sounds.test.ts` sound gives nothing away > it’s the same for every card, whoever gets it

- **Broke:** in `src/ui/table-sounds.ts`, made an ace land a little louder.
- **Saw:** "card-dealt: expected 2 to be 1": two kinds of landing.

### `src/ui/table-sounds.test.ts` sound gives nothing away > a card that’s face down sounds like any other

- **Broke:** in `src/ui/table-sounds.ts`, left out the snap of the face-down card.
- **Saw:** no "card lands" where there was one for the other card.

### `src/ui/table-sounds.test.ts` sound gives nothing away > looking for blackjack is silent, and winning sounds like losing

- **Broke:** in `src/ui/table-sounds.ts`, gave a loss another sound than a win.
- **Saw:** "expected 2 to be 1": two kinds of result.

### `tools/sound-credits/credits.test.ts` the credits for the recordings > are read from the tables on the page

- **Broke:** in `tools/sound-credits/credits.ts`, left the last one out of a run of recordings.
- **Saw:** no "card-3" where it was expected.

### `tools/sound-credits/credits.test.ts` the credits for the recordings > have to cover every recording, and nothing that isn’t there

- **Broke:** in `tools/sound-credits/credits.ts`, let a recording go without a credit.
- **Saw:** nothing where "chip-2 has no credit." was expected.

### `tools/sound-credits/credits.test.ts` the credits for the recordings > have to say who, where from, on what terms, and what was changed

- **Broke:** in `tools/sound-credits/credits.ts`, didn't ask for an author.
- **Saw:** "author: expected [] to have a length of 1".

### `tools/sound-credits/credits.test.ts` the credits for the recordings > can’t have a license that forbids changing or selling the game

- **Broke:** in `tools/sound-credits/credits.ts`, let any license that begins with `by` through.
- **Saw:** "by-nc/3.0", "by-nd/4.0" and three more where none were expected.

### `tools/sound-credits/credits.test.ts` a plain MP3 > has nothing in it but sound

- **Broke:** in `tools/sound-credits/mp3.ts`, turned the check for sound around.
- **Saw:** "expected true to be false".

### `tools/sound-credits/credits.test.ts` a plain MP3 > is told from one with a name or a title inside

- **Broke:** in `tools/sound-credits/mp3.ts`, didn't look at the end of the file.
- **Saw:** "expected false to be true".

### `e2e/sound.spec.ts` nothing is opened, heard or complained about before the first tap

- **Broke:** in `src/audio/open.ts`, woke the sound as soon as it was made.
- **Saw:** failed in both windows: 36 files were fetched before the tap, where only the 34 small ones were expected. The room and the music had come up.

### `e2e/sound.spec.ts` a card slides and then snaps, chips land, and the dealer sweeps up

- **Broke:** in `src/ui/Table.tsx`, removed `playTable`.
- **Saw:** failed in both windows: no "chip-lands" where one was expected.

### `e2e/sound.spec.ts` mute is one tap away, takes effect at once, and is remembered

- **Broke:** two breaks, one at a time, in `src/audio/sound.ts`, didn't remember it, then didn't stop for it.
- **Saw:** failed in both windows each time. First a room, chips and cards were heard after opening the page again. Then the audio was "running" where "suspended" was expected.

### `e2e/sound.spec.ts` the volumes are set by keyboard or finger, and remembered

- **Broke:** three breaks, one at a time, in `src/ui/SoundSettings.tsx`. Let every slider set the table's volume, sent the link for the credits somewhere else, then let Enter through to the form.
- **Saw:** failed in both windows each time. First the music still said "7 of 10" where "Off" was expected. Then the link led to "?", where "?sounds" was expected. Then the settings were gone after Enter.

### `e2e/sound.spec.ts` muting does nothing else, however it’s pressed

- **Broke:** three breaks, one at a time. In `src/ui/StorySound.tsx`, let a key that's held down count again and again. Then in `src/ui/game/Game.tsx`, let the count check's box have the letter Q, then only for as long as it's held down.
- **Saw:** first it failed in both windows, because ten presses had muted it and unmuted it again. Then it failed on desktop, where Q muted nothing, and then again, with "qqqq" in the box where "0" was expected. That last one was a real mistake that a reviewer found. The phone has no keys for this, so it passed.

### `e2e/sound.spec.ts` muting it in one tab mutes it in the other

- **Broke:** in `src/audio/open.ts`, didn't listen for what another tab has set.
- **Saw:** failed in both windows: the first tab never offered to turn the sound on. The first attempt at this break stopped the build, which proves nothing, so it was made again.

### `e2e/sound.spec.ts` a browser with no audio at all still plays

- **Broke:** in `src/audio/sound.ts`, opened the audio without allowing for a refusal.
- **Saw:** failed in both windows: the settings never opened, so there was no volume to set.

### `e2e/sound.spec.ts` a browser that keeps nothing still plays, and still mutes

- **Broke:** in `src/audio/open.ts`, asked for the storage without allowing for a refusal.
- **Saw:** failed in both windows: the game never opened, so there was no chip to press.

### `e2e/sound.spec.ts` the table is up before any recording is asked for, and doesn’t wait for one

- **Broke:** two breaks, one at a time. In `src/ui/sound.ts`, loaded the sound as soon as it was made. Then in `src/audio/sound.ts`, stopped the room from waiting for the small sounds.
- **Saw:** failed in both windows each time. First "card-slides-1.mp3" and the others were asked for with `tableIsUp: false`. Then "room-club.mp3" was asked for right away, with the small sounds still on their way. This test once failed by itself on a busy computer, because it expected no room at all, and after six seconds there may be one. It now goes by the page's own clock, and passes when it's held up for eight seconds.

### `e2e/sound.spec.ts` with no recordings at all, the game carries on in silence

- **Broke:** in `src/audio/sound.ts`, didn't allow for a file that can't be had.
- **Saw:** failed in both windows: "Failed to fetch" 34 times where no problem was expected.

### `e2e/sound.spec.ts` the settings, an upright phone and another tab all quiet it, until they’re gone

- **Broke:** two breaks, one at a time. In `src/ui/Table.tsx`, removed `useHold`. Then in `src/audio/open.ts`, ignored that the tab was hidden.
- **Saw:** failed in both windows each time: the audio was "running" where "suspended" was expected.

### `e2e/sound.spec.ts` a count check is silent, whether the answer is right or wrong

- **Broke:** in `src/ui/game/CountCheck.tsx`, played a chip when an answer is typed.
- **Saw:** failed on desktop: "chip-lands" where nothing new was expected. The phone has no typed answers, so it passed.

### `e2e/sound.spec.ts` each place in a scene brings its own room and music, and the last one goes

- **Broke:** two breaks, one at a time. In `src/main.tsx`, said that every picture is the kitchen. Then in `src/audio/sound.ts`, left the old room on.
- **Saw:** failed in both windows each time. First "room-kitchen" where "room-street" was expected. Then the street was still on in the black picture.

### `e2e/sound.spec.ts` the list plays every recording by itself, with its credit beside it

- **Broke:** two breaks, one at a time. In `src/ui/SoundsPage.tsx`, forgot how to stop what's playing. Then in `docs/audio-credits.md`, misspelled `room-road`.
- **Saw:** failed in both windows each time. First nothing stopped. Then "element(s) not found" for the license beside `room-road`.

### `e2e/sound.spec.ts` the credits go out with the game, beside the recordings

- **Broke:** in `tools/sound-credits/plugin.ts`, sent the credits out as `credits.md`.
- **Saw:** failed in both windows: expected 200, received 404.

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

## Heat

Each break was made in a copy of the project, one at a time. The core of it, `src/heat/`, is proved by `npm run prove`.

### `tools/simulator/visit.test.ts` what counts as good heat > one step at a time never gets anybody thrown out, or even reported

- **Broke:** in `src/heat/heat.ts`, let one step up count as a jump, by changing `times < 2` to `times < 1`.
- **Saw:** for level 7, 261 of 800 visits got to the table and 112 to the phone, where 0 and 0 were expected.

### `tools/simulator/visit.test.ts` what counts as good heat > betting exactly as taught is watched, seldom ends at the door, and never does with levers

- **Broke:** two breaks, one at a time, in `src/heat/heat.ts`. Made jumps worse, from 12 and 8 to 16 and 12. Then took the effect of tips, drinks and hands sat out away, by setting all their numbers to 0.
- **Saw:** first "expected 0.135 to be less than 0.05": 13.5% were thrown out without levers. Then "expected 0.01625 to be less than 0.005", for those with levers.

### `tools/simulator/visit.test.ts` what counts as good heat > jumping from the smallest bet to eight times it, over and over, does

- **Broke:** two breaks, one at a time, in `src/heat/heat.ts`. Let a quiet hand take off 12 instead of 2. Then let every phone call start from the beginning, by changing `CALLS_AGAIN` from 94 to 90.
- **Saw:** first "expected 0 to be greater than 0.95": nobody was thrown out. Then "expected 0 to be greater than 0.75", for somebody who also pulls every lever.

### `tools/simulator/visit.test.ts` the ways around it that reviewers found > end at the door when the bets or the tables are what gives them away

- **Broke:** two breaks, one at a time, in `src/heat/heat.ts`. Took no notice of how few hands somebody stays. Then went by whole doublings, so that 3.9 times the last bet is one step.
- **Saw:** "expected 0 to be greater than 0.9", and then "expected 0 to be greater than 0.4", for the share that has to be thrown out.

### `tools/simulator/visit.test.ts` the ways around it that reviewers found > stop at one hand in three or so when they only sit out

- **Broke:** in `src/heat/heat.ts`, let anybody sit out as often as they like.
- **Saw:** "expected 0.66 to be less than 0.3": two hands in three were sat out.

### `tools/simulator/visit.test.ts` a visit > adds up, and is the same every time

- **Broke:** in `tools/simulator/visit.ts`, gave every visit the seed of the first, by leaving out `+ one`.
- **Saw:** 51 early shuffles expected and 60 received, and 18 bets won against 360.

### `tools/simulator/visit.test.ts` a visit > without anybody watching is an ordinary one

- **Broke:** in `tools/simulator/visit.ts`, removed `if (!watched) continue`, so that the pit boss looks on anyway.
- **Saw:** "expected [ 60, 0, 0, 1 ] to deeply equal [ 60, 0, 0, 0 ]": he had come to the first stage.

### `tools/simulator/visit.test.ts` a visit > has every tip paid for

- **Broke:** in `tools/simulator/visit.ts`, left the tips out of what was won.
- **Saw:** "expected 0 to be greater than 5".

### `tools/simulator/visit.test.ts` a round that is sat out is dealt to the others, counted, and costs nothing

- **Broke:** in `tools/simulator/game.ts`, changed `instead ??` to `instead ||`, so that a bet of 0 becomes the usual one.
- **Saw:** 4 bets where none were expected, and $225 gone.

### `tools/simulator/visit.test.ts` a player can bet something else than the bet table says, for one round

- **Broke:** in `tools/simulator/game.ts`, took no notice of the other bet unless it was 0.
- **Saw:** a bet of 2,500 cents where 15,000 was expected.

### `tools/simulator/visit.test.ts` the middle hand is the one by which half of them are gone

- **Broke:** in `tools/simulator/studies/heat.ts`, took the middle of the different hands instead of all of them.
- **Saw:** hand 7 where hand 30 was expected.

### `src/ui/game/pit-words.test.ts` nothing that is said at the table gives the player a gender

- **Broke:** three breaks, one at a time, in `src/ui/game/pit-words.ts`. Had the stranger say "You want one, sir?". Then had Gus say that he "likes a man who tips". Then left out the words for "You still have one."
- **Saw:** first the line with the reason: "sir" is said to somebody, and that would be the player. Then a list of "man" where nothing but "he" and "his" is allowed. Then an empty line in a list that had to be empty itself.

### `src/ui/game/pit-words.test.ts` what the pit boss does is never put as a number, or as anything that sounds like a meter

- **Broke:** two breaks, one at a time, in `src/ui/game/pit-words.ts`. Changed "Gus keeps looking over" to "Gus is 40% sure about you". Then had the stranger say "You look like a +4 to me".
- **Saw:** each time the new line, where an empty list was expected.

### `src/ui/game/pit-words.test.ts` the words beside the picture > tell every stage from the others, for every pit boss

- **Broke:** in `src/ui/game/pit-words.ts`, gave Gus the same words for coming closer as for looking over.
- **Saw:** "expected 4 to be 5".

### `src/ui/game/pit-words.test.ts` the words beside the picture > have what happened first, then what came of it, and leave out what has not changed

- **Broke:** in `src/ui/game/pit-words.ts`, added what the pit boss is doing after everything.
- **Saw:** "The dealer vouches for you. Gus is close enough to hear you." where only that it helps a little was expected.

### `src/ui/game/pit-words.test.ts` the end says what the player leaves with, and what to do better, but only where there is something

- **Broke:** four breaks, one at a time, in `src/ui/game/pit-words.ts`. Added the line about leaving in a hurry to being thrown out too. Then turned "up" and "down" around. Then began both endings with being thrown out. Then ended a level with the words for walking away.
- **Saw:** first four lines where three were expected. Then "You have $2,350, down $350." for a player who had won it. Then "Gus hangs up" for somebody who had walked. Then "You pick up your chips and walk", where "That’s enough for tonight." was expected.

### `src/ui/game/pit.test.ts` grades > are the same with a pit boss and without, for the same shoe and the same moves

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Counted 3 more for judging a bet while the pit boss is at the table. Then drew what the stranger says from the chance of the count checks.
- **Saw:** first a bet judged by a true count of 1 where it was 0. Then a check that asked for the true count where the other table asked for the running count.

### `src/ui/game/pit.test.ts` the pit boss > goes by the bets and never by the count, and neither does anything that is said

This one is new. The first test only compared a count below −9 with one just above −3, so a pit boss who lets jumps go at +6 got through, and so did a stranger who says the count. Now 25 visits are each played with three shoes: the count climbs past +40, stays level, or falls past −40.

- **Broke:** eight breaks, one at a time. In `src/ui/game/sitting.ts`:
  1. added six times the count to what the player has won, with `src/heat/heat.ts` letting winning count from the first hand
  2. let every jump go at a count above 5
  3. let every jump go at a count below −25
  4. picked the stranger's line by how far the count is from 0
  5. put the count into that line in place of a word
  6. put it only into what a screen reader says
  7. called for no early shuffle at a count above 20
  8. had no drinks at a count above 30
- **Saw:** each time the first moment at which two of the visits differ. For the second it's the moment a bet jumps, with "That was a big jump. Gus looks over." in one and "Gus is watching another table." in the other. For the fourth it's the dealer's first card, with two different lines.

### `src/ui/game/pit.test.ts` the pit boss > looks over the moment a bet jumps, and says why

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Told the pit boss about the bet only after it had become the last one. Then took away what a screen reader says about it.
- **Saw:** first `elsewhere` where `glancing` was expected. Then everything that was said, without "That was a big jump. Gus looks over."

### `src/ui/game/pit.test.ts` the pit boss > notices what the player wins at this table, and not what they brought

- **Broke:** three breaks, one at a time, in `src/ui/game/sitting.ts`. Left out what a hand wins. Then used the player's cash instead of what they won. Then said that they've been lucky after every hand, and not only when it brings the pit boss closer.
- **Saw:** first `elsewhere` for somebody who won 32 hands in a row. Then `closer` for somebody rich who lost them all. Then "You’ve been lucky a while." 18 times, where two were expected.

### `src/ui/game/pit.test.ts` the pit boss > never takes somebody else’s winning for the player’s

- **Broke:** in `src/ui/game/sitting.ts`, added up what every seat wins and not only the player's.
- **Saw:** `closer` for a player who hadn't won anything, because the four beside them had.

### `src/ui/game/pit.test.ts` the pit boss > counts insurance as winning or losing, because it is

- **Broke:** in `src/ui/game/sitting.ts`, left out what insurance pays.
- **Saw:** nobody noticed a player who was 15 bets ahead, because half of what they'd won was missing.

### `src/ui/game/pit.test.ts` the pit boss > measures winning in this table’s bets, so that a few of them are never noticed

- **Broke:** three breaks, one at a time, in `src/ui/game/sitting.ts`. Measured in cents. Then in bets of $25, whatever the table's bets are. Then took tips off what the cards had won.
- **Saw:** first somebody one bet ahead was noticed. Then somebody 15 bets ahead at a $5 table wasn't. Then a player 15 bets ahead who had tipped wasn't.

### `src/ui/game/pit.test.ts` the pit boss > says what each bet looks like, and nothing about an ordinary one

- **Broke:** three breaks, one at a time, in `src/ui/game/sitting.ts`. Said "You sit this one out." about every bet. Then said the same about a second jump as about the first. Then said where the pit boss is on sitting down, however far away.
- **Saw:** first "You sit this one out." for a bet of $25. Then "That was a big jump." where "Another big jump." was expected. Then "Gus is watching another table." before anything had happened.

### `src/ui/game/pit.test.ts` the pit boss > is heard to go away, too, when nothing else has happened

- **Broke:** in `src/ui/game/sitting.ts`, kept it from a screen reader that the pit boss moved, unless something had happened too.
- **Saw:** "Place your bet." without "Gus walks off, still looking."

### `src/ui/game/pit.test.ts` the pit boss > is the one who works in this town, in everything that is said until the end

- **Broke:** three breaks, one at a time, in `src/ui/game/sitting.ts`. Put Gus's name into the words beside the picture, then into the early shuffle, then into the end.
- **Saw:** Gus as well as Dub in Hot Springs, each time.

### `src/ui/game/pit.test.ts` the pit boss > shows the player the door after the hand is paid, and lets them keep everything

- **Broke:** three breaks, one at a time, in `src/ui/game/sitting.ts`. Went on with the next hand after the call was over. Then let the house keep the cash. Then forgot the player afterward.
- **Saw:** first a count check where the end was expected. Then $0 where it was $2,050. Then `elsewhere` for somebody who should have been remembered.

### `src/ui/game/pit.test.ts` an early shuffle > comes after the count check about the old shoe, and before the next bet

- **Broke:** in `src/ui/game/sitting.ts`, went on to the next hand right away after the call for a shuffle.
- **Saw:** `round-over` was the last thing on the screen where it should have been `shuffle-called`, and the check never came.

### `src/ui/game/pit.test.ts` an early shuffle > never comes in the middle of a hand, or while the player has a bet down

- **Broke:** in `src/ui/game/sitting.ts`, had the dealer shuffle as soon as a jump brought the pit boss to the table, with the bet already down.
- **Saw:** a list of `shuffle-called` and `shuffled` where none was expected.

### `src/ui/game/pit.test.ts` an early shuffle > has the bet after it judged by the new shoe

- **Broke:** in `src/ui/game/sitting.ts`, never shuffled early.
- **Saw:** a count of 7 and a right bet, where 0 and a wrong one were expected.

### `src/ui/game/pit.test.ts` sitting out > is only there when somebody else plays

- **Broke:** in `src/ui/game/sitting.ts`, offered it at every table.
- **Saw:** "The table refused to deal: no-bets."

### `src/ui/game/pit.test.ts` sitting out > takes the bet back, deals to the others, and still moves and asks for the count

- **Broke:** in `src/ui/game/sitting.ts`, left the bet on the table.
- **Saw:** cards went to seat 2, the player's, as well as to seat 1.

### `src/ui/game/pit.test.ts` sitting out > does not make the next bet look like a jump, and does not hide one either

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Took a hand sat out for a smallest bet. Then forgot the last bet after one.
- **Saw:** first `glancing` for the same bet as before. Then `elsewhere` for a jump.

### `src/ui/game/pit.test.ts` sitting out > is over for a while after two, until the dealer has seen some bets

- **Broke:** in `src/ui/game/sitting.ts`, removed that rule.
- **Saw:** nothing but `null` where "play first" was expected, because it could always be used.

### `src/ui/game/pit.test.ts` a tip > costs one smallest bet, gets the pit boss off the phone, and goes on no report card

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Gave the tip without paying for it. Then paid for it without giving it.
- **Saw:** first $2,000 where $1,975 was expected. Then `on the phone` where it was `at the table`.

### `src/ui/game/pit.test.ts` a tip > is not taken from the last chips a player needs for a bet

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Allowed any tip that the cash covers. Then went by the cash on the screen, while a chip was still in the air.
- **Saw:** first a tip that left $24, where it should have been refused. Then a tip on offer that the table would have refused.

### `src/ui/game/pit.test.ts` a tip > is one of this table’s bets, whatever those are

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Said $25 at every table. Then took $25 at every table.
- **Saw:** first $25 where $5 was expected. Then "The table refused to change-cash: not-enough-cash."

### `src/ui/game/pit.test.ts` the last warning names what still helps, and nothing else

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Named every lever there is. Then left out whether it can be used at all.
- **Saw:** first "Tip, drink, sit out or walk, now." after six tips. Then the same with a drink that isn't empty yet.

### `src/ui/game/pit.test.ts` the last hand is called that while it is played, unless it is sat out

- **Broke:** two breaks, one at a time. In `src/ui/game/sitting.ts`, went on with the warning for the betting while the hand is played. Then in `src/ui/game/pit-words.ts`, left out the jump.
- **Saw:** first "one more hand" where "this hand" was expected. Then "This is your last hand here." without a reason.

### `src/ui/game/pit.test.ts` the same thing done twice is said twice

- **Broke:** in `src/ui/game/sitting.ts`, only said something when the words had changed.
- **Saw:** the number of things said stayed at 2 after the third tip.

### `src/ui/game/pit.test.ts` something done at the last moment says that it bought a hand

- **Broke:** in `src/ui/game/sitting.ts`, left that out.
- **Saw:** "Gus is describing you. Small bets won’t help now." where "That bought you a hand. Gus is still on the phone." was expected.

### `src/ui/game/pit.test.ts` a drink > is free, and has a stranger talk through the next four hands, whenever a card matters

- **Broke:** three breaks, one at a time, in `src/ui/game/sitting.ts`. Let the stranger go on for good. Then picked from the first two lines every time. Then let them talk at every card the dealer takes.
- **Saw:** first two lines in the fifth hand, where none were expected. Then only one new line in some of the hands, because it was the same as before. Then three lines in a hand, where two were expected.

### `src/ui/game/pit.test.ts` a drink > brings a stranger who says something else on another night

- **Broke:** in `src/ui/game/sitting.ts`, took the first line that hasn't been said, instead of any.
- **Saw:** one and the same first line on six nights.

### `src/ui/game/pit.test.ts` a drink > that comes after another one is said to be one too many

- **Broke:** in `src/ui/game/sitting.ts`, said the same about every drink.
- **Saw:** "Here’s your drink, and a stranger. That helps a little." for the second one too.

### `src/ui/game/pit.test.ts` a drink > is talked about for people who cannot see it too, when it is said and not before

- **Broke:** in `src/ui/game/sitting.ts`, left out what a screen reader says about it.
- **Saw:** everything else that was said, without the stranger.

### `src/ui/game/pit.test.ts` walking away > is safe at any stage, and takes the bet back

- **Broke:** in `src/ui/game/sitting.ts`, read the player's cash before the bet had been taken back.
- **Saw:** $1,525 where $2,025 was expected.

### `src/ui/game/pit.test.ts` walking away > takes some of the heat along to the next table, and the cash

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Forgot the heat. Then changed `brings ??` to `brings ||`, so that somebody with nothing left gets a full stake.
- **Saw:** first `elsewhere` where `closer` was expected. Then `bet` where it was `broke`.

### `src/ui/game/pit.test.ts` walking away > says what the cards came to, and more chips along the way are not a win

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Forgot the chips that a player takes after losing everything. Then gave more chips to somebody who still had some.
- **Saw:** first "up $25" for somebody who had lost $75. Then $75 where $25 was expected.

### `src/ui/game/pit.test.ts` walking away > after a shuffle that the pit boss asked for is not leaving after a shuffle

- **Broke:** in `src/ui/game/sitting.ts`, told the pit boss about those too.
- **Saw:** "after a shuffle" where nothing was expected.

### `src/ui/game/pit.test.ts` walking away > right after every shuffle gets talked about

- **Broke:** in `src/ui/game/sitting.ts`, never told the pit boss about a shuffle.
- **Saw:** "soon" where "after a shuffle" was expected.

### `src/ui/game/pit.test.ts` nothing can be done about the pit boss while a hand is played, or the count is asked for

- **Broke:** in `src/ui/game/sitting.ts`, only refused a lever while cards are moving.
- **Saw:** "The table refused to leave: round-in-progress."

### `src/ui/game/pit.test.ts` each lever by itself counts as having found out about them

- **Broke:** in `src/ui/game/sitting.ts`, didn't count a hand sat out.
- **Saw:** `false` for sitting out, where `true` was expected.

### `src/ui/game/pit.test.ts` the off switch > takes the pit boss away at once, and everything stops where it was

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Switched heat off without telling the page. Then went on noticing hands while it was off.
- **Saw:** first the pit boss, still there. Then `closer` where `at the table` was expected, after switching it on again.

### `src/ui/game/pit.test.ts` the off switch > leaves nothing behind that is still to be said, and nothing old to say later

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Left the words that hadn't been said yet with the announcer. Then kept what the pit boss saw last.
- **Saw:** first everything that was said, with Gus and the jump in it. Then "That was a big jump. Gus looks over." a hand later.

### `src/ui/game/pit.test.ts` the off switch > knows that the hands in between were played, and how long it has been

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Took no notice of hands while heat was off. Then let switching it off settle what the dealer is owed.
- **Saw:** first "play first" after four hands had been played. Then nothing right after switching it off and on, where "play first" was expected.

### `src/ui/game/pit.test.ts` the off switch > in the middle of a hand that is sat out does no harm

- **Broke:** in `src/ui/game/sitting.ts`, forgot on switching that the hand was sat out.
- **Saw:** the pit boss was still on the phone, where he should have hung up.

### `src/ui/game/pit.test.ts` the off switch > switched on in the middle of a hand, takes it for one that is played

- **Broke:** in `src/ui/game/sitting.ts`, took a hand that began with nobody watching for one that's sat out.
- **Saw:** Gus was off the phone, where he should have been one hand from the end of the call.

### `src/ui/game/pit.test.ts` the off switch > leaves a table that never had one exactly the same, with the words and all

- **Broke:** in `src/ui/game/sitting.ts`, said where the pit boss is on sitting down, whether or not heat is on.
- **Saw:** every view was different from the start.

### `src/ui/game/pit.test.ts` a table with a pit boss never gets stuck, and the way out always leads to another one

- **Broke:** in `src/ui/game/sitting.ts`, didn't go on after the call for an early shuffle.
- **Saw:** "The table refused to deal: shuffle-first."

### `src/ui/game/pit.test.ts` the pit boss moves through every stage, and each looks and sounds different

- **Broke:** two breaks, one at a time. In `src/ui/game/sitting.ts`, showed `glancing` for `closer`. Then in `src/heat/heat.ts`, forgot why the pit boss came.
- **Saw:** first four stages where five were expected. Then "expected null to be 'jump'".

### `src/ui/game/playing.test.ts` the address says who is in the pit, whether they watch, and where they start

- **Broke:** three breaks, one at a time, in `src/ui/game/playing.ts`. Put Gus in Las Vegas. Then took stages only with spaces in them. Then had heat start in level 6.
- **Saw:** first `gus` where `pruitt` was expected. Then nothing for `at-the-table` and `on-the-phone`. Then heat at level 6.

### `src/ui/game/playing.test.ts` what the stranger says is up to chance too, but never moves a card or a count check

- **Broke:** in `src/ui/game/playing.ts`, gave the stranger the same numbers as the count checks.
- **Saw:** two equal lists that had to be different.

### `src/ui/game/playing.test.ts` the next table is the same again, but for what the player brings and has chosen since

- **Broke:** five breaks, one at a time, in `nextTable` in `src/ui/game/playing.ts`. Left out the pit boss's switch, then the aids, then what the player brings from the last pit boss. Then kept the first table's count checks whatever was chosen. Then took them from the settings even when nothing was chosen, where a level has its own.
- **Saw:** what the first table had, each time: a pit boss who had been switched off, a running count that had been put away, more heat than was brought, and count checks at random. For the last one, checks every other hand in a level that asks after five or so.

### `src/ui/game/playing.test.ts` each town has the sound of its own room, and it’s Reno if the address says nothing

- **Broke:** in `src/ui/game/playing.ts`, used the club's room for every town that has no line of its own.
- **Saw:** `club` where `reno` was expected.

### `e2e/heat.spec.ts` every stage can be told from the others by looking, without any color or words

- **Broke:** two breaks, one at a time, in `src/ui/game/PitBoss.tsx`. Drew "closer" like "glancing". Then drew every stage like "closer".
- **Saw:** failed in both windows each time: "Expected: > 0.03, Received: 0", for two pictures without any difference.

### `e2e/heat.spec.ts` each lever works with the controls of this window, and shows what it did

- **Broke:** four breaks, one at a time. In `levers.tsx` and `Game.tsx`, made the button and the key for a drink do nothing. Then in `playing.ts`, left out the cash that the player brings along. Then in `Pit.tsx`, left out what the stranger says. Then in `levers.tsx`, wrote the letter for a tip on every lever.
- **Saw:** the first three failed in both windows. First the words about the tip, where the drink was expected. Then "Cash $500" where $475 was. Then "You sit this one out." where the stranger should have been talking. The last one failed on a desktop, with "T" where "K" was expected.

### `e2e/heat.spec.ts` each lever says what it does, and why it can’t be used, to whoever asks

- **Broke:** three breaks, one at a time. In `src/ui/game/levers.tsx`, explained every lever like a tip. Then said "You still have one." whatever the reason was. Then in `Game.tsx`, had the keys say nothing.
- **Saw:** the first two failed in both windows. First "Cools things at once. Much less each time." about walking away. Then "You still have one." where "You need your last chips to play." was expected. The last one failed on a desktop, where nothing was said.

### `e2e/heat.spec.ts` somebody who does nothing about the phone is thrown out with their cash, and sits down again

- **Broke:** in `src/ui/game/Game.tsx`, removed the `key` of the table, so that the next one is never opened.
- **Saw:** failed in both windows: "element(s) not found" for the cash at the next table.

### `e2e/heat.spec.ts` the last warning has a picture of its own, and points at the levers until one is used

- **Broke:** five breaks, one at a time. In `src/ui/game/Pit.tsx`, left out the big man who comes to wait. Then in `Pit.css`, gave the levers the same edge as always. Then in `levers.tsx`, went on with the hint after a lever had been used. Then only made the levers stand out once he's on the phone. Then gave the hint one stage too soon.
- **Saw:** first failed in both windows, for two pictures that were the same. Then in both, with an edge of 1 pixel where more than 2 was expected. Then on the phone, where the hint was still there. Then in both windows, with him at the table and a plain edge. Then on the phone, with a hint where none was expected.

### `e2e/heat.spec.ts` the pit boss can be switched off and on, and the table is then what it was without one

- **Broke:** two breaks, one at a time. In `src/ui/game/Game.tsx`, ignored the setting. Then in `Pit.css`, moved the name of the game out of the way whether or not there are levers.
- **Saw:** first failed in both windows, with 5 things still there where 0 were expected. Then failed on the phone, where the name was 1 pixel wide.

### `e2e/heat.spec.ts` the next table has everything the way the player set it at the last one

- **Broke:** four breaks, one at a time, in `src/ui/game/Game.tsx`. Gave the next table the first one's pit boss, then its aids, then its count checks, then its dealing speed.
- **Saw:** failed in both windows each time. First 4 things from the pit where 0 were expected. Then no true count, though it had been set to always. Then no question after the hand. Then no "Next" button, because the cards came by themselves.

### `e2e/heat.spec.ts` the pit boss of each town has a picture and words of their own, to the very end

- **Broke:** three breaks, one at a time. In `PhoneControls.tsx` and `DesktopControls.tsx`, drew Gus in every town. Then in `Pit.tsx`, drew him at the end. Then in `Game.tsx`, gave him the last word everywhere.
- **Saw:** failed in both windows each time. First one picture where three different ones were expected, and the same for the end. Then "Gus hangs up" in Hot Springs.

### `e2e/heat.spec.ts` the pit boss has a place of their own in every window, and all of their words fit

- **Broke:** three breaks, one at a time. In `src/ui/game/pit-words.ts`, made "You sit this one out." very long, and then what is explained about a tip. Then in `src/table/layout.ts`, moved the place to the left on the phone and down on a desktop.
- **Saw:** failed in both windows each time. First a list with every line that has it, and then the explanation, which was too low. Then "Drink" on the phone, and "Add $1,000", "Clear" and "Deal" on a desktop, for the buttons it was on top of.

### `e2e/heat.spec.ts` the pit boss walks closer, but only where things may move

- **Broke:** in `src/ui/game/Pit.css`, removed the rule that stops it.
- **Saw:** failed in both windows: "0.9s" where "0s" was expected.

## Levels, money and saving

### `src/ui/levels/address.test.ts` an address with only the story in it is the game itself, and with a number it’s that level

- **Broke:** in `src/ui/levels/address.ts`, took any number for a level.
- **Saw:** level 0 for an empty `story`, where no level was expected.

### `src/ui/levels/address.test.ts` the rest of it sets up a level to try out

- **Broke:** two breaks, one at a time, in `src/ui/levels/address.ts`. Stacked the chosen cards back to front. Then used seed 0 when none was given.
- **Saw:** first, 6, 10, ace where ace, 10, 6 was expected. Then a seed of 0 where none was expected.

### `src/ui/levels/playthrough.test.ts` somebody who’s good gets from the kitchen to Calloway’s with every dollar accounted for

- **Broke:** two breaks, one at a time, in `src/progress/story.ts`. Added 1 cent to the debt instead of the loan. Then counted a loan as won.
- **Saw:** the player had 9 cents, and then $7, less than what they had won, been paid and been lent.

### `src/ui/levels/playthrough.test.ts` a page that’s closed > changes nothing about how a level goes, whenever and however often it’s done

- **Broke:** in `src/ui/levels/playthrough.ts`, didn't save how far along the source of chance for the count checks was.
- **Saw:** somebody who had closed the page had 58 counts right, where the one who had stayed had 57.

### `src/ui/levels/playthrough.test.ts` a page that’s closed > has everything saved after every single change

- **Broke:** in `src/ui/levels/playthrough.ts`, didn't save after going on to the next step.
- **Saw:** the page opened again before the level, where the player had already sat down.

### `src/ui/levels/playthrough.test.ts` a game that’s open on two pages > is played on the one that was opened last, and the other stops

- **Broke:** two breaks, one at a time. In `src/progress/save.ts`, let any page save over any other. Then in `src/ui/levels/playthrough.ts`, didn't tell the page that it had stopped.
- **Saw:** first, "kept" where "taken" was expected. Then the page was told 0 times, where once was expected.

### `src/ui/levels/playthrough.test.ts` a game that’s open on two pages > notices as soon as it looks, without having to save anything

- **Broke:** in `src/ui/levels/playthrough.ts`, didn't write down that another page has the game.
- **Saw:** "kept", where "taken" was expected.

### `src/ui/levels/playthrough.test.ts` a game that’s open on two pages > goes on without being saved where nothing can be

- **Broke:** in `src/ui/levels/playthrough.ts`, stopped the game whenever it couldn't be saved.
- **Saw:** the player was still before the level, where the table was expected.

### `src/ui/levels/playthrough.test.ts` the table of a level > has its rules, its bets, its players and its pit boss, and the player’s own money

- **Broke:** three breaks, one at a time, in `src/ui/levels/playthrough.ts`. Left out the other players. Brought money into the kitchen. Then put Dub into every pit.
- **Saw:** first, nobody where one to four others were expected. Then $54,321, where 200 matchsticks were. Then "Dub" for Gus and for Mr. Pruitt.

### `src/ui/levels/playthrough.test.ts` the table of a level > has the help there is at the time, and what came back helps with every play

- **Broke:** two breaks, one at a time, in `src/ui/levels/playthrough.ts`. Kept the play advice to the new plays after it had come back. Then forgot what had come back.
- **Saw:** "by the chart", where a play was expected. Then "gone", where the bet advice should have been "always".

### `src/ui/levels/playthrough.test.ts` the table of a level > keeps to the first 20 hands of help, even if some of them don’t count any more

- **Broke:** in `src/ui/levels/playthrough.ts`, went by the hands that count.
- **Saw:** "always" after 20 hands, where "on request" was expected.

### `src/ui/levels/playthrough.test.ts` the table of a level > has the bets of its level: by the running count at level 5, and by the true count after it

- **Broke:** in `src/ui/levels/playthrough.ts`, used the bet table of level 9 everywhere.
- **Saw:** advice to bet 8 of the smallest bet at level 5, where 3 was expected. It wasn't noticed at first, because the test looked late in the shoe, where both tables say the same.

### `src/ui/levels/playthrough.test.ts` the table of a level > judges a true count as its level does: one off is fine at level 7, and not at level 8

- **Broke:** two breaks, one at a time, in `src/ui/levels/playthrough.ts`. Judged every level as strictly as level 8. Then every level as roughly as level 7.
- **Saw:** first, three wrong answers at level 7 where all three should have been fine. Then the true count was never asked for at level 8.

### `src/ui/levels/playthrough.test.ts` the table of a level > gets the hands until the next count check from the last one, and what is known there

- **Broke:** two breaks, one at a time, in `src/ui/levels/playthrough.ts`. Forgot the number of hands on leaving. Then forgot what the pit boss had heard.
- **Saw:** nothing where 3 was expected, and then "elsewhere" where "closer" was.

### `src/ui/levels/playthrough.test.ts` the table of a level > is dealt from a shoe that no other table gets, in this game or in another one

- **Broke:** two breaks, one at a time, in `src/ui/levels/playthrough.ts`. Dealt every table of a game the same shoe. Then every game the same shoes.
- **Saw:** 2 different shoes, and then 3, where 6 were expected. Nothing had noticed either of them before this test.

### `src/ui/levels/playthrough.test.ts` the table of a level > keeps what the stranger says apart from the cards and the count checks

- **Broke:** in `src/ui/levels/playthrough.ts`, gave the stranger the source of chance that the count checks have.
- **Saw:** nothing drawn from the stranger's own, where one line was expected.

### `src/ui/levels/playthrough.test.ts` the table of a level > says matchsticks in the kitchen, and lends as many as everybody starts with

- **Broke:** two breaks, one at a time, in `src/ui/levels/playthrough.ts`. Took them for dollars. Then lent the level's minimum cash, which is nothing.
- **Saw:** "Bet: 200 matchsticks." was missing. Then 0 where 200 was expected.

### `src/ui/levels/playthrough.test.ts` the table of a level > loses only the shoe that’s left, and says how many hands that is before the player goes on

- **Broke:** two breaks, one at a time, in `src/ui/levels/playthrough.ts`. Didn't write down that a shoe was over. Then didn't say that the player had left in the middle of one.
- **Saw:** first, 11 hands in one shoe, where less than 6 was expected. Then 11 hands still counted, where 10 was expected.

### `src/ui/levels/playthrough.test.ts` the table of a level > isn’t the last one if it only seems to be enough with the shoe that’s left

- **Broke:** in `src/ui/levels/playthrough.ts`, looked at the grades as they were before leaving.
- **Saw:** the button would have said that the level was over, and then it went on.

### `src/ui/levels/playthrough.test.ts` the pit boss > isn’t there before level 7, whatever the setting is

- **Broke:** in `src/ui/levels/playthrough.ts`, switched them on without looking at the level.
- **Saw:** somebody "elsewhere" in the pit at level 6, where nobody was expected.

### `src/ui/levels/playthrough.test.ts` starting a level over > in the middle of a hand leaves the bet on the table, and Earl lends what’s missing

- **Broke:** in `src/ui/game/sitting.ts`, gave back a bet that had been dealt already.
- **Saw:** $5,000 left, where $4,000 was expected.

### `src/ui/levels/playthrough.test.ts` starting a level over > before the hand is dealt gives the bet back, and nobody in the pit forgets

- **Broke:** two breaks, one at a time. In `src/ui/levels/playthrough.ts`, forgot what the pit boss knew. Then in `src/ui/game/sitting.ts`, didn't give the bet back.
- **Saw:** first, no suspicion where some was expected. Then $5,075 left, where $5,175 was expected.

### `src/ui/levels/playthrough.test.ts` the money of a game that’s put away is what the player would get up with

- **Broke:** two breaks, one at a time, in `src/ui/levels/playthrough.ts`. Took matchsticks for money. Then left the table out of it.
- **Saw:** first, $175 where $200 was expected. Then $2,000, where $1,900 was expected with $100 on a hand.

### `src/ui/levels/playthrough.test.ts` somebody who goes broke is lent more, over and over, and the level still comes to an end

- **Broke:** two breaks, one at a time, in `src/progress/story.ts`. Didn't write the loan down as owed. Then had the player owe for matchsticks too.
- **Saw:** first, nothing owed where $30,000 was expected. Then $3,600 owed in the kitchen, where nothing was expected.

### `src/ui/levels/playthrough.test.ts` the first shoe can be another one, for trying a level out, and only that one

- **Broke:** three breaks, one at a time, in `src/ui/levels/playthrough.ts`. Used the chosen shoe at every table. Then for every shoe at the first table. Then never.
- **Saw:** first, 2, 3, 4 again at the second table. Then the chosen shoe was asked for twice, where once was expected. Then 8, 9, jack where 2, 3, 4 was expected.

### `src/ui/levels/saves.test.ts` a game that was saved by any version so far > is kept here for every version

- **Broke:** in `src/progress/save.ts`, added an upgrade, as for a new version, without keeping a save of it.
- **Saw:** only version 1 was there, where 1 and 2 were expected.

### `src/ui/levels/saves.test.ts` a game that was saved by any version so far > still opens at the table, and can be played on to the next level

- **Broke:** two breaks, one at a time. In `src/progress/story.ts` and `report-card.ts`, gave two fields another name without an upgrade. Then in `src/progress/save.ts`, made the checksum another way.
- **Saw:** first, "Cannot read properties of undefined". Then "There's no game any more: damaged".

### `src/ui/levels/saves.test.ts` the saves of version 1 > open in the middle of a hand, with the stranger still talking

- **Broke:** in `src/ui/game/sitting.ts`, forgot what the stranger had said.
- **Saw:** nothing said, where one of the stranger's 18 lines was expected.

### `src/ui/levels/saves.test.ts` the saves of version 1 > open at the wrong answer that was given, with the cards to go through again

- **Broke:** in `src/ui/game/sitting.ts`, asked the question again after coming back.
- **Saw:** "Cannot read properties of null (reading 'grade')": there was no answer.

### `src/ui/levels/skills.test.ts` somebody who gets everything right > passes every level, whatever they do about the pit boss and however often they leave

- **Broke:** in `src/progress/report-card.ts`, wanted at least two of every skill line, without waiting for a second one.
- **Saw:** six tries failed, the first at level 6 for true counts and raised bets, where none was expected.

### `src/ui/levels/skills.test.ts` nobody who plays right is stuck, even after making every pit boss suspicious

- **Broke:** in `src/heat/heat.ts`, took being thrown out for one more time of leaving in a hurry.
- **Saw:** the level took 240 hands, where less than 120 was expected.

### `src/ui/levels/skills.test.ts` somebody who’s missing the level’s skill > never passes, whatever they do about the pit boss

- **Broke:** three breaks, one at a time, in `src/progress/levels.ts`. Took the skill line away from level 5 and passed it with 60% of the bets right. Then never asked for the decks left at level 7, and took both lines about them away. Then the second line for the count-based plays from levels 8 and 9.
- **Saw:** "never raises" passed level 5, "takes every shoe for one and a half" level 7, and "always stands on 16 against a 10" level 9.

### `src/ui/levels/skills.test.ts` somebody who’s missing the level’s skill > doesn’t pass with help either, on any try, once the help isn’t always there

- **Broke:** two breaks, one at a time. In `src/progress/report-card.ts`, let help that was asked for count as shown, and cost nothing. Then let answers count while the help was on the table, and left it there for 90 hands.
- **Saw:** first, the player got through level 7 to level 9. Then to level 8. Three failed tries at level 7 were expected.

### `src/ui/levels/skills.test.ts` somebody who’s missing the level’s skill > can’t get by with counting a few cards at one table after another

- **Broke:** two breaks, one at a time. In `src/progress/report-card.ts`, let the right answers count that no hand was played for. Then in `src/progress/story.ts`, let a shoe count that was left in the middle.
- **Saw:** first, "sits out whenever they may" passed level 9. Then "plays a hand at every table" and "does it from the start" passed level 7. The first wasn't noticed until that way of doing it was added.

### `src/ui/levels/skills.test.ts` somebody who’s missing the level’s skill > can’t collect right counts from table to table while the count is there

- **Broke:** in `src/progress/report-card.ts` and `story.ts`, graded those checks and shoes like any other.
- **Saw:** the player passed level 8, where failing on the count was expected.

### `src/ui/levels/words.test.ts` before a level > it says where, with what and for what

- **Broke:** in `src/ui/levels/words.ts`, swapped matchsticks and dollars.
- **Saw:** "The smallest bet is $2" in the kitchen, and matchsticks everywhere else.

### `src/ui/levels/words.test.ts` before a level > it says how long it is and what it takes, with nothing that isn’t graded

- **Broke:** three breaks, one at a time, in `src/ui/levels/words.ts`. Listed the grades that a level doesn't have. Then said +2 for a good count everywhere. Then, in session 15, said “at least half” without a word of half of what.
- **Saw:** first, "Count: at least 0% right" at level 1. Then "+2 or more" at level 5, where +1 was expected. Then no “right” at the end.

### `src/ui/levels/words.test.ts` before a level > it says so where the true count is asked for from now on, and where it has to be exact

- **Broke:** in `src/ui/levels/words.ts`, said it at every level where it has to be exact.
- **Saw:** levels 8 and 9, where only 8 was expected.

### `src/ui/levels/words.test.ts` before a level > it says what help there is, when, and what asking costs

- **Broke:** two breaks, one at a time, in `src/ui/levels/words.ts`. Said that an aid which is always there goes away after 20 hands once it has come back. Then left out what asking costs for one that goes away.
- **Saw:** "There for 20 hands, then only when you ask: bet advice", where "Always there" was expected. Then the line about the cost was missing.

### `src/ui/levels/words.test.ts` before a level > it says what the player has, what’s missing, and what they owe with that

- **Broke:** in `src/ui/levels/words.ts`, left the new loan out of what they owe.
- **Saw:** "You owe Earl $0", where $800 was expected.

### `src/ui/levels/words.test.ts` starting over says what would be lost, and what the player owes only if they do

- **Broke:** in `src/ui/levels/words.ts`, always said what they owe.
- **Saw:** "and you owe Earl $0" for somebody who owes nothing.

### `src/ui/levels/words.test.ts` in the middle of a level > it says how far along it is, and what it’s waiting for when it takes longer

- **Broke:** two breaks, one at a time. In `src/ui/levels/words.ts`, took 60 hands for one too few. Then in `src/progress/report-card.ts`, stopped waiting after 70 hands.
- **Saw:** "60 hands of at least 60", and then "It ends at the next shuffle", where it was still waiting for a play.

### `src/ui/levels/words.test.ts` in the middle of a level > leaving says that the level goes on, and what of it is lost in the middle of a shoe

- **Broke:** in `src/ui/levels/words.ts`, had no words for a single hand.
- **Saw:** "the last 1 hands", where "the last hand" was expected.

### `src/ui/levels/words.test.ts` in the middle of a level > going broke says what’s lent and what’s owed then, and matchsticks cost nothing

- **Broke:** in `src/ui/levels/words.ts`, left out what was owed before.
- **Saw:** "You’ll owe him $1,000", where $1,500 was expected.

### `src/ui/levels/words.test.ts` the report card > never rounds a grade up to its pass mark

- **Broke:** two breaks, one at a time, in `src/ui/levels/words.ts`. Rounded to the nearest percent. Then rounded down without allowing for how computers divide.
- **Saw:** first, 89.6% became 90%. Then 29% and 57% became 28% and 56%.

### `src/ui/levels/words.test.ts` the report card > says how many were right, wrong and asked for, and they add up

- **Broke:** in `src/ui/levels/words.ts`, counted what was asked for as wrong too.
- **Saw:** "3 wrong, 1 asked for", where 2 wrong was expected.

### `src/ui/levels/words.test.ts` the report card > says in numbers what wasn’t enough, and names a skill instead of the grade it’s about

- **Broke:** three breaks, one at a time, in `src/ui/levels/words.ts`. Said it about the grade for bets as well as about raising. Then never said it about a grade when its skill had failed too. Then said it twice about the decks left, early and late.
- **Saw:** first, a line too many. Then "Your bets were 80% right" was missing, where raising alone wouldn't have been enough. Then a line too many again.

### `src/ui/levels/words.test.ts` the report card > says which lines leave out the first hands, and nothing when none does

- **Broke:** two breaks, one at a time. In `src/progress/report-card.ts` and `words.ts`, named the lines for the decks left as well. Then counted help that's there all level too.
- **Saw:** first, "the true counts and the decks left", where only the true counts were expected. Then a sentence at level 6, where none was. The first wasn't noticed until a level with those lines was tried.

### `src/ui/levels/words.test.ts` the report card > says what help comes back, or how to use what never went

- **Broke:** in `src/ui/levels/words.ts`, said that every aid comes back for 20 hands.
- **Saw:** the bet advice was "there for the first 20 hands" at a level where it never goes away.

### `src/ui/levels/words.test.ts` the report card > says how often help was asked for, because that’s a wrong answer each time

- **Broke:** two breaks, one at a time, in `src/ui/levels/words.ts`. Said it about help that was never asked for. Then didn't know the word "once".
- **Saw:** "You asked for help with a bet 0 times", and then "1 times".

### `src/ui/levels/words.test.ts` the report card > gives the chance of going broke as finely as it’s known, and never as nothing

- **Broke:** two breaks, one at a time, in `src/ui/levels/words.ts`. Left out "Less than 1%". Then rounded 99.5% up.
- **Saw:** "About 0%", and then "About 100%".

### `src/ui/levels/words.test.ts` the report card > keeps what was won apart from what was lent

- **Broke:** in `src/ui/levels/words.ts`, didn't mention what Earl had lent.
- **Saw:** that line was missing.

### `src/ui/levels/words.test.ts` what went wrong > is said with what was right: a count

- **Broke:** in `src/ui/levels/words.ts`, swapped what the player said with what it was.
- **Saw:** "you said +4, and it was +5", where it was the other way around.

### `src/ui/levels/words.test.ts` what went wrong > is said with what was right: a bet

- **Broke:** two breaks, one at a time, in `src/ui/levels/words.ts`. Called every count a true count. Then said that the smallest bet was right too at a good count.
- **Saw:** "at a true count of +3" at level 5, and then "Right: $5, or $10 or more".

### `src/ui/levels/words.test.ts` what went wrong > is said with what was right: a play, and why when it’s the count

- **Broke:** two breaks, one at a time, in `src/ui/levels/words.ts`. Left out "soft". Then gave the reason for the other play.
- **Saw:** "You hit 19 against an 8", and then "stand, because the true count was below 0".

### `src/ui/levels/words.test.ts` what went wrong > is said with both plays that were right, where the count is on either side of the line

- **Broke:** in `src/ui/levels/words.ts`, gave the reason for only one of them.
- **Saw:** "hit or stand, because the true count was +4 or more", where "close to +4" was expected.

### `src/ui/levels/words.test.ts` what went wrong > is said with both plays that were right, where two charts disagree

- **Broke:** in `src/ui/levels/words.ts`, named only the first.
- **Saw:** "Right: hit", where "hit or split" was expected.

### `src/ui/levels/words.test.ts` what went wrong > is said with what was right: insurance, before the count matters and after

- **Broke:** in `src/ui/levels/words.ts`, gave each of the two reasons for the other.
- **Saw:** the reason for a player who goes by the chart, at level 8.

### `src/ui/levels/words.test.ts` nothing that’s said around a level gives the player a gender

- **Broke:** three breaks, one at a time. In `src/ui/levels/words.ts`, wrote "Your grades come along, sir". In `src/progress/levels.ts`, called level 9 "Full speed, sir". Then wrote "He’ll keep your grades" where only Earl's loan was expected.
- **Saw:** "sir" was found both times, and then a second sentence with "he" in it.

### `src/ui/game/in-a-level.test.ts` walking away from a level > asks for the count first, and only then lets the player go with all of their cash

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Let the player go without asking. Then carried on with the next hand after the answer.
- **Saw:** first, the player was gone, where a question was expected. Then they were asked for a bet, where they should have been gone.

### `src/ui/game/in-a-level.test.ts` walking away from a level > gives back a bet that hasn’t been dealt yet

- **Broke:** in `src/ui/game/sitting.ts`, left it on the table.
- **Saw:** $1,925, where $2,025 was expected.

### `src/ui/game/in-a-level.test.ts` walking away from a level > doesn’t ask again when the count has just been given, or before the first card

- **Broke:** in `src/progress/count-check.ts`, always asked.
- **Saw:** a question before the first card.

### `src/ui/game/in-a-level.test.ts` walking away from a level > hands the next table how many hands there are until the count is asked for

- **Broke:** in `src/ui/game/sitting.ts`, started counting again at every table.
- **Saw:** no question after two hands, where one was due.

### `src/ui/game/in-a-level.test.ts` leaving in the middle of a shoe > is known as that, for whoever walks and for whoever is thrown out

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Forgot about whoever is thrown out. Then didn't say that the dealer had shuffled.
- **Saw:** first, "false" for somebody who had been thrown out after one hand. Then no shuffle at all, where one was expected.

### `src/ui/game/in-a-level.test.ts` leaving in the middle of a shoe > isn’t that once the shoe is over, or when the level is

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Didn't look whether the shoe was over. Then not whether the level was either.
- **Saw:** "true" each time for somebody who was thrown out after the last hand of a shoe.

### `src/ui/game/in-a-level.test.ts` a count check in a level > is written down as an extra one after sitting out, and on walking away

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Took the one after sitting out for an ordinary one. Then the one on walking away.
- **Saw:** "false" where "true" was expected, each time.

### `src/ui/game/in-a-level.test.ts` a count check in a level > isn’t an extra one for somebody who’s thrown out after a hand

- **Broke:** in `src/ui/game/sitting.ts`, took every check on leaving for an extra one.
- **Saw:** "true", where "false" was expected.

### `src/ui/game/in-a-level.test.ts` being thrown out of a level > asks for the count of that hand too, before the door closes

- **Broke:** in `src/ui/game/sitting.ts`, threw them out without asking.
- **Saw:** the player was gone, where a question was expected.

### `src/ui/game/in-a-level.test.ts` being thrown out of a level > is as it was at a table that’s no level: nobody asks

- **Broke:** in `src/ui/game/sitting.ts`, asked at every table.
- **Saw:** a question, where the player should have been gone.

### `src/ui/game/in-a-level.test.ts` the end of a level > comes at a shuffle, once the count has been given, and not before

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Never ended the level. Then ended it before the question.
- **Saw:** first, nobody asked whether the level was over. Then it was asked before the count had been given.

### `src/ui/game/in-a-level.test.ts` an aid that goes away in the middle of a level > is asked about before every hand, and its going is said once

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Never changed the aids. Then said that it had gone before every hand.
- **Saw:** first, the running count was still there in the third hand. Then its going was said again in the fourth.

### `src/ui/game/in-a-level.test.ts` help with an answer > is written down with the bet, the play and the true count

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Took an aid that's always there for no help. Then took one that could be asked for as asked for.
- **Saw:** "bet: no" where "always there" was expected, and then "asked for" where "no" was.

### `src/ui/game/in-a-level.test.ts` help with an answer > is written down with insurance, which is part of the play advice

- **Broke:** in `src/ui/game/sitting.ts`, looked at the bet advice instead.
- **Saw:** "insurance: no", where "asked for" was expected.

### `src/ui/game/in-a-level.test.ts` help with an answer > that was asked for counts for the next move, and for a true count all through the hand

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Forgot by the time of the question that the true count had been asked for. Then never forgot it.
- **Saw:** "count-check: no" where "asked for" was expected, and then the other way around in the next hand.

### `src/ui/game/in-a-level.test.ts` chips for somebody who has run out are written down as given, and aren’t won

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Didn't write them down. Then left them out of what the player had brought.
- **Saw:** first, the last thing written down was a play. Then the player had won $975, where they had lost $25.

### `src/ui/game/in-a-level.test.ts` somebody who’s broke when enough has been graded is done, and doesn’t have to borrow

- **Broke:** in `src/ui/game/sitting.ts`, always offered the loan.
- **Saw:** "broke", where the last count check was expected.

### `src/ui/game/in-a-level.test.ts` a bet is written down with whether they could have raised: from twice the smallest bet

- **Broke:** in `src/ui/game/sitting.ts`, wanted more than twice the smallest bet.
- **Saw:** "false" with exactly $50, where "true" was expected.

### `src/ui/game/in-a-level.test.ts` a bet is written down with the count it was made at, and 0 before a shuffle

- **Broke:** in `src/progress/note.ts`, wrote down the running count.
- **Saw:** 7, where a true count of 3 was expected.

### `src/ui/game/in-a-level.test.ts` matchsticks are never called dollars, on the table or by a screen reader

- **Broke:** three breaks, one at a time, in `src/ui/game/sitting.ts`. Didn't tell what's said about the hand, then the advice, and then the end, what the money is.
- **Saw:** each time a sentence with "matchsticks" in it was missing. "Advice: bet $2" was there instead.

### `src/ui/game/saved.test.ts` a table that’s left at any moment of a hand > is the same on coming back: what’s on it, what’s been seen, and how the hand comes out

- **Broke:** seven breaks, one at a time, in `src/ui/game/sitting.ts`. After coming back, forgot which aid had just gone. Forgot that the pit boss had asked for a shuffle. Forgot where the hand began. Forgot which of the stranger's lines had been used. Didn't go on when everything had been seen. Saved halfway through a change. Then forgot what a dealer who talks has said already.
- **Saw:** each time a list of the moments that came out differently, such as "a card at a time: bet", where an empty one was expected. The second and fourth weren't noticed at first: the player in this test was thrown out before either could happen. A careful player was added, and a check that both do.

### `src/ui/game/saved.test.ts` a table that’s left at any moment of a hand > is dealt the same cards and asked the same questions after it, however often it’s left

- **Broke:** two breaks, one at a time, in `src/progress/chance.ts`. Started the source of chance for the count checks from the beginning again on coming back. Then all of them.
- **Saw:** the 300 moves didn't match those of the player who had stayed.

### `src/ui/game/saved.test.ts` coming back shows what was already seen at once, and only the rest one by one

- **Broke:** four breaks, one at a time, in `src/ui/game/sitting.ts`. Dealt the whole hand again. Started from the table as it was at the end of the hand. Gave the picture all the cards at once, and then the rest again. Then never let go of what had been seen.
- **Saw:** first, 18 events where 10 was expected. Then a card in the dealer's hand where none was. Then 28 events where 18 was expected. Then 30 events still to be saved, where none was expected.

### `src/ui/game/saved.test.ts` a screen reader hears where things stand on coming back, and never the count in a check

- **Broke:** three breaks, one at a time, in `src/ui/game/sitting.ts`. Said nothing. Then read out an empty table. Then gave the running count while the question was open.
- **Saw:** first, nothing where "Place your bet." was expected. Then "Seat 1: bet $25" before the first card, and then "Running count -3.", where nothing was.

### `src/ui/game/saved.test.ts` a screen reader hears it on coming back with no chips, at insurance, and after the end

- **Broke:** three breaks, one at a time, in `src/ui/game/sitting.ts`. Left out that the chips are gone. Then the question about insurance. Then how the visit ended.
- **Saw:** each time that sentence was missing.

### `src/ui/game/saved.test.ts` nothing on a page that was left changes the one that was opened after it

- **Broke:** in `src/ui/game/sitting.ts`, played on with the saved table itself instead of a copy.
- **Saw:** a bet on the first page changed what the second one would save. It wasn't noticed at first, because the test only looked at the picture.

### `e2e/levels.spec.ts` a new player gets from the title to the first table, and the name stays in the browser

- **Broke:** three breaks, one at a time. In `src/ui/levels/LevelsPage.tsx`, put the name into the address. In `src/ui/levels/playthrough.ts`, never saved anything. Then in `src/ui/game/controls.tsx`, always wrote "Cash".
- **Saw:** first, an address with "&name=" in it, where the list should have been empty. Then "Carry on" was missing after a reload. Then "Cash 200", where "Matchsticks 200" was expected.

### `e2e/levels.spec.ts` a report card with help that was asked for never says that nothing went wrong

- **Broke:** in `src/ui/levels/ReportCard.tsx`, said so whenever help had been asked for.
- **Saw:** "Nothing at all." was there.

### `e2e/levels.spec.ts` a report card has a sign in front of everything it judges, and not only a color

- **Broke:** in `src/ui/levels/levels.css`, left the grades out of the rule for the check mark. That had happened by accident, and only somebody looking at the page noticed.
- **Saw:** "nothing" in front of the count and the plays, where ✓ was expected.

### `e2e/levels.spec.ts` every page has this player’s own numbers on it, and not some other ones

- **Broke:** eight breaks, one at a time. In `src/ui/levels/BeforeLevel.tsx`, left out what Earl lends, and then the help that had come back. In `ReportCard.tsx`, said lost for won, worked out the chance of going broke from the cash that's left, wrote "Needs 90%" everywhere, and named the level where the game began. In `Montage.tsx`, said that the weeks had paid all of the cash. Then in `LevelsPage.tsx`, said "From the top" at the end of the real game. In session 16, in `src/ui/levels/BeforeLevel.tsx`, forgot the help that’s back when saying what’s new.
- **Saw:** each time the page had something else where the player's own number was expected, such as "you won $10,765.50" for a loss. Then “nobody tells you what to bet any more” on a try where somebody does.

### `e2e/levels.spec.ts` every level has a table of its own: how fast, with whom, and for how much

- **Broke:** four breaks, one at a time. In `src/ui/levels/LevelTable.tsx`, dealt every level slowly. In `LevelsPage.tsx`, forgot the speed that was asked for. Then in `LevelTable.tsx`, made every smallest bet $5. Then in `src/ui/levels/playthrough.ts`, put four others at every table.
- **Saw:** "slow" at level 1, where "tap" was expected. Then "full" where "slow" was. Then "Add 5 matchsticks" as the first chip in the kitchen, where 1 was. The last one got through once, because the others bet one after another and nobody had yet. The test waits for the player’s own chip now, which comes after all of theirs, and it saw five bets in the kitchen every time, where one was expected.

### `e2e/levels.spec.ts` a table in the middle of a game belongs to that game, and so does what’s behind its settings

- **Broke:** six breaks, one at a time, in `src/ui/levels/LevelTable.tsx`. Named the level where the game began. Forgot the help that had come back. Let the speed of a level be changed. Left out what was owed before. Put Dub into every pit. Then in `LevelsPage.tsx`, showed the pit boss as watching when an older game had switched them off. In session 16, two more in `LevelTable.tsx`: forgot the help that’s back when saying what’s new, and told everybody what leaving a shoe costs.
- **Saw:** "Level 1" at level 7. Then no bet advice in the list. Then no "Dealing speed: Slow". Then "You’ll owe him $1,000", where $1,700 was expected. Then Dub hung up instead of Mr. Pruitt. Then "Off" wasn't chosen. Then “nobody tells you what to bet any more” with that help on the table, and “if you leave during a shoe” without a pit boss.

### `e2e/levels.spec.ts` no two new games are dealt the same cards, unless somebody asks for that

- **Broke:** two breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Began every game with the same seed. Then didn't look at the one in the address.
- **Saw:** 1 seed, where 4 were expected. Then another seed than the 12 that was asked for.

### `e2e/levels.spec.ts` reduce motion goes for every page there is, from the title to a second tab

- **Broke:** two breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Didn't tell the title. Then didn't tell a scene.
- **Saw:** "full", where "reduced" was expected.

### `e2e/levels.spec.ts` the first cards can be chosen for a level that’s being tried out

- **Broke:** in `src/ui/levels/LevelsPage.tsx`, didn't hand on the chosen cards.
- **Saw:** other cards than the 10 and the 5 that were asked for.

### `e2e/levels.spec.ts` a report card says which lines leave out the hands with help, and nothing when none does

- **Broke:** three breaks, one at a time. In `src/ui/levels/ReportCard.tsx`, forgot what had come back. In `src/progress/report-card.ts` and `words.ts`, named the lines for the decks left too. Then in `levels.css`, kept the sentence on one line.
- **Saw:** first, nothing at level 7 with the true count back. Then "and the decks left" was in it. Then it was cut off on the small phone.

### `e2e/levels.spec.ts` the name can be typed with nothing on top of the question

- **Broke:** in `src/ui/StorySound.css`, left the mute button at the top left on a phone.
- **Saw:** failed in the phone window: the button was on top of the question. Passed on desktop.

### `e2e/levels.spec.ts` the title of the game opens without fetching the table

- **Broke:** in `src/ui/levels/LevelsPage.tsx`, imported the table right away.
- **Saw:** `LevelTable` and `AbstractRenderer` were fetched, where nothing like them was expected.

### `e2e/levels.spec.ts` a page that’s closed in the middle of a hand opens at the same hand, bet and all

- **Broke:** three breaks, one at a time. In `src/ui/game/sitting.ts`, didn't give the picture the table as it was. In `src/ui/levels/playthrough.ts`, opened a new table. Then in `src/ui/Table.tsx`, didn't describe what was already there.
- **Saw:** first, 1 chip in the picture where 4 was expected. Then $2,000 instead of $1,900. Then nothing said about anybody's cards.

### `e2e/levels.spec.ts` closing the page is no way out of a count check, or of a wrong answer

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Forgot the question on coming back. Then forgot only the answer.
- **Saw:** first, no question. Then the question was open again, where "It’s −2, and you said 0." was expected.

### `e2e/levels.spec.ts` walking away from a level asks for the count first, and only loses the shoe that’s left

- **Broke:** four breaks, one at a time. In `src/ui/game/sitting.ts`, let the player go without asking. In `src/ui/levels/LevelTable.tsx`, didn't say what comes along. In `src/progress/story.ts`, started a new report card at every table. Then in `LevelTable.tsx`, didn't say what's lost.
- **Saw:** first, no question. Then that sentence was missing. Then "0 hands of at least 60", where the shoes before were expected. Then "the count starts at 0", where "but for the last 3 hands" was.

### `e2e/levels.spec.ts` a passed level shows its grades, pays, and leads to the next one

- **Broke:** three breaks, one at a time. In `LevelTable.tsx` in `src/ui/levels/`, offered another table at the end. In `playthrough.ts`, didn't save after the money was paid. Then in `ReportCard.tsx`, left out the chance of going broke.
- **Saw:** first, there was no "See how you did". Then the $6,000 were gone after a reload. Then "Less than 1%" was missing.

### `e2e/levels.spec.ts` a failed level says what was wrong, and brings back the help for it and no other

- **Broke:** four breaks, one at a time. In `src/progress/report-card.ts`, brought back the true count for bets. In `ReportCard.tsx` in `src/ui/levels/`, made "Show the other" do nothing. Then took the reason away from the button that goes on. Then in `playthrough.ts`, left the help out at the table.
- **Saw:** first, the bet advice wasn't promised. Then 5 mistakes were still all there was to see. Then the button had no description. Then there was no bet advice at the table.

### `e2e/levels.spec.ts` an aid that goes away says so, and what asking for it costs

- **Broke:** four breaks, one at a time. In `src/ui/game/Game.tsx`, didn't say it. In `Game.css`, moved it down on the phone. In `controls.tsx`, left out what asking costs. Then in `sitting.ts`, said it all through the next hand.
- **Saw:** first, the sentence was missing. Then it covered "Cash $230" in the phone window. Then the button only said what the aid is. Then it was still there after the deal.

### `e2e/levels.spec.ts` a game that’s opened in another tab stops in the first, and can be taken back

- **Broke:** three breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Never looked whether another tab had it. Then made "Play here instead" do nothing. Then showed the club while playing in Reno.
- **Saw:** first, the first tab was still at the table. Then it stayed at "You’re playing somewhere else". Then "club", where "reno" was expected.

### `e2e/levels.spec.ts` a damaged save starts fresh and says so, and the sound stays as it was

- **Broke:** two breaks, one at a time. In `src/progress/save.ts`, took a damaged save for none at all. Then in `src/ui/levels/LevelsPage.tsx`, emptied the storage before a new game.
- **Saw:** first, nothing said that it was damaged. Then the volumes were gone.

### `e2e/levels.spec.ts` starting over asks first, and keeping the game keeps all of it

- **Broke:** three breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Never asked. Then deleted the old game before there was a new name. Then didn't say what's owed.
- **Saw:** first, no question. Then nothing was saved, where Sam's game was expected. Then "and you owe Earl $650" was missing.

### `e2e/levels.spec.ts` a browser that saves nothing still plays, and says that it doesn’t

- **Broke:** two breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Didn't expect that the browser could refuse. Then didn't say it.
- **Saw:** first, an empty page. Then the sentence was missing.

### `e2e/levels.spec.ts` an old tab with the title never writes over a game that was begun since

- **Broke:** two breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Didn't look again once the name was typed. Then forgot the name while asking.
- **Saw:** first, a new game had taken the place of Sam's. Then the name was empty, where "Lee" was expected.

### `e2e/levels.spec.ts` a browser that’s full plays on, says so at the table, and isn’t taken for another tab

- **Broke:** three breaks, one at a time. In `src/ui/levels/LevelTable.tsx`, didn't say it at the table. Then in `LevelsPage.tsx`, forgot the game on leaving. Then didn't say it beside the title.
- **Saw:** the warning was missing each time, first at the table and then beside the title. Before the title had a warning, forgetting the game gave $2,000 where $1,975 was expected.

### `e2e/levels.spec.ts` a game from a newer version isn’t written over by one that was open all along

- **Broke:** in `src/ui/levels/LevelsPage.tsx`, began the level again without looking at what was there.
- **Saw:** nothing said that there's a newer game, because it was gone.

### `e2e/levels.spec.ts` a table that can’t be fetched says so, and nothing is lost

- **Broke:** in `src/ui/levels/LevelsPage.tsx`, let the failure through.
- **Saw:** an empty page, where "The table didn’t load" was expected.

### `e2e/levels.spec.ts` the settings at a level switch off the pit boss for good, and start it over

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelTable.tsx`, made "Start this level over" do nothing. Then in `src/ui/settings.ts`, kept no setting after the page was closed. In session 16, in `LevelTable.tsx`, told everybody what leaving a shoe costs.
- **Saw:** "try 2" was missing. Then the pit boss was back. Then “if you leave during a shoe” was still there with the pit boss off.

### `e2e/levels.spec.ts` leaving a level for the title loses nothing

- **Broke:** in `src/ui/levels/LevelsPage.tsx`, deleted the game on leaving.
- **Saw:** no "Carry on, Sam".

### `e2e/levels.spec.ts` a scene can come before a level, and goes on at the same line after closing the page

- **Broke:** four breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Didn't keep the bookmark. Then never went past the scene. Then showed the scene again on the second try. Then offered to begin again at the level they had got to.
- **Saw:** first, the scene began again. Then it was still there, where the page before level 3 was expected. Then the scene was there, where "Level 3, try 2" was expected. Then there was no "Begin again at level 3".

### `e2e/levels.spec.ts` every page around a level fits, scrolls when it has to, and has a way on that’s big enough

- **Broke:** four breaks, one at a time. In `src/ui/levels/levels.css`, kept the words from scrolling. Made the title bigger on a phone. In `words.ts`, gave one more reason for a failed level. Then in `Screen.tsx`, never said that there's more below.
- **Saw:** the first wasn't noticed at first, because the button could still scroll the page. Now the wheel is tried too, and it moved nothing. The next two each cut off the title in the phone window. Then "More below" was missing.

### `e2e/levels.spec.ts` a phone held upright is asked to turn, between the tables too

- **Broke:** two breaks, one at a time, in `src/ui/levels/Screen.tsx`. Didn't ask. Then let the page under it be used.
- **Saw:** first, the sentence was missing. Then a key had taken the player to the table.

### `e2e/sound.spec.ts` every level has the sound of the room it’s played in, on its page and at its table

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelTable.tsx`, put every table into the club. Then in `LevelsPage.tsx`, every page before one.
- **Saw:** the club was heard in the kitchen each time.

### `e2e/sound.spec.ts` the title, the name and the question before starting over have the sound of the kitchen

- **Broke:** two breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Put the title into the club. Then gave a scene no place.
- **Saw:** first, the club was heard on the title. Then nothing was heard in the scene.

## Levels 1 and 2, and the lessons

The breaks are made one at a time, each in a copy of the project.

### `src/every-word.test.ts` every word outside the scenes > leaves open whether the player is a man or a woman

- **Broke:** three breaks, one at a time. In a lesson, had Earl say “son”. Then in `src/ui/levels/words.ts`, called the player a man. Then on the button that skips a lesson, wrote “sir”.
- **Saw:** each time a list with the file, the text and the word, where an empty list was expected: “son” is said to somebody, “man” and “his” would give the player a gender, and “sir” is said to somebody.

### `src/every-word.test.ts` every word outside the scenes > is read in every folder that has words in it, and each exception is still there

- **Broke:** two breaks, one at a time. In `pit-words.ts`, reworded a line that has an exception. Then in the test itself, left out the files that end in .ts.
- **Saw:** first, the line that isn’t there any more. Then 0 pieces of text in `src/table`, where more than 50 were expected.

### `src/every-word.test.ts` every word outside the scenes > is found wherever it can be written

- **Broke:** two breaks, one at a time. In the test itself, didn’t read the words between tags. Then in the test itself, missed the beginning of a text with something filled in.
- **Saw:** first, “eight” and “nine” were missing. Then “two” was missing.

### `tools/prove/prove.test.ts` a proof in parts > breaks everything once, and gives the verdict of the whole proof

- **Broke:** two breaks, one at a time. In `tools/prove/scope.ts`, gave all of the work to the first part. Then in `cli.ts`, only looked at the first part when putting them together.
- **Saw:** first, one half broke nothing. Then “grows with the cards” was named as well, a test that’s fine.

### `tools/prove/prove.test.ts` a proof in parts > passes when every test catches something in one of the parts

- **Broke:** in `tools/prove/cli.ts`, only added up the last part.
- **Saw:** “caught 0: adds the cards”, and no “PROVED”.

### `tools/prove/prove.test.ts` a proof in parts > looks deeper too, once the parts are together

- **Broke:** in `tools/prove/cli.ts`, didn’t look deeper once the parts were together.
- **Saw:** “This test caught no break: "adds the cards"”, where “Also breaking: src/engine/hand.ts” was expected.

### `tools/prove/prove.test.ts` a proof in parts > fails without all of its parts, and when one was made for other code

- **Broke:** three breaks, one at a time. In `tools/prove/parts.ts`, was happy with no parts at all. Then didn’t mind that one was missing. Then didn’t notice that the code had changed.
- **Saw:** first, no word about parts that aren’t there. Then none about part 1. Then a verdict, where “Part 2 was made for other code” was expected.

### `tools/prove/prove.test.ts` work is dealt out evenly, and every file goes to exactly one part

- **Broke:** three breaks, one at a time. In `tools/prove/scope.ts`, dealt out the lightest files first. Then left out a file that weighs nothing. Then dealt files of one weight in the order they came in.
- **Saw:** first, one part had 8 more to do than another, where 2 is the most. Then five files instead of six. Then the same files were dealt another way when they came in another order.

### `tools/simulator/game.test.ts` a deck with one card gone > never deals that one, and leaves the others to chance

- **Broke:** two breaks, one at a time. In `tools/simulator/game.ts`, left the card where it was. Then took the first card of that kind instead of always the same one, which leaves too few of them near the top.
- **Saw:** first, a 9 was burned, and not the 5. Then too many of the other cards came first.

### `src/ui/levels/playthrough.test.ts` what comes before a level > goes on part by part, with the lessons that aren’t needed kept for later

- **Broke:** two breaks, one at a time. In `src/ui/levels/playthrough.ts`, forgot what’s known at the next part. Then stayed at the same part.
- **Saw:** first, nothing was known any more. Then part 0, where part 1 was expected.

### `src/ui/levels/playthrough.test.ts` what comes before a level > is all over at once for somebody who knows what the level teaches

- **Broke:** in `src/ui/levels/playthrough.ts`, skipped the level without saving it.
- **Saw:** level 1, after opening the page again.

### `src/ui/lessons/lesson.test.ts` coming back in the middle of a lesson > finds the same words, buttons and cards at every step of every lesson

- **Broke:** three breaks, one at a time. In `src/ui/lessons/lesson.ts`, came back to a hand that hadn’t been played to its end. Then came back with another card for the dealer than the one that was picked. Then came back with only the first of the hands from the same deck.
- **Saw:** first, in the second step of the lesson about aces, the dealer’s second card was still face down. Then in the second step of the one about low and high cards, the dealer had a 7 and not the king. Then in the third step of “A whole hand”, the hand hadn’t been played.

### `src/ui/lessons/lesson.test.ts` coming back in the middle of a lesson > starts over with a bookmark that makes no sense

- **Broke:** in `src/ui/lessons/lesson.ts`, let a bookmark through that’s one past the end.
- **Saw:** the lesson crashed: there was nothing to say in a step that isn’t there.

### `src/ui/lessons/lesson.test.ts` nothing can be pressed before the cards have landed, and nothing twice

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson.ts`, took an answer while cards were still on their way. Then went on before the hand was over.
- **Saw:** first, the question was gone, with an answer taken. Then step 2, where step 1 was expected.

### `src/ui/lessons/lesson.test.ts` somebody who can’t wait sees the rest of the cards at once

- **Broke:** in `src/ui/lessons/lesson.ts`, made a tap on the table do nothing.
- **Saw:** the buttons were still waiting for the cards.

### `src/ui/lessons/lesson.test.ts` a wrong play costs nothing: it says why, that button is off, and the hand is still there

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson.ts`, played whatever was pressed. Then said how it ends before the cards did.
- **Saw:** first, a hit was played, where “Not that.” was expected. Then “There you go.” was there with the dealer’s card still face down.

### `src/ui/lessons/lesson.test.ts` insurance has buttons of its own, and taking it is wrong

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson.ts`, offered hit and stand instead. Then took either answer.
- **Saw:** first, the wrong buttons. Then “Next”, where a button that has been tried was expected.

### `src/ui/lessons/lesson.test.ts` picks that all have to be tried go on from the same hand, in any order

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson.ts`, didn’t deal the hand again for the second one. Then went on after the first one.
- **Saw:** first, nothing came after the second pick. Then only the way on was there, and not the other pick.

### `src/ui/lessons/lesson.test.ts` one right pick: the others say why not, and only the right one goes on

- **Broke:** in `src/ui/lessons/lesson.ts`, took any pick for the right one.
- **Saw:** a check mark at the wrong pick.

### `src/ui/lessons/lesson.test.ts` calling cards asks about each one that can be seen, and waits for the right answer

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson.ts`, called a middle card a high one. Then in `lesson-table.ts`, passed over the face-down card when it was turned over.
- **Saw:** first, “It’s high.” about an 8. Then the hand was over before the last card was asked about.

### `src/ui/lessons/lesson.test.ts` card values are on the table only in the steps that ask for them

- **Broke:** in `src/ui/lessons/lesson.ts`, showed the card values in every step.
- **Saw:** they were there in all six steps, where only the second has them.

### `src/ui/lessons/lesson.test.ts` it says where it is, and who’s talking

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson.ts`, had Lorraine teach whatever says nothing about who does. Then never told the page how far the player is.
- **Saw:** first, Lorraine, where Earl was expected. Then no bookmark had been kept.

### `src/ui/lessons/lessons.test.ts` every lesson > has a why, a show and a try, no more than two short sentences at a time, and a source

- **Broke:** three breaks, one at a time. In the lesson about doubling, said that a 9 is doubled “only” against a 3 through 6, which isn’t so in every chart. Then in the lesson about aces, let Earl say three sentences at once. Then in `counting-math.md`, renamed the section about insurance.
- **Saw:** first, a line naming the sentence: it says “only”, and nothing is known about the other cards. Then “has 3 sentences. Two is the most.”. Then “There’s no heading in counting-math.md”, for all three steps.

### `src/ui/lessons/lessons.test.ts` every lesson > takes less than 45 seconds, with something to answer within 10

- **Broke:** in `src/table/pace.ts`, had every card take three seconds longer.
- **Saw:** six lessons on the list of those that take too long.

### `src/ui/lessons/lessons.test.ts` every lesson > is part of two to three minutes at its level, and none is left out

- **Broke:** two breaks, one at a time. In `src/ui/levels/parts.ts`, left out the lesson about aces. Then had it twice.
- **Saw:** first, a lesson that no level has. Then three and a half minutes.

### `src/ui/lessons/lessons.test.ts` every lesson > asks for a play that’s the only right one in all three towns, and refuses the others

- **Broke:** two breaks, one at a time. In the lesson about aces, asked for a double against a 3, where it’s a hit. Then in the one about doubling, used a hand that the charts disagree on.
- **Saw:** first, a hit was right, and not the double. Then two right answers.

### `src/ui/lessons/lessons.test.ts` whoever does only what the lessons say plays well enough for level 1

- **Broke:** in the first lesson, forgot to say when to stand.
- **Saw:** 87% of plays right, where more than 97% was expected.

### `src/ui/lessons/lessons.test.ts` the check on lessons > has nothing to say about a good one, and names what’s wrong with any other

- **Broke:** two breaks, one at a time. In `src/ui/lessons/problems.ts`, didn’t mind the order of the parts. Then nor a part that’s missing.
- **Saw:** first, no problem, where one was expected. Then the same for the missing part.

### `src/ui/lessons/lessons.test.ts` the check on lessons > counts the sentences in everything that’s said, and the words in each

- **Broke:** two breaks, one at a time. In `src/ui/lessons/problems.ts`, didn’t read what’s said after a wrong play. Then let one word more through.
- **Saw:** first, one of the six lessons with a sentence too many got through. Then so did a sentence of 15 words.

### `src/ui/lessons/lessons.test.ts` the check on lessons > wants a source that’s there for anything with a number in it

- **Broke:** in `src/ui/lessons/problems.ts`, only looked for numbers in what’s said first.
- **Saw:** a number without a source got through.

### `src/ui/lessons/lessons.test.ts` the check on lessons > holds every rule against every chart, for one deck to six

- **Broke:** two breaks, one at a time. In `src/ui/lessons/problems.ts`, left out the charts for a dealer who stands on soft 17. Then took doubling after a split for granted.
- **Saw:** first, 11 against an ace passed for a double everywhere. Then so did splitting 2s against a 3.

### `src/ui/lessons/lessons.test.ts` the check on lessons > reads what’s said, and wants a rule for whatever is done against some cards

- **Broke:** three breaks, one at a time. In `src/ui/lessons/problems.ts`, didn’t understand “or higher”. Then didn’t mind an “only”. Then only compared the cards, and not the play.
- **Saw:** first, 7, where 7 to an ace was expected. Then no problem with a sentence that says “only”. Then none with “Hit 9 against a 3 through 6.” either.

### `src/ui/lessons/lessons.test.ts` the check on lessons > wants one right pick, room for each, and cards to come only for a hand that holds

- **Broke:** two breaks, one at a time. In `src/ui/lessons/problems.ts`, let two right picks through. Then let a name through that doesn’t fit.
- **Saw:** first, no problem, where one was expected. Then the same for the long name.

### `src/ui/lessons/skip-test.test.ts` the hands > each have one right answer, in every chart there is and in all three towns

- **Broke:** two breaks, one at a time. In `src/ui/lessons/skip-test.ts`, asked about 11 against an ace, where charts disagree. Then had the wrong answer down as the right one.
- **Saw:** first, a list of charts that say to hit. Then the same for a 12 against a 3, in every chart.

### `src/ui/lessons/skip-test.test.ts` the hands > cover hitting and standing, doubling, splitting and insurance

- **Broke:** in `src/ui/lessons/skip-test.ts`, put a pair with the doubles.
- **Saw:** one pair where two were expected.

### `src/ui/lessons/skip-test.test.ts` who passes > hardly anybody who guesses, and nobody who only knows to hit below 17

- **Broke:** in `src/ui/lessons/skip-test.ts`, passed anybody with eight right.
- **Saw:** 1 in 56 passed by guessing, where less than 1 in 2,000 was expected.

### `src/ui/lessons/skip-test.test.ts` who passes > nobody with a habit that would fail them at level 2, however well they know the rest

- **Broke:** three breaks, one at a time. In `src/ui/lessons/skip-test.ts`, asked for ten right and nothing else, as it was at first. Then let nobody slip once on when to hit. Then asked about a ten only once.
- **Saw:** first, somebody who never hits a 15 or 16 passed. Then nobody passed who had slipped once. Then somebody passed who won’t hit against a ten.

### `src/ui/lessons/skip-test.test.ts` who passes > everybody who knows the chart for some other game that’s played a lot

- **Broke:** in `src/ui/lessons/skip-test.ts`, asked about splitting against a ten, as it did at first.
- **Saw:** the hand with the ten, on a list that should have been empty.

### `src/ui/lessons/skip-test.test.ts` who passes > nearly everybody who knows the chart, even if they slip now and then

- **Broke:** in `src/ui/lessons/skip-test.ts`, asked for eleven right.
- **Saw:** 88 in 100 passed, where more than 94 were expected.

### `src/ui/lessons/skip-test.test.ts` who passes > ten right of twelve, and not nine

- **Broke:** in `src/ui/lessons/skip-test.ts`, asked for more than the pass mark.
- **Saw:** ten right wasn’t enough.

### `src/ui/lessons/skip-test.test.ts` at the end it says how many were right, and kindly what to work on

- **Broke:** in `src/ui/lessons/skip-test.ts`, named what went well as what to work on.
- **Saw:** the wrong subjects in five of seven texts.

### `src/ui/lessons/skip-test.test.ts` every hand belongs to a lesson that teaches exactly that

- **Broke:** two breaks, one at a time. In `src/ui/lessons/skip-test.ts`, sent somebody who gets ace-4 wrong to the lesson that doesn’t have it. Then renamed a lesson without its line in the score.
- **Saw:** first, the lesson about doubling says nothing on ace-4. Then “Aces” in the score, where the lesson is called “Soft hands”.

### `src/ui/lessons/skip-test.test.ts` taking it > all twelve right goes to level 2, and too few to the lessons

- **Broke:** two breaks, one at a time. In `src/ui/lessons/skip-test.ts`, sent whoever passed to the lessons too. Then forgot which lessons aren’t needed.
- **Saw:** first, “to the lessons”, where “to level 2” was expected. Then all the lessons, where two weren’t needed.

### `src/ui/lessons/skip-test.test.ts` taking it > somebody who would rather be taught doesn’t have to guess first

- **Broke:** in `src/ui/lessons/skip-test.ts`, tested everybody.
- **Saw:** nobody got to the lessons.

### `src/ui/lessons/skip-test.test.ts` taking it > nothing on the way says whether an answer was right

- **Broke:** in `src/ui/lessons/skip-test.ts`, showed a check mark after a right answer.
- **Saw:** a check mark in the middle of the test.

### `src/ui/lessons/skip-test.test.ts` taking it > an answer counts once, and only when the cards have landed

- **Broke:** in `src/ui/lessons/skip-test.ts`, took answers before the cards had landed.
- **Saw:** an answer was kept, where none was expected.

### `src/ui/lessons/skip-test.test.ts` taking it > closing the page in the middle goes on with the same hand, and no answer comes back

- **Broke:** two breaks, one at a time. In `src/ui/lessons/skip-test.ts`, began again every time the page was opened. Then let a bookmark through with more answers than hands.
- **Saw:** first, the first hand, where the fourth was expected. Then the test crashed.

### `e2e/lessons.spec.ts` the plain address is the game, and the table to try things at has one of its own

- **Broke:** two breaks, one at a time. In `src/main.tsx`, opened the table for an address with a town in it. Then had no address for the table at all.
- **Saw:** first, failed in both windows: no “Pull up a chair”. Then no “Deal” at `?table`.

### `e2e/lessons.spec.ts` a new player hears their own name, and goes from the scene to the test and the lessons

- **Broke:** three breaks, one at a time. In `src/ui/levels/LevelsPage.tsx`, had Earl call everybody “You”. Then didn’t keep how far the lesson was. Then gave the lessons before level 1 at the table of level 3.
- **Saw:** first, failed in both windows: it read on to the replies, and “Quillon” never came. Then the first step of the lesson, where the second was expected. Then the bet was “$5”, where “2” was expected.

### `e2e/lessons.spec.ts` passing the test goes to level 2, and failing it says what to work on

- **Broke:** three breaks, one at a time. In `src/ui/levels/LevelsPage.tsx`, gave whoever passed the lessons anyway. Then gave whoever failed every lesson, also the ones they don’t need. Then in `src/ui/lessons/TeachingTable.tsx`, made the result too long for all but the smallest window.
- **Saw:** first, failed in both windows: no scene from before level 2. Then “Hit or stand”, where “Doubling” was expected. The last one was only noticed once in twelve times, because everything still fits until it’s drawn for the bigger window. The test waits for that now, and it failed in both windows every time: something was cut off.

### `e2e/lessons.spec.ts` every lesson can be done to its end by thumb, or with the keyboard alone

- **Broke:** six breaks, one at a time. In `src/ui/lessons/TeachingTable.tsx`, forgot the keys for the plays. Then left out Double on the phone. Then didn’t know the plus on the keyboard. Then made Enter do nothing with a bet. Then turned around the count to bet by. Then left out the table of bets.
- **Saw:** first, failed on desktop only: the lesson about aces stayed at its first question. Then failed in the phone window only: there was no button to double with. Then on desktop, it waited for the next card. The fourth one wasn’t noticed at first, because the button to bet had the focus and pressed itself. The test now takes the focus away first, and it failed on desktop: “Make your bet” stayed. The orchestrator’s check found that nothing noticed the last two. The test now looks at both in every step of every lesson, and it failed in both windows: “Running count −1”, where “+1” was expected, and then an empty list, where four bets were expected.

### `e2e/lessons.spec.ts` there’s something to answer within 10 seconds of a lesson opening

- **Broke:** in `src/ui/lessons/TeachingTable.tsx`, had every card wait for a tap. In session 16, when the best of three openings began to count, dealt the lessons at the speed of level 6.
- **Saw:** failed in both windows: no button could be pressed. Then a lesson took longer than 10 seconds in each of its three openings.

### `e2e/lessons.spec.ts` in every step of every lesson the words fit, and nothing is on top of the cards

- **Broke:** six breaks, one at a time. In `src/ui/lessons/Teaching.css`, let three buttons run out of the window on the narrowest phone, as they did at first. Then made the cards on the buttons too high for a desktop, as they were at first. Then made the words so wide that they covered a card. Then let the button under the number strip get too small for a thumb. Then in `src/ui/lessons/TeachingTable.tsx`, laid the count over the words, as it was at first. Then kept the numbers on the strip as far apart on every phone, as they were at first too.
- **Saw:** first, “+1 is outside the window”, 568 wide, and only there. Then “A five is outside the window” on desktop. Then “the words are on top of something” in the phone window. Then a button of 150 by 41 there, where 44 is the least. The last one wasn’t noticed until the test looked at the count too: “Running count +1 is under the words”. The same goes for the numbers: “−1 is cut off”, 667 wide.

### `e2e/lessons.spec.ts` every button says what it does, or why it can’t be pressed, and nothing before the cards are there

- **Broke:** six breaks, one at a time. In `src/ui/lessons/TeachingTable.tsx`, dealt slowly. Then didn’t listen to a tap on the table. Then said nothing about what a button does. Then told whoever tries the same button twice that they have, on top of what Earl says. Then in `src/ui/lessons/Teacher.tsx`, always drew Earl the same way. Then had him look away from the table.
- **Saw:** first, failed in both windows: the table said “slow”. Then the buttons were still waiting for the cards. Then nothing, where “Take one more card.” was expected. Then failed in the phone window only: “You tried that one.” was there as well. Then the same drawing while the cards are on their way and after. Then the green shade of his cap was on the wrong side.

### `e2e/lessons.spec.ts` a chip under the mouse never says that the money is gone while the table is being cleared

- **Broke:** in `src/ui/game/controls.tsx`, said that the money is gone while the table is being cleared, as it was at first.
- **Saw:** failed on desktop, the only window it’s for: “That’s all you have.” was in the list of everything the note had said, at each of the three questions.

### `e2e/lessons.spec.ts` the keyboard ends up on the way on, but never on a play that could be made by mistake

- **Broke:** two breaks, one at a time. In `src/ui/lessons/TeachingTable.tsx`, never put the keyboard on Next. Then in `src/ui/game/use-focus.ts`, put it on the first play when there are cards to play.
- **Saw:** first, failed in both windows: the keyboard was nowhere. Then it was on Hit, where it should be on all of them together.

### `e2e/lessons.spec.ts` answers that have been tried are off, and each has its own card or number

- **Broke:** two breaks, one at a time. In `src/ui/lessons/TeachingTable.tsx`, left a card on that had been tried. Then drew the same card on both buttons.
- **Saw:** first, failed in both windows: it could still be pressed. Then one picture, where two were expected.

### `e2e/lessons.spec.ts` with reduce motion on, no card flies across a lesson’s table

- **Broke:** in `src/ui/lessons/TeachingTable.tsx`, didn’t tell the table.
- **Saw:** failed in both windows: up to 14 pictures of a card on its way, where nothing should have changed.

### `e2e/lessons.spec.ts` a wrong answer says why, costs nothing, and the right one is still there

- **Broke:** two breaks, one at a time. In `src/ui/lessons/Teaching.css`, took away the sign in front of a wrong answer. Then left the button on that had been tried.
- **Saw:** first, failed in both windows: no “✕”. Then the button could be pressed again.

### `e2e/lessons.spec.ts` another try at a level has its lessons again, to skip, and not its scene or its test

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelsPage.tsx`, showed the scene and the test again. Then had no way to skip a lesson.
- **Saw:** first, failed in both windows: the scene, where “Hit or stand” was expected. Then there was no way past the first lesson.

### `e2e/lessons.spec.ts` a lesson holds still while the phone is upright, and goes on from there

- **Broke:** three breaks, one at a time. In `src/ui/lessons/TeachingTable.tsx`, listened to the keyboard behind the cover. Then didn’t ask anybody to turn their phone. Then left what’s behind the cover within reach.
- **Saw:** first, failed in both windows: the lesson had answered. Then nobody was asked to turn the phone. Then the Tab key got to a button behind the cover.

### `e2e/lessons.spec.ts` cards on their way to a lesson wait while the phone is upright

- **Broke:** in `src/ui/lessons/TeachingTable.tsx`, dealt on behind the cover.
- **Saw:** failed in both windows: all four cards had been dealt when the phone was turned back.

### `e2e/lessons.spec.ts` with reduce motion on, and with the sound off, a lesson is the same lesson

- **Broke:** two breaks, one at a time. In `src/ui/lessons/TeachingTable.tsx`, let a click move the keyboard to the mute button, as it did at first. Then left everything moving around the table.
- **Saw:** first, failed on desktop only: Enter had switched the sound off, and the lesson was where it was. Then the table wasn’t still.

### `e2e/lessons.spec.ts` holding a key down never goes past something that hasn’t been read

- **Broke:** two breaks, one at a time. In `src/ui/lessons/TeachingTable.tsx`, went on for as long as the key was held. Then let the first press count twice, as it did at first.
- **Saw:** first, failed on desktop: two steps further than where it should be. Then the same, after a single press.

### `e2e/lessons.spec.ts` the kitchen looks like a kitchen, and a casino like a casino

- **Broke:** two breaks, one at a time. In `src/table/table-look.ts`, gave the kitchen a casino’s table. Then played for chips on the oilcloth.
- **Saw:** first, failed in both windows: the cloth was green. Then the bet was as red as a chip.

### `e2e/lessons.spec.ts` the table is fetched while the first scene plays, and not before

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelsPage.tsx`, only fetched the table once somebody needs it. Then in `src/main.tsx`, fetched it together with the title.
- **Saw:** first, failed in both windows: it was never fetched. Then it was there before anybody had typed a name.

### `e2e/lessons.spec.ts` a lesson that can’t be fetched says so, and is there again once it can be

- **Broke:** in `src/ui/levels/LevelsPage.tsx`, let the failure through.
- **Saw:** failed in both windows: an empty page, where “The table didn’t load” was expected.

### `e2e/lessons.spec.ts` level 1 can be passed at the table, and leads on from there

- **Broke:** two breaks, one at a time. In `src/progress/levels.ts`, asked for 99% of plays. Then played it again although it was passed.
- **Saw:** first, failed in both windows: “Not this time”. Then the lessons again, where the scene before level 2 was expected.

### `e2e/lessons.spec.ts` level 1 can be failed at the table, and leads on from there

- **Broke:** two breaks, one at a time. In `src/progress/levels.ts`, asked for 10% of plays. Then had no lessons before another try.
- **Saw:** first, failed in both windows: “You passed”. Then the page before the level, where “Hit or stand” was expected.

### `e2e/lessons.spec.ts` level 2 can be passed at the table, and leads on from there

- **Broke:** in `src/progress/levels.ts`, asked for 99% of counts.
- **Saw:** failed in both windows: “Not this time”.

### `e2e/lessons.spec.ts` level 2 can be failed at the table, and leads on from there

- **Broke:** in `src/progress/levels.ts`, asked for 10% of counts.
- **Saw:** failed in both windows: “You passed”.

## The club in Hot Springs, and going broke

The breaks are made one at a time, each in a copy of the project.

### `src/story/read.test.ts` a loan is only talked about in a scene that lends, with both amounts and with what a shuffle does

- **Broke:** five breaks, one at a time. In `src/story/read.ts`, let any scene talk about a loan. Then was happy with only one of the two amounts. Then measured the line as if the amount were short. Then let a scene lend money that says the same after a shuffle. Then didn’t measure what’s said after a shuffle.
- **Saw:** first, failed: nothing was wrong with a scene that talks about a loan and isn’t one. Then the same for a scene that only says one of the amounts. Then nobody minded a line that only fits with a small amount. Then nobody minded that nothing is said about a shuffle. Then nobody minded that those words were twice as long as they can be.

### `tools/browser-parts/join.test.ts` parts that together ran every test once, and passed, have nothing wrong with them

- **Broke:** two breaks, one at a time. In `tools/browser-parts/join.ts`, took a test that’s only for the other window for a failed one. Then went by Playwright’s own ID for a test, as it did at first.
- **Saw:** first, failed: every test that’s only for one window was called “skipped”, and the job would have been red. Then every test of the second window was “not in the list”, although each had run and passed. It was seen first with the real reports of three parts.

### `tools/browser-parts/join.test.ts` a test that failed, that was only luck, or that no part ran is named

- **Broke:** three breaks, one at a time. In `tools/browser-parts/join.ts`, didn’t mind a test that no part ran. Then let one through that passed on the second try, and one that never finished. Then didn’t tell the two windows apart.
- **Saw:** first, failed: the list of problems was empty, where “No part ran it” was expected. Then nothing was said about the one that only passed on the second try. Then a test that ran on the phone and not on desktop went unnoticed.

### `tools/browser-parts/join.test.ts` parts that don’t belong together are refused

- **Broke:** two breaks, one at a time. In `tools/browser-parts/join.ts`, didn’t mind one that ran twice. Then didn’t listen to a part that says it had an error.
- **Saw:** first, failed: the list of problems was empty, where “Ran 2 times” was expected. Then the same for “Part 1 had an error”.

### `tools/browser-parts/join.test.ts` the pipeline runs every part that it splits the browser tests into, and then joins them

- **Broke:** two breaks, one at a time. In `pull-request.yml`, had the last job wait for something else. Then split the tests into five parts and ran four.
- **Saw:** first, failed: the last job wasn’t waiting for the parts. Then the number of parts wasn’t taken from the list of parts any more.

### `tools/pipeline.test.ts` a job that waits for others gives its verdict when one of them fails, too

- **Broke:** two breaks, one at a time. In `pull-request.yml`, let the verdict on the proof be skipped when a part falls over, as it was at first. Then did the same to the browser tests.
- **Saw:** first, failed: “prove” in a list that should be empty. The orchestrator’s check found that nothing noticed it. Then “e2e” in the same list. On a trial branch that job was skipped, and that counts as passed.

### `tools/pipeline.test.ts` the pipeline runs every part that it splits the proof into, and then asks for the verdict

- **Broke:** two breaks, one at a time. In `pull-request.yml`, left out the fourth part of the proof. Then never asked for the verdict.
- **Saw:** first, failed: parts 1, 2, 3 and 5, where 1 to 4 was expected. Then the last job had no `--join` in it.

### `src/ui/game/dealer-words.test.ts` what the dealer says > is for the club, at every level there

- **Broke:** in `src/ui/game/dealer-words.ts`, had Virgil deal in Reno, and nobody on the last night.
- **Saw:** failed: levels 3, 4 and 6, where 3, 4 and 5 were expected.

### `src/ui/game/dealer-words.test.ts` what the dealer says > is never about the game, so nobody can take it for a hint

- **Broke:** in `src/ui/game/dealer-words.ts`, had Virgil praise a hand.
- **Saw:** failed: the line was named: “Nice hand. That’s all I’ll say.”

### `src/ui/game/dealer-words.test.ts` what the dealer says > has no numbers in it on the first night, a few at the next level, and more on the last

- **Broke:** in `src/ui/game/dealer-words.ts`, put a number in on the first night.
- **Saw:** failed: 1 line in 16 had a number, where none was expected.

### `src/ui/game/dealer-words.test.ts` what the dealer says > is short, and there’s enough of it that nothing comes back all the time

- **Broke:** two breaks, one at a time. In `src/ui/game/dealer-words.ts`, wrote a line that’s too long for a phone. Then wrote one line twice.
- **Saw:** first, failed: the line was named. Then 22 different lines, where 23 were expected.

### `src/ui/game/dealer.test.ts` a dealer who talks > says hello, then something in about half of the hands, and nothing twice too soon

- **Broke:** three breaks, one at a time. In `src/ui/game/sitting.ts`, had him talk in every hand. Then let any line come back before the others had their turn. Then left out the hello.
- **Saw:** first, failed: he talked in every hand, where less than three quarters was expected. Then only 10 of the 16 lines were heard before the first came back. Then nothing was said on sitting down.

### `src/ui/game/dealer.test.ts` a dealer who talks > says the same whatever the count is, and whatever the cards are

- **Broke:** in `src/ui/game/sitting.ts`, had him say something in every hand at a high count.
- **Saw:** failed: with the same cards and another count, he said something else.

### `src/ui/game/dealer.test.ts` a dealer who talks > says the same after a right count and a wrong one

- **Broke:** in `src/ui/game/sitting.ts`, made him talk more after a wrong answer.
- **Saw:** failed: three lines after wrong answers, where the right ones had silence.

### `src/ui/game/dealer.test.ts` a dealer who talks > has nothing to say from a count check until the next hand or shuffle, so it’s no word about the answer

- **Broke:** in `src/ui/game/sitting.ts`, let the last thing he said come back after the verdict, as it was at first.
- **Saw:** failed: “My feet quit at midnight” was still there, where nothing was expected.

### `src/ui/game/dealer.test.ts` a dealer who talks > never keeps anybody waiting: every card and every turn comes at the same moment

- **Broke:** in `src/ui/game/sitting.ts`, had the cards wait while he talks.
- **Saw:** failed: 1,705 moments went by, where a table without him takes 1,634.

### `src/ui/game/dealer.test.ts` a dealer who talks > is heard by somebody who can’t see it, once each time and after everything about the game

- **Broke:** two breaks, one at a time. In `src/ui/game/sitting.ts`, only showed it. Then said it as soon as the hand began, before any card, as it was at first.
- **Saw:** first, failed: one thing was read out, where two were expected. Then “Virgil says” came before the cards 166 times.

### `src/ui/game/dealer.test.ts` a dealer who talks > is quiet in front of a pit boss, and isn’t there at any other table

- **Broke:** in `src/ui/game/sitting.ts`, let him talk while the pit boss is watching.
- **Saw:** failed: he talked while the pit boss was watching.

### `src/ui/lessons/bet-lines.test.ts` a bet table is shown with the bets that the level goes by, in its own money, and which count it goes by

- **Broke:** three breaks, one at a time. In `src/ui/lessons/bet-lines.ts`, left out “or higher”. Then wrote every table in fives, whatever the smallest bet is. Then, in session 15, didn't say that it goes by the true count.
- **Saw:** first, failed: “+3”, where “+3 or higher” was expected. Then $5 at the table where the smallest bet is $25. Then "+2 $50", where "True +2 $50" was expected.

### `src/ui/lessons/lesson-table.test.ts` the rest of a hand > goes by the chart, card after card, until there’s nothing more to do

- **Broke:** in `src/ui/lessons/lesson-table.ts`, always stood on whatever came first.
- **Saw:** failed: stood on 14 and lost, where a 4 and a win with 18 were expected.

### `src/ui/lessons/lesson-table.test.ts` the rest of a hand > goes by the chart for every hand of a split, and after insurance

- **Broke:** in `src/ui/lessons/lesson-table.ts`, always stood after a split.
- **Saw:** failed: the hands that were split got no more cards, and the dealer had 21 instead of a bust.

### `src/ui/lessons/lesson-table.test.ts` somebody beside the player > has cards of their own, goes first and plays by the chart

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson-table.ts`, had the other player stand on everything. Then left them at the table when they had no cards.
- **Saw:** first, failed: “Seat 2: 10, 5; 15 Lose”, where a third card and a win were expected. Then somebody without cards was still at the table.

### `src/ui/lessons/lesson-table.test.ts` somebody beside the player > gets their cards in the order that anybody would be dealt them

- **Broke:** in `src/ui/lessons/lesson-table.ts`, dealt to the player first.
- **Saw:** failed: “4 2 6 5 3 7”, where “2 4 6 3 5 7” was expected.

### `src/ui/lessons/lesson-table.test.ts` a deck that goes on > clears the last hand away, deals the next one from what’s left, and keeps the count

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson-table.ts`, never cleared the last hand away, as it was at first. Then took a new deck for the second hand.
- **Saw:** first, failed: the player had four cards that made 37, and the dealer had 36. Then the count was minus 2, where 0 was expected, because the first hand was forgotten.

### `src/ui/lessons/lesson-table.test.ts` a deck that goes on > starts over with every new deck

- **Broke:** in `src/ui/lessons/lesson-table.ts`, kept the count from the last deck.
- **Saw:** failed: 5, where 3 was expected.

### `src/ui/lessons/lesson-table.test.ts` the count is only of what has landed

- **Broke:** in `src/ui/lessons/lesson-table.ts`, counted a card as soon as it left the deck.
- **Saw:** failed: the count was 1, 2, 3 as the cards left the deck, where 0, 1, 2 was expected. The first version of this test let it through and was made stricter.

### `src/ui/lessons/lesson-table.test.ts` a bet can be changed and taken back, and the next hand is played with it

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson-table.ts`, dealt the next hand for the smallest bet, whatever had been bet. Then said there was something to clear away when there wasn’t.
- **Saw:** first, failed: “+$2”, where “+$10” was expected. Then the button to take the bet back could be pressed with nothing bet.

### `src/ui/lessons/lesson.test.ts` a step that asks for the count > wants what the cards come to, and after a wrong answer every card says what it counts

- **Broke:** three breaks, one at a time. In `src/ui/lessons/lesson.ts`, gave no help with the cards after a wrong count. Then took minus 2 for plus 2. Then showed the count while it was being asked for.
- **Saw:** first, failed: no card said what it counts after a wrong answer. Then minus 2 was called right. Then the count was on the table while it was being asked for.

### `src/ui/lessons/lesson.test.ts` a step that asks for the count > goes on with the next hand from the same deck, and starts over after a shuffle

- **Broke:** in `src/ui/lessons/lesson.ts`, didn’t shuffle.
- **Saw:** failed: the lesson was stuck at the shuffle.

### `src/ui/lessons/lesson.test.ts` a step that asks for a bet > goes by the level’s own bet table at the count that’s shown, with chips on a clear table

- **Broke:** three breaks, one at a time. In `src/ui/lessons/lesson.ts`, went by the bet table of level 6. Then said “too much” about a bet that was too small. Then let a right bet be taken back.
- **Saw:** first, failed: a bet that was too small was called good. Then “Too much”, where “Too little” was expected. Then the chips were gone after the right bet.

### `src/ui/lessons/lesson.test.ts` a step that asks for a bet > can have a count of its own, takes the last bet back, and the first chip is enough for one

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson.ts`, always went by the cards. Then let a bet be smaller than the smallest.
- **Saw:** first, failed: the count was 2, where minus 4 was expected. Then the table refused a bet of nothing, and the lesson stopped there.

### `src/ui/lessons/lesson.test.ts` a step that asks for a bet > comes after the table that says what’s right, which is only there in its own step

- **Broke:** in `src/ui/lessons/lesson.ts`, showed the answer beside the question.
- **Saw:** failed: the bet table was there in every step, beside the question it answers.

### `src/ui/lessons/lesson.test.ts` Earl teaches at his own table, for matchsticks or for the level’s stakes

- **Broke:** two breaks, one at a time. In `src/ui/lessons/table-for.ts`, taught at the club. Then played for five matchsticks at the least.
- **Saw:** first, failed: Earl sat at the club. Then the smallest bet was five matchsticks, where two were expected.

### `src/ui/lessons/lessons.test.ts` the hand on a rule card > is short, has a source for everything, and says no more than two sentences at a time

- **Broke:** two breaks, one at a time. In `src/ui/levels/rule-hands.ts`, named a source that isn’t there. Then let Virgil say three sentences at once.
- **Saw:** first, failed: “There’s no heading in counting-math.md for "nowhere"”. Then “has 3 sentences. Two is the most”.

### `src/ui/lessons/lessons.test.ts` the numbers in every lesson > are what the cards on the table and the game’s own tables come to

- **Broke:** nine breaks, one at a time. In the lesson about the count, said that a 2 through 6 is minus 1. Then in the first lesson, said to stand with 12 or more. Then in the one about insurance, said 1 time in 2. Then in the one about bets, let them go up to $25. Then dealt a 4 where Earl says it’s a 5. Then called the biggest bet thirty. Then said that the face-down card counts too. Then that it can be counted before it’s seen. Then said to start over in the middle of a deck.
- **Saw:** first, failed: “A 2 through 6 is minus 1” isn’t so. Then “With 12 or more, stand” isn’t so. Then “it has to win 1 time in 2” isn’t so. Then “up to $25” isn’t so. Then “You drew a 5” isn’t so, and neither is the count after it. Then “Thirty” isn’t so. Then “My face-down card counts” isn’t so, which the orchestrator’s check found that nothing noticed. Then nobody could check what’s said about the card that was face down. Then “so start over” isn’t so.

### `src/ui/lessons/lessons.test.ts` the numbers in every lesson > can’t be one off anywhere, plus can’t be minus and high can’t be low, without somebody noticing

- **Broke:** five breaks, one at a time. In `testing/numbers.ts`, took any number for “same 16”. Then let a number pass that nobody could read. Then didn’t mind which way is good. Then didn’t mind what’s said about the face-down card. Then let anything be said about it that nobody could read.
- **Saw:** first, failed: “Same 17” and “Same 15” went unnoticed. Then 33 numbers went unnoticed when they were one off. Then “The lower the count, the better for you” went unnoticed, and two more like it. Then “My face-down card counts too” went unnoticed. Then nobody had to read what’s said about it.

### `src/ui/lessons/lessons.test.ts` the numbers in every lesson > make one pick right, and it’s the one that’s marked

- **Broke:** three breaks, one at a time. In the lesson about the count, marked +3 as the right sum. Then in the one about bigger bets, marked “Less” as right. Then said that the house is ahead at +1.
- **Saw:** first, failed: +3 was marked, where the cards come to +2. Then “Less” was marked, where “More” is right. Then “That’s when the house is ahead” isn’t so at +1.

### `src/ui/lessons/lessons.test.ts` the check on lessons > wants a hand to go on from, a bet that comes before its hand, and words for every way to be wrong

- **Broke:** two breaks, one at a time. In `src/ui/lessons/problems.ts`, let a hand go on from a deck that has just been shuffled. Then didn’t read what’s said about a bet that’s too small.
- **Saw:** first, failed: nobody minded a hand that goes on from a deck that had just been shuffled. Then one of the five ways to be wrong had nothing said about it, and nobody minded.

### `src/ui/levels/broke.test.ts` a word with Earl > is there at every level that’s played for money, in every town, and not in the kitchen

- **Broke:** two breaks, one at a time. In `src/ui/levels/broke.ts`, let Earl into a casino in Las Vegas. Then had a scene for matchsticks.
- **Saw:** first, failed: the scenes for Reno came up in Las Vegas. Then there was a scene for running out of matchsticks.

### `src/ui/levels/broke.test.ts` a word with Earl > gets shorter after the first time, and isn’t the same one twice in a row

- **Broke:** two breaks, one at a time. In `src/ui/levels/broke.ts`, showed the same short one every time. Then showed the long one twice.
- **Saw:** first, failed: every short one had two lines, where two and one in turn were expected. Then the second one had six lines, where two were expected.

### `src/ui/levels/broke.test.ts` a word with Earl > always says what he lends and what that comes to, and what has become of the count

- **Broke:** three breaks, one at a time. In one of the scenes, didn’t say that the count still holds. Then in `src/story/loans.ts`, said that the count hasn’t moved right after a shuffle, as it was at first. Then in `src/story/loans.ts`, left `{owed}` as it was.
- **Saw:** first, failed: the scene was named, without a word about the count. Then the count “hasn’t moved” in the first of the nine, where “back to zero” was expected. Then the scene never said $3,456, which was owed.

### `src/ui/levels/broke.test.ts` a word with Earl > is picked up at the same line after closing the page

- **Broke:** in `src/story/reader.ts`, went back to the beginning of the picture.
- **Saw:** failed: at the first line, where the second was expected.

### `src/ui/levels/broke.test.ts` going broke in the middle of a level > leads back to the same table, the same shoe and the same count, at every level

- **Broke:** two breaks, one at a time. In `src/progress/story.ts`, didn’t forget the place in the scene after it was over. Then in `src/ui/game/sitting.ts`, began the count again after the loan.
- **Saw:** first, failed: the scene was still there after it was over. Then the count was 0, where minus 2 was expected.

### `src/ui/levels/broke.test.ts` going broke in the middle of a level > is known to be right after a shuffle when it is, and only then

- **Broke:** in `src/ui/game/sitting.ts`, took any count of zero for a shuffle.
- **Saw:** failed at level 3: the count was zero in the middle of a deck, and it was taken for a shuffle.

### `src/ui/levels/broke.test.ts` going broke in the middle of a level > is a loan each time, however often it happens and however often the page is closed

- **Broke:** in `src/progress/story.ts`, only remembered the last loan.
- **Saw:** failed: $200 was owed, where $4,000 was expected.

### `src/ui/levels/hot-springs.test.ts` what comes before the levels at the club > is two lessons at Earl’s, the first night out and the rule card, and then one thing at a time

- **Broke:** in `src/ui/levels/parts.ts`, showed the rules before anybody was at the club.
- **Saw:** failed: the rule card came before the first night out.

### `src/ui/levels/hot-springs.test.ts` what comes before the levels at the club > is only the lessons on another try, so nobody gets the rule card or a scene twice

- **Broke:** in `src/ui/levels/parts.ts`, showed everything again on another try.
- **Saw:** failed: the scene and the rule card came again.

### `src/ui/levels/hot-springs.test.ts` what comes before the levels at the club > has the last card right: a whole deck comes to zero, and so does the one that Earl holds

- **Broke:** three breaks, one at a time. In the scene before level 4, was at plus 2 before the last card. Then turned over only fifty cards. Then let the player say that it’s a low one.
- **Saw:** first, failed: plus 2, where plus 1 leaves a last card of minus 1. Then 50 cards, where 51 were expected. Then “It’s a low one”, where “It’s a high one” was expected.

### `src/ui/levels/hot-springs.test.ts` what comes before the levels at the club > has its days in order, from the second Saturday in March to the first of April

- **Broke:** four breaks, one at a time. In the scene before level 5, wrote the wrong Saturday. Then left the calendar on the wall at the first week. Then had Virgil say that it’s Christmas. Then had Virgil say that it’s April.
- **Saw:** first, failed: “March 21st”, where the 28th was expected. Then the calendar in the kitchen was still at the first week. Then nobody said that tomorrow is Easter. Then it was April before the last night.

### `src/ui/levels/hot-springs.test.ts` the last night > comes for everybody who passes level 5, whatever they won or lost, and before anything else

- **Broke:** two breaks, one at a time. In `src/ui/levels/parts.ts`, threw out only those who had won. Then looked for it after the wrong level.
- **Saw:** first, failed: somebody who had lost money went straight to Reno. Then nobody was thrown out at all.

### `src/ui/levels/hot-springs.test.ts` the last night > costs nobody a cent, played or skipped, and however often the page is closed

- **Broke:** in `src/ui/levels/playthrough.ts`, had somebody take a dollar on the way out.
- **Saw:** failed: $2,002, where $2,003 was expected.

### `src/ui/levels/hot-springs.test.ts` the last night > never says that anybody won or lost, because it can be either

- **Broke:** in the scene, said that the player keeps winning.
- **Saw:** failed: the line was named.

### `src/ui/levels/hot-springs.test.ts` the help at the club > fades at level 3 hand by hand, the way the design says

- **Broke:** two breaks, one at a time. In `src/progress/levels.ts`, left the running count on the table for all of level 3. Then in `report-card.ts`, took it away one hand early.
- **Saw:** first, failed: the count was still on the table at hand 20. Then it was gone at hand 19.

### `src/ui/levels/hot-springs.test.ts` the help at the club > fades at level 4 hand by hand, the way the design says

- **Broke:** in `src/progress/levels.ts`, left the card values on the cards at level 4.
- **Saw:** failed: the values were on the cards from the first hand.

### `src/ui/levels/hot-springs.test.ts` the help at the club > fades at level 5 hand by hand, the way the design says

- **Broke:** in `src/progress/levels.ts`, had the bet advice asked for at level 5.
- **Saw:** failed: the bet advice had to be asked for.

### `src/ui/levels/hot-springs.test.ts` Virgil deals at every level of the club and nowhere else, and knows who has been there before

- **Broke:** in `src/ui/levels/playthrough.ts`, had him say hello as if he’d never seen anybody.
- **Saw:** failed: he introduced himself again on the second try.

### `src/ui/levels/hot-springs.test.ts` a game from before there was a club > opens at every moment of levels 3 to 5, and goes on from there

- **Broke:** in `src/progress/save.ts`, brought a game from version 1 along without its list of known lessons.
- **Saw:** failed: the game had no list of known lessons, where an empty one was expected.

### `src/ui/levels/hot-springs.test.ts` a game from before there was a club > opens at the moment somebody has gone broke, and Earl has a word with them

- **Broke:** in `src/ui/game/sitting.ts`, came back to a table for a bet that nobody can pay.
- **Saw:** failed: the table asked for a bet, where a word with Earl was expected.

### `src/ui/levels/rules.test.ts` the house rules > say what a blackjack pays, to the cent, and what the dealer’s takes

- **Broke:** in `src/ui/levels/rules.ts`, said that a blackjack pays 2 to 1.
- **Saw:** failed: $10, where $7.50 was expected.

### `src/ui/levels/rules.test.ts` the house rules > say what the dealer does with a soft 17, and whom that helps

- **Broke:** in `src/ui/levels/rules.ts`, said the same about Las Vegas.
- **Saw:** failed: “hits”, where “stands on” was expected.

### `src/ui/levels/rules.test.ts` the house rules > say what can be doubled, and whether that goes for a split hand too

- **Broke:** in `src/ui/levels/rules.ts`, allowed doubling after a split in Reno.
- **Saw:** failed: “after a split too”, where “never after a split” was expected.

### `src/ui/levels/rules.test.ts` the house rules > say how many decks there are, and how far they’re dealt

- **Broke:** in `src/ui/levels/rules.ts`, said that Reno shuffles after half of the cards.
- **Saw:** failed: 15 parts in 100 off, where less than 6 was expected.

### `src/ui/levels/rules.test.ts` the house rules > say how far a pair can be split, and what aces get

- **Broke:** in `src/ui/levels/rules.ts`, said three hands.
- **Saw:** failed: “three hands”, where four were expected.

### `src/ui/levels/rules.test.ts` the house rules > are there for every level, short, and with its own smallest bet

- **Broke:** in `src/ui/levels/rules.ts`, said $5 in every town.
- **Saw:** failed: “Bet $5 or more”, where $25 was expected.

### `src/ui/levels/rules.test.ts` everything on a rule card is two short sentences at the most

- **Broke:** in `src/ui/levels/rules.ts`, wrote four sentences on one card.
- **Saw:** failed: 4 sentences, where 2 is the most.

### `src/ui/levels/rules.test.ts` the club is said to play by the same rules as the kitchen, and it does

- **Broke:** in `src/progress/levels.ts`, gave the club a rule that Earl’s table doesn’t have.
- **Saw:** failed: the two sets of rules weren’t the same.

### `src/ui/levels/words.test.ts` in the middle of a level > what comes after a level fits the calendar: a week at a time, until every table is shut

- **Broke:** in `src/ui/levels/words.ts`, had more weeks of play in Hot Springs after everything had shut.
- **Saw:** failed: “Weeks of play” after level 5, where Earl’s coffee can was expected.

### `e2e/hot-springs.spec.ts` the whole act can be played from the title to Reno’s door

- **Broke:** three breaks, one at a time. In `src/ui/levels/parts.ts`, left out the last night. Then in `src/ui/levels/words.ts`, paid for weeks of play after the town had shut. Then, in session 15, left out the arrival in Reno.
- **Saw:** first, failed in both windows: “Past two in the morning” never came. Then “Weeks of play”, where “Earl’s coffee can” was expected. Then no “Reno, the second week of April”.

### `e2e/hot-springs.spec.ts` the last line of a scene takes one press, however long the lesson after it takes to come

- **Broke:** in `e2e/in-a-scene.ts`, pressed again without looking whether the last press had counted, as it was at first.
- **Saw:** failed in both windows: it waited for a “Next” that was never coming back. This is a break in how the tests press, because that’s where the mistake was. The game was right.

### `e2e/hot-springs.spec.ts` the rule card comes on arrival, one rule at a time, with a hand to try, and only once

- **Broke:** three breaks, one at a time. In `src/ui/levels/RuleCard.tsx`, forgot which rule the player had got to. Then left out why it matters. Then came back to the first hand every time.
- **Saw:** first, failed in both windows: after closing the page, the first rule was there, where the second was expected. Then nothing was under the rule. Then the first hand was there again, where the page after it was expected.

### `e2e/hot-springs.spec.ts` the rules are one tap away at every level from there on, and in sight at once

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelTable.tsx`, only had them at level 3. Then in `levels.css`, put them below the buttons, where nobody sees them on a phone.
- **Saw:** first, failed in both windows: at level 6 the list was empty, where six rules were expected. Then failed in the phone window only: five of the six were in sight.

### `e2e/hot-springs.spec.ts` Virgil talks while he deals, in a place of his own that covers nothing and stops nobody

- **Broke:** in `src/ui/game/sitting.ts`, never showed anything after the hello.
- **Saw:** failed in both windows: not one other line in several hands.

### `e2e/hot-springs.spec.ts` everything that Virgil ever says fits beside the table, in every window

- **Broke:** two breaks, one at a time. In `src/ui/game/dealer-words.ts`, wrote a line that’s twice as long. Then put him on top of the cash.
- **Saw:** first, failed in the phone window: the line was named. It fits on desktop. Then every line was named, in both windows.

### `e2e/hot-springs.spec.ts` going broke at level 3 is a word with Earl, and then the same table again

- **Broke:** in `src/ui/levels/BrokeScene.tsx`, made a new scene with every line, as it was at first.
- **Saw:** failed in both windows: the page went black at Earl’s first question, and the test waited until its time was up.

### `e2e/hot-springs.spec.ts` going broke at level 6 is a word with Earl, and then the same table again

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelTable.tsx`, didn’t keep where the player is in the scene. Then in `src/ui/game/Game.tsx`, left the table within reach behind the scene.
- **Saw:** first, failed in both windows: after closing the page, the scene began again at its first line. Then the table behind the scene could still be used.

### `e2e/hot-springs.spec.ts` going broke at level 9 is a word with Earl, and then the same table again

- **Broke:** in `src/ui/levels/LevelTable.tsx`, said what was owed before the loan.
- **Saw:** failed in both windows: “You owe him $0”, where $2,000 was expected.

### `e2e/hot-springs.spec.ts` with reduce motion on, nothing moves in a word with Earl

- **Broke:** in `src/ui/levels/BrokeScene.tsx`, forgot about the setting.
- **Saw:** failed in both windows: “from-the-left” in a list that should be empty.

### `e2e/hot-springs.spec.ts` going broke again is over in a moment, and can be skipped

- **Broke:** in `src/ui/levels/LevelTable.tsx`, always showed the scene for the first time.
- **Saw:** failed in both windows: “Your last chip goes into the rack”, where “Again?” was expected.

### `e2e/hot-springs.spec.ts` presses that were meant for a word with Earl never bet the money he lent, however slow they are

- **Broke:** four breaks, one at a time. In `src/ui/game/Game.tsx`, let the table take every press the moment the scene is over, as it was at first. Then only waited for 450 milliseconds, as in the first repair. Then forgot about screen readers that only send a click. Then dropped every press, wherever it was.
- **Saw:** first, failed in both windows with a press every 150 milliseconds: $0 in cash, where $200 was expected. All that Earl had lent was bet. Then the same with one every 550 milliseconds. Then the same with clicks alone. Then a press that was meant did nothing.

### `e2e/hot-springs.spec.ts` going broke right after a shuffle, the count is back to zero, and Earl says so

- **Broke:** in `src/ui/levels/LevelTable.tsx`, never said that the dealer had shuffled.
- **Saw:** failed in both windows: Earl said that the count hasn’t moved, where “back to zero” was expected.

### `e2e/hot-springs.spec.ts` turning the phone upright in a word with Earl holds it, and nothing behind it moves

- **Broke:** two breaks, one at a time. In `src/ui/game/Game.tsx`, asked twice to turn the phone. Then in `src/story/ScenePlayer.tsx`, read on behind the cover.
- **Saw:** first, failed in both windows: it was asked twice, where once was expected. The second one comes a moment later than the first, and the orchestrator’s check found that the test had often looked before that. It waits until the table behind has been drawn upright now, and it failed six times out of six. Then the scene was a line further on.

### `e2e/sound.spec.ts` a word with Earl on the street sounds like the street, and then the casino is back

- **Broke:** two breaks, one at a time. In `src/ui/levels/BrokeScene.tsx`, left the player with the sound of the street. Then gave the scene no sound.
- **Saw:** first, failed in both windows: the casino never came back. Then the street was never heard.

## Free Play and the settings

Made again by `s12-breaks/breaks.mjs` in the shared notes, each in a copy of its own. A browser test had to notice each break three times out of three, in each window it's for.

### `src/ui/free-play/every-table.test.ts` every mix of decks, seats, rules and heat can be played, with every cent, count and answer right

- **Broke:** eleven breaks, one at a time. In `src/engine/money.ts`, paid 7 to 5. In `src/counting/hi-lo.ts`, counted a 7 as +1. In `src/counting/count-plays.ts`, had one deck stand on 12 against a 2 from +4, then marked insurance wrong at +2 there, and then hitting a 16 against a 10 at 0. In `src/counting/bets.ts`, had the bets at 6 to 5 begin at +4, and then bet by the true count with one deck. In `src/ui/free-play/visit.ts`, wrote down nothing won in the middle of every hand. In `src/ui/game/sitting.ts`, only told of help that was asked for, and not of what's always there. Then forgot what was asked for while the last cards were coming. In `src/progress/free-play.ts`, left insurance out of the plays.
- **Saw:** each time a list of what didn't fit, with the table and the hand, where an empty one was expected. First "a hand: 700, and it should be 600". Then another running count than the referee's. After that, always the results that are kept, beside what the referee had added up.

### `src/ui/free-play/saves.test.ts` a table that was saved by any version so far > is kept here for every version

- **Broke:** in `src/progress/free-play.ts`, added an upgrade without a save of the new version.
- **Saw:** only version 1 was there, where 1 and 2 were expected.

### `src/ui/free-play/saves.test.ts` a table that was saved by any version so far > still opens where it was left, and can be played on

- **Broke:** in `src/ui/free-play/visit.ts`, lost the count checks of a table that's opened again.
- **Saw:** "Cannot read properties of undefined (reading 'handsToGo')", from the table itself.

### `src/ui/free-play/saves.test.ts` the saves of version 1 open in the middle of a hand, and at a wrong answer

- **Broke:** in `src/ui/free-play/visit.ts`, began a new table when an old one was opened.
- **Saw:** it was time to bet, with the pit boss elsewhere, where cards were on their way and the pit boss was closer.

### `src/ui/free-play/visit.test.ts` a page that’s closed in Free Play > changes nothing about how an evening goes, however often it’s done

- **Broke:** in `src/ui/free-play/visit.ts`, began the shuffles over whenever the page is opened.
- **Saw:** 9 answers of a kind where there were 24, and other money.

### `src/ui/free-play/visit.test.ts` a page that’s closed in Free Play > brings back the same cards to come and the same count, in the middle of a hand

- **Broke:** in `src/ui/free-play/visit.ts`, dealt a new table when the old one was opened.
- **Saw:** it was time to bet with $2,500, where the player had a hand to play and $2,475.

### `src/ui/free-play/visit.test.ts` a page that’s closed in Free Play > never says how a hand ends before the cards have

- **Broke:** in `src/ui/free-play/visit.ts`, wrote the money down as soon as the table knew it.
- **Saw:** −$25 while the cards were still coming, where nothing was expected yet.

### `src/ui/free-play/visit.test.ts` picking another table > has new chips and new numbers, and the ones from before are in the sum

- **Broke:** two breaks, one at a time. In `src/ui/free-play/visit.ts`, forgot everything from before. Then in `src/progress/free-play.ts`, gave everybody $2,500.
- **Saw:** 0 hands altogether, where 1 was expected. Then $2,500 at a table for $5, where it's $500.

### `src/ui/free-play/visit.test.ts` picking another table > in the middle of a hand leaves the bet there, and picking one between two hands doesn’t

- **Broke:** in `src/ui/free-play/visit.ts`, let somebody out of a hand by picking another table.
- **Saw:** nothing lost, where $500 was expected.

### `src/ui/free-play/visit.test.ts` picking another table > while the last cards are coming counts that hand the way it ends

- **Broke:** two breaks, one at a time, in `src/ui/free-play/visit.ts`. Said that the bet is lost when only the last cards are missing. Then wrote the result down before they were there.
- **Saw:** "true", where "false" was expected. Then $100 won, with the dealer's cards still to come.

### `src/ui/free-play/visit.test.ts` picking another table > says that nobody’s in a hand when they sit this one out

- **Broke:** in `src/ui/free-play/visit.ts`, took a hand that's sat out for one with a bet.
- **Saw:** "expected true to be false".

### `src/ui/free-play/visit.test.ts` a table that’s open on two pages > is played on the one that was opened last, and nothing done on the other counts

- **Broke:** in `src/ui/levels/kept-game.ts`, went on saving after another page had taken the table.
- **Saw:** "kept" and nobody told, where "taken" and one word about it were expected.

### `src/ui/free-play/visit.test.ts` what the player changes at the table > is there the next time, and is what the next table begins with

- **Broke:** two breaks, one at a time, in `src/ui/free-play/visit.ts`. Forgot which help was picked. Then forgot how often to ask.
- **Saw:** the running count was always there again. Then "never", where "every hand" was expected.

### `src/ui/free-play/visit.test.ts` what the player changes at the table > in the settings goes for this table at once, and for one that was closed in between

- **Broke:** two breaks, one at a time, in `src/ui/free-play/visit.ts`. Didn't tell the table that the pit boss was switched off. Then opened a table the way it was, whatever has been set since.
- **Saw:** the pit boss was still there. Then they weren't back after being switched on.

### `src/ui/free-play/visit.test.ts` what the player changes at the table > never puts a stranger’s words in Virgil’s mouth, or the other way around

- **Broke:** in `src/ui/free-play/visit.ts`, opened a table with the new setting and the old words.
- **Saw:** Virgil said "Two, four, six, eight. What comes after eight?", which is the stranger's.

### `src/ui/free-play/visit.test.ts` help that’s on the table > counts for the next bet when it was asked for while the last cards were coming

- **Broke:** in `src/ui/game/sitting.ts`, forgot what was asked for then. The game itself did that until then.
- **Saw:** no bet with help, where 1 was expected.

### `src/ui/free-play/visit.test.ts` help that’s on the table > is no help with a count check that it wasn’t there for

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Took an aid for help that was switched on during the question. Then did the same as soon as a second one is.
- **Saw:** both times an answer with help, where one without was expected.

### `src/ui/free-play/visit.test.ts` Virgil > deals where it’s Hot Springs, and nowhere else

- **Broke:** two breaks, one at a time, in `src/ui/free-play/visit.ts`. Had him deal everywhere. Then had him talk to somebody who wants him quiet.
- **Saw:** Virgil at four tables, where two were expected. Then he was there, where nobody was expected.

### `src/ui/free-play/visit.test.ts` clearing the results in the middle of a hand keeps that hand with its money

- **Broke:** two breaks, one at a time, in `src/ui/free-play/visit.ts`. Left the hand out and its money in. Then said "1 hand" between two hands too.
- **Saw:** 0 hands, where 1 was expected. Then 1, where 0 was.

### `src/ui/free-play/visit.test.ts` the next table is the same again, with the chips, the count checks and what the pit has heard

- **Broke:** two breaks, one at a time, in `src/ui/free-play/visit.ts`. Had the next pit boss know nothing. Then gave new chips at every table.
- **Saw:** the pit boss was elsewhere. Then $2,500, where $3,500 was expected.

### `src/ui/free-play/visit.test.ts` an evening of Free Play doesn’t change a letter of the Story, in the middle of a hand too

- **Broke:** in `src/progress/save.ts`, kept everything in the place of the Story.
- **Saw:** a table of Free Play where the saved game had been.

### `src/ui/free-play/words.test.ts` what 6 to 5 costs > is what a blackjack really pays there, less than at 3 to 2, and what that comes to

- **Broke:** two breaks, one at a time. In `src/ui/free-play/words.ts`, turned the two payouts around. Then in `src/progress/six-to-five.ts`, swapped two digits.
- **Saw:** $7.50 instead of $6, the wrong way around. Then 1.6 bets in 100 hands, where 1.4 is the most.

### `src/ui/free-play/words.test.ts` what 6 to 5 costs > is said nowhere else

- **Broke:** two breaks, one at a time, in `src/ui/free-play/words.ts`. Warned about every table. Then warned about Reno because of what somebody once picked for a table of their own.
- **Saw:** "expected false to be true". Then a warning, where none was expected.

### `src/ui/free-play/words.test.ts` a table in words > is what was picked

- **Broke:** in `src/ui/free-play/words.ts`, said "two others" at every table.
- **Saw:** "two others at the table", where "nobody else" was expected.

### `src/ui/free-play/words.test.ts` a table in words > has its rules in a line each, and says when to bet more

- **Broke:** in `src/ui/free-play/words.ts`, named the second raise and not the first.
- **Saw:** a running count of +2, where +1 was expected.

### `src/ui/free-play/words.test.ts` a table in words > says beforehand that one deck gets right bets noticed

- **Broke:** two breaks, one at a time, in `src/ui/free-play/words.ts`. Said the same about one deck as about the others. Then said it at 6 to 5 too, where right bets hardly ever jump.
- **Saw:** nothing about one deck in it. Then "With one deck, right bets jump often", where the usual words were expected.

### `src/ui/free-play/words.test.ts` a table in words > that’s still there says so, with what’s there, and whether there’s a hand going on

- **Broke:** two breaks, one at a time, in `src/ui/free-play/words.ts`. Left out that there's a hand going on. Then told somebody who had walked away that the table is still there.
- **Saw:** "Your table is still there, with $4,875.", without the hand. Then the same, where "You’ve left your last table" was expected.
- **Broke, once it no longer said how much there is in the middle of a hand:** said "with $0" there.
- **Saw:** just that, where "in the middle of a hand" was expected.

### `src/ui/free-play/words.test.ts` the numbers in words > never round up, and say what they’re based on

- **Broke:** in `src/ui/free-play/words.ts`, rounded, and left out how many answers it's from.
- **Saw:** "100%", where "100% of 2" was expected.

### `src/ui/free-play/words.test.ts` the numbers in words > say which way the money went, and not only by a color

- **Broke:** in `src/ui/free-play/words.ts`, left out the sign.
- **Saw:** "$12.50", where "+$12.50" was expected.

### `src/ui/free-play/words.test.ts` nothing that’s said in one place is longer than two short sentences

- **Broke:** in `src/ui/free-play/words.ts`, said something in three sentences.
- **Saw:** that text, beside "false".

### `src/ui/game/dealer-words.test.ts` what the dealer says > is about no night in particular in Free Play, and it’s Virgil’s own words

- **Broke:** in `src/ui/game/dealer-words.ts`, had him say in Free Play what he says on the last night.
- **Saw:** 16 lines, such as "Tomorrow they put sheets on all of this.", where none was expected.

### `src/ui/game/dealer.test.ts` a dealer who talks > can be told not to, at once, and nothing else is any different

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Had him go on talking. Then took chance from the count checks for a dealer who's quiet.
- **Saw:** Virgil was still there. Then a true count was asked for, where it had been the running count.

### `src/ui/game/dealer.test.ts` a dealer who talks > starts again without finishing what was cut off, and never with a stranger’s words

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Went on with the line that was cut off. Then cut off the stranger along with Virgil.
- **Saw:** "There you are! I saved your seat.", where nothing was expected. Then the stranger was silent.

### `src/ui/game/sitting.test.ts` an aid > are remembered until the next hand, for whoever counts what had help

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Forgot an aid as soon as it's switched off. Then remembered it forever.
- **Saw:** the running count was missing from one of the answers. Then it was there in the next hand too.

### `src/ui/levels/hot-springs.test.ts` the lessons so far are all those of every level up to this one, and no others

- **Broke:** two breaks, one at a time, in `src/ui/levels/parts.ts`. Left out the level that the player is at. Then left out one lesson.
- **Saw:** none at level 1, where 5 were expected. Then 4.

### `src/ui/levels/playthrough.test.ts` the pit boss > goes by the player’s settings at every table, and changes with them at once

- **Broke:** two breaks, one at a time, in `src/ui/levels/playthrough.ts`. Went by the saved game's own word on the pit boss. Then only went by the settings at the next table.
- **Saw:** both times the pit boss was there, after being switched off.

### `src/ui/levels/playthrough.test.ts` the pit boss > can be switched off and on without a letter of the saved game changing

- **Broke:** in `src/ui/levels/playthrough.ts`, saved the game whenever a setting is changed.
- **Saw:** another text, one letter shorter. The first version of this test didn't notice, because there was nothing to see in the pit at that moment.

### `src/ui/levels/rules.test.ts` the rules of a table in Free Play are what the engine does, whatever has been picked

- **Broke:** two breaks, one at a time, in `src/ui/levels/rules.ts`. Said 3 to 2 at every table. Then took the rule about splits from the one about doubling, which fits all three towns.
- **Saw:** "Blackjack pays 3 to 2", where 6 to 5 was expected. Then "after a split too", where never was expected.

### `tools/simulator/free-play.test.ts` the bet tables of Free Play > raise at a count where the player is ahead, at every table that can be picked

- **Broke:** two breaks, one at a time, in `src/counting/bets.ts`. Had the bets at 6 to 5 begin at +4. Then at +6.
- **Saw:** seven tables where the player is behind at +4, such as "-0.3 at +4" with four decks and every rule against them. Then "false" for two decks, where they're far ahead a whole count before the raise.

### `tools/simulator/free-play.test.ts` the numbers for the count-based plays > are where standing and insurance begin to pay, for exactly that many decks

- **Broke:** two breaks, one at a time, in `src/counting/count-plays.ts`. Had one deck stand on 12 against a 2 from +3. Then had it wait for +3 with insurance.
- **Saw:** "Standing on 12 against 2: too soon". Then "Taking insurance: too late". The first version of this test only looked at the number itself, and missed the first break.

### `tools/simulator/free-play.test.ts` the numbers for the count-based plays > that are taught are clearly wrong for three plays with one deck, one with two, and no others

- **Broke:** in `src/counting/count-plays.ts`, taught standing on 16 against a 10 from −2.
- **Saw:** 16 against a 10 in the list for every number of decks, where only two plays with one deck and one with two were expected.

### `tools/simulator/free-play.test.ts` what 6 to 5 costs is what was measured, and that’s what’s published

- **Broke:** in `src/progress/six-to-five.ts`, wrote the published number for one deck instead of our own.
- **Saw:** 1.37, where 1.384 was expected.

### `e2e/free-play.spec.ts` a new visitor can bet at a table after two taps, or with nothing but the Enter key

- **Broke:** three breaks, one at a time. In `src/ui/free-play/Setup.tsx`, didn't give "Sit down" the focus. Then asked everybody whether they're sure. Then in `src/ui/levels/LevelsPage.tsx`, left Free Play out of the title.
- **Saw:** first, on the desktop only, a button that Enter would have nothing to do with. Then no table after the second tap. Then nothing to tap.

### `e2e/free-play.spec.ts` everything can be chosen in this window’s own way, and the table is as it was chosen

- **Broke:** three breaks, one at a time. In `src/ui/free-play/FreeTable.tsx`, dealt at medium speed whatever was chosen. In `Setup.tsx`, made one of the choices do nothing. In `FreePlayPage.tsx`, forgot what was chosen the last time.
- **Saw:** "medium", where "full" was expected. Then a choice that wasn't chosen. Then the same for the decks, after coming back.

### `e2e/free-play.spec.ts` 6 to 5 says what it costs, in dollars and at the bet that’s been chosen

- **Broke:** two breaks, one at a time. In `src/ui/free-play/Setup.tsx`, left the warning out. Then in `free-play.css`, put it where nobody sees it.
- **Saw:** nothing, where "A blackjack on $25 pays $30 instead of $37.50." was expected. Then "viewport ratio 0". The first version of the second break changed nothing, because another rule undid it.

### `e2e/free-play.spec.ts` one deck says beforehand that right bets get noticed there

- **Broke:** in `src/ui/free-play/Setup.tsx`, said nothing about the pit boss.
- **Saw:** nothing, where "More than doubling your bet, again and again, gets you thrown out." was expected.

### `e2e/free-play.spec.ts` a table that’s closed in the middle of a hand is there again, with the same cards to come

- **Broke:** in `src/ui/free-play/visit.ts`, dealt a new table to somebody who comes back.
- **Saw:** nothing to stand on, where the same hand was expected.

### `e2e/free-play.spec.ts` picking another table in the middle of a hand asks first, and then the bet stays there

- **Broke:** two breaks, one at a time. In `src/ui/free-play/FreePlayPage.tsx`, let go of the hand without a word. Then in `visit.ts`, gave the bet back.
- **Saw:** no question. Then nothing lost, where $25 was expected. Before that the test itself was wrong now and then: a second chip went down when the first press on "Deal" came too early.

### `e2e/free-play.spec.ts` the numbers say how it’s gone, what they’re based on and what had help, and can be cleared

- **Broke:** three breaks, one at a time. In `src/ui/free-play/NumbersTable.tsx`, left out the answers that had help. Then showed other numbers in one of the columns. Then in `FreePlayPage.tsx`, cleared nothing.
- **Saw:** "With help: 100% of 1" was missing. Then "None yet", where "100% of 2" was expected. Then "0% of 3", where "None yet" was.

### `e2e/free-play.spec.ts` somebody who loses everything takes more chips, and nobody lends them any

- **Broke:** two breaks, one at a time. In `src/ui/free-play/FreeTable.tsx`, said that there's less to take than there is. Then in `src/ui/game/sitting.ts`, took new chips for winnings.
- **Saw:** "Take $1,250", where "Take $2,500" was expected. Then nothing lost, where it was $2,500.

### `e2e/free-play.spec.ts` the Story is the same to the letter after an evening of Free Play, in two tabs too

- **Broke:** two breaks, one at a time. In `src/ui/levels/playthrough.ts`, saved the Story when a setting was changed in Free Play. Then in `LevelsPage.tsx`, kept Free Play in the place of the Story.
- **Saw:** another text than before. Then the Story couldn't be carried on.

### `e2e/free-play.spec.ts` a table that’s open in two tabs is played in one, and can be taken back

- **Broke:** three breaks, one at a time, in `src/ui/free-play/FreePlayPage.tsx`. Didn't look whether another tab has the table. Then didn't let anybody take it back. Then did nothing when there was nothing to take back any more.
- **Saw:** "Free Play", where "You’re playing somewhere else" was expected. Then no table. Then no word about the damaged one.

### `e2e/free-play.spec.ts` a hand that ends in another tab is nothing to be asked about any more

- **Broke:** in `src/ui/free-play/Setup.tsx`, went on asking about a hand that's over.
- **Saw:** no words at all beside "Leave it", where "Your table is still there." was expected.

### `e2e/free-play.spec.ts` a browser that keeps nothing still plays, and says so before anything is lost

- **Broke:** four breaks, one at a time. In `src/ui/free-play/FreeTable.tsx`, didn't say at the table that it isn't kept. In `src/ui/levels/LevelsPage.tsx`, didn't say it on the title. In `FreePlayPage.tsx`, forgot the table as soon as somebody left for the title. Then went on warning after there was room again.
- **Saw:** no warning, at the table and on the title. With the third there was none on the title either, because there was nothing left to warn about. Then "This browser isn’t keeping your table.", where "Your table is still there." was expected.

### `e2e/free-play.spec.ts` a damaged table is started fresh and says so, and one from a newer page isn’t written over unasked

- **Broke:** two breaks, one at a time, in `src/ui/free-play/FreePlayPage.tsx`. Said nothing about a damaged table. Then wrote over a newer one without asking.
- **Saw:** "Las Vegas rules, four decks…", where "Your last table was damaged" was expected. Then no question.

### `e2e/free-play.spec.ts` being thrown out leads to another table, or to a different one

- **Broke:** three breaks, one at a time, in `src/ui/free-play/FreeTable.tsx`. Gave the same table again to somebody who wanted another one. Then didn't go on to the next table. Then didn't say which of the two buttons keeps the chips.
- **Saw:** no choice of decks. Then no table. Then no line about the chips.

### `e2e/free-play.spec.ts` the rules are one tap away while playing, in sight at once in every window

- **Broke:** two breaks, one at a time, in `src/ui/free-play/FreeTable.tsx`. Left out what a blackjack pays. Then put the results above the rules.
- **Saw:** 5 rules, where 6 were expected. Then, on the phone only, rules below the edge of the window.

### `e2e/free-play.spec.ts` every choice fits in every window, is big enough for a thumb, and says when there’s more below

- **Broke:** two breaks, one at a time. In `free-play.css`, gave the choices too little room. Then in `Setup.tsx`, didn't say that there's more below.
- **Saw:** "Casino" couldn't be reached at 667 by 375. Then nothing that says there's more, on the phone only, because on a desktop it all fits.

### `e2e/free-play.spec.ts` what’s said beside the way on can be read to the last word in every window

- **Broke:** three breaks, one at a time. In `free-play.css`, left the words between the buttons in a window of 568 by 320, as they were before. Then gave them more room than there is. Then in `Setup.tsx`, gave the two questions room for one line.
- **Saw:** two lines out of sight at 568 by 320, on the phone only, 3 times in 3. Then "New table" and "Back to my table" out of sight, in both windows. Then two lines of "You're in the middle of a hand at your last table" out of sight, in both.

### `e2e/free-play.spec.ts` Free Play is fetched when it’s asked for, and says so when it can’t be

- **Broke:** two breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Fetched Free Play along with the title. Then showed nothing at all when it can't be fetched.
- **Saw:** its file among the ones that were fetched. Then nothing, where "This didn’t load" was expected.

### `e2e/lessons.spec.ts` every lesson of the levels so far can be taken again from the title, and the Story stays as it is

- **Broke:** three breaks, one at a time. In `src/ui/levels/LessonsPage.tsx`, left out the level the player is at. Then in `LevelsPage.tsx`, changed the saved game when the list is opened. Then lost the keyboard's place in the list.
- **Saw:** "To the shuffle" was missing. Then another text than before. Then, on the desktop only, a lesson that didn't have the focus.

### `e2e/settings.spec.ts` a setting is the same everywhere: at the title, in Free Play, at every table and in another tab

- **Broke:** four breaks, one at a time. In `src/ui/settings.ts`, didn't listen to another tab. In `src/progress/settings.ts`, kept nothing. In `src/ui/levels/LevelsPage.tsx`, only went by the address for reduce motion. In `LevelTable.tsx`, dealt a level at the speed of Free Play.
- **Saw:** the pit boss wasn't back in the other tab. Then they were gone after opening the page again. Then "full", where "reduced" was expected. Then "slow", where "medium" was.

### `e2e/settings.spec.ts` reduce motion in the settings counts for more than the computer, and then no card flies

- **Broke:** in `src/ui/Table.tsx`, never told the table.
- **Saw:** nothing that fades, where at least a little was expected.

### `e2e/settings.spec.ts` Virgil can be told to be quiet, and the hand he was dealing is the same hand

- **Broke:** two breaks, one at a time. In `src/ui/game/sitting.ts`, had him go on talking. Then in `src/ui/levels/playthrough.ts`, had him talk again at the next table.
- **Saw:** both times a line from him, where none was expected.

### `e2e/settings.spec.ts` somebody who had switched the pit boss off in an older game doesn’t have to do it again

- **Broke:** two breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Didn't look at the older game. Then went by it every time.
- **Saw:** the pit boss was there. Then they weren't, after being switched on again.

### `e2e/settings.spec.ts` settings that can’t be kept go for as long as the page is open, and it says so

- **Broke:** two breaks, one at a time. In `src/ui/PlayerSettings.tsx`, didn't say that they won't last. Then in `src/progress/settings.ts`, forgot them when they couldn't be kept.
- **Saw:** no "This browser doesn’t keep your settings." Then a choice that went back by itself.

### `e2e/settings.spec.ts` everything in the settings can be reached wherever they’re opened, and what’s below is named

- **Broke:** six breaks, one at a time. In `Game.css`, left everything under the edges of the window when the keyboard gets to it, and then only the buttons. In `src/ui/SettingsDialog.tsx`, only named the sound. Then jumped past a part that's higher than the window. Then took the part that's being looked at for the next one. Then lost the keyboard's place at the end.
- **Saw:** "Clear these results" was covered, twice. Then, on the phone only, "More below: sound", where four parts were expected. Then the first press went 510 pixels down, where 334 can be seen. The game itself did that until then, and the first version of this test didn't notice. With the last two the keyboard was on something that can't be seen, or on nothing. The first repair did that too, and a reviewer found it.

## The first release

All browser tests run in four windows from here on: a phone and a desktop, each in Chromium and in WebKit. Each break below was seen three times in three in every window that it's for.

### `src/ui/levels/address.test.ts` the story goes as far as it’s finished, or as far as the address says, and a level that’s tried out goes to the end

- **Broke:** three breaks, one at a time, in `src/ui/levels/address.ts`. Ended a level that's tried out where the finished story ends. Then let the story go to level 6, whatever `FINISHED_LEVEL` says. Then took "-1" for 1.
- **Saw:** three times 5, where 10 was expected. Then 6 where 5 was. Then 1 where 5 was.

### `src/ui/levels/words.test.ts` when there’s no more of the story yet > it says what’s next, wherever the story ends by then, and never promises when

- **Broke:** two breaks, one at a time, in `src/ui/levels/words.ts`. Had nothing to say after level 8. Then said that Las Vegas is coming soon.
- **Saw:** "Next stop: Reno" where "Next stop: Las Vegas" was expected. Then the word "soon", which isn't allowed.

### `src/ui/levels/words.test.ts` when there’s no more of the story yet > it says where the game is, what’s in it, and that some browsers clear it

- **Broke:** two breaks, one at a time, in `src/ui/levels/words.ts`. Said nothing about a browser that forgets. Then left out what Earl is owed.
- **Saw:** the line about "Carry on" came last, where the one about a week was expected. Then "You have $2,050." without the $200.

### `src/ui/levels/parts.test.ts` before a level everything comes in its order, and before another try only the lessons

- **Broke:** in `src/ui/levels/parts.ts`, brought the scenes again before another try.
- **Saw:** the scene at the club, where only the two lessons were expected.

### `src/ui/levels/parts.test.ts` a lesson that somebody has shown they can do without is left out, and nothing else is

- **Broke:** in `src/ui/levels/parts.ts`, left none of them out.
- **Saw:** "doubling" was there.

### `src/ui/levels/parts.test.ts` after a level there’s its last scene, once, and nothing at any other moment

- **Broke:** in `src/ui/levels/parts.ts`, looked at the wrong level.
- **Saw:** nothing, where the last night was expected.

### `src/ui/levels/parts.test.ts` a scene that’s asked for by the address comes last, at that level and at no other

- **Broke:** in `src/ui/levels/parts.ts`, brought it before every level.
- **Saw:** it was there at level 5 too.

### `src/ui/levels/parts.test.ts` the list has the lessons of every level so far, and no level without any

- **Broke:** in `src/ui/levels/parts.ts`, left out the level that somebody is at.
- **Saw:** an empty list, where level 1 was expected.

### `src/ui/testing/releases.test.ts` whatever a released version left in a browser > opens at the same moment, with the same money and grades

- **Broke:** two breaks, one at a time, in `src/progress/save.ts`. Added an upgrade that forgets what Earl is owed. Then kept saved games under another name.
- **Saw:** 0 where $3,900 was expected. Then a new game at level 1 every time.

### `src/ui/testing/releases.test.ts` whatever a released version left in a browser > can be played on to the end of the finished story

- **Broke:** in `src/ui/levels/playthrough.ts`, lost the count checks of a table that's opened again.
- **Saw:** the table fell over: "Cannot read properties of undefined (reading 'handsToGo')".

### `src/ui/testing/releases.test.ts` whatever a released version left in a browser > goes on with the next level when it had come to the end, with every dollar

- **Broke:** two breaks, one at a time, in `src/progress/story.ts`. Had every game wait after level 5 for good. Then began level 6 with the least that it takes.
- **Saw:** it still waited with level 6 finished. Then $2,000 where $3,062.50 was expected.

### `src/ui/testing/releases.test.ts` whatever a released version left in a browser > has the table of an evening in Free Play in it, with its results, and that can be played on

- **Broke:** in `src/progress/free-play.ts`, added an upgrade that loses the results.
- **Saw:** 0 hands, where at least 6 were expected.

### `src/ui/testing/releases.test.ts` whatever a released version left in a browser > has everything set the way it was

- **Broke:** two breaks, one at a time. Kept the settings under another name, in `src/progress/settings.ts`. Then the volumes, in `src/audio/volumes.ts`.
- **Saw:** the usual settings, and then the usual volumes with the sound on.

### `src/ui/free-play/words.test.ts` a table in words > is what somebody would leave behind by sitting down at another one

- **Broke:** two breaks, one at a time, in `src/ui/free-play/words.ts`. Didn't say what stays behind, which is how it was. Then said that it's $0 in the middle of a hand.
- **Saw:** "You start with $2,500." and nothing about the $4,875. Then "the $0 at your last table stays there" where "what you have at your last table stays there" was expected.

### `src/ui/free-play/visit.test.ts` help that’s changed before going back to a table is there, and what was picked for another one isn’t

- **Broke:** three breaks, one at a time, in `src/ui/free-play/visit.ts`. Didn't tell the table about the help. Then not how often to ask. Then took other help for another table.
- **Saw:** the running count was still there. Then the next hand came where the count should have been asked for. That one wasn't noticed at first, because the table never asked before. Now it asks now and then, and the next question is a few hands away. Then false, where the same table was expected.

### `src/ui/free-play/visit.test.ts` Virgil goes quiet at once, and a table that’s played somewhere else hears nothing

- **Broke:** two breaks, one at a time, in `src/ui/free-play/visit.ts`. Didn't tell the table that he was quieted. Then told a table that's played somewhere else. The automatic breaks had shown that nobody noticed either.
- **Saw:** he was still there. Then he was gone from a table that belongs to another page.

### `src/ui/free-play/visit.test.ts` whoever loses everything gets as many chips again as they began with, at every size of bet

- **Broke:** in `src/ui/free-play/visit.ts`, gave everybody $2,500.
- **Saw:** $2,500 where $500 was expected.

### `src/ui/free-play/visit.test.ts` what waits at a table is the money that’s there, and whether anybody still sits at it

- **Broke:** three breaks, one at a time, in `src/ui/free-play/visit.ts`. Forgot that somebody has left. Then said what they had brought. Then said how much there is in the middle of a hand, which is how it was, and gave away how the hand ends.
- **Saw:** that they still sit there. Then $2,500 after a lost hand, where $2,400 was expected. Then an amount at both moments of the hand, where none was expected.

### `src/ui/game/spoken.test.ts` what a screen reader says > says that a bet is taken back, and nothing about what the others bet

- **Broke:** two breaks, one at a time, in `src/ui/game/spoken.ts`. Said nothing about a bet that's taken back. Then read out what the others bet. The automatic breaks had shown both.
- **Saw:** "Bet: $25." alone. Then "Bet: $25. Bet: $100. No bet."

### `src/ui/game/spoken.test.ts` what a screen reader says > calls every card by its name, with the right little word before it

- **Broke:** in `src/ui/game/spoken.ts`, said "a ace".
- **Saw:** "The dealer turns over a ace."

### `src/ui/game/wording.test.ts` somebody who has just sat down is told how to bet, in the words of that table, and nobody else is

- **Broke:** two breaks, one at a time, in `src/ui/game/wording.ts`. Went on saying it after the first hand. Then called matchsticks chips.
- **Saw:** "Tap a chip to bet." where nothing was expected. Then the same, where "Tap a matchstick to bet." was.

### `src/ui/game/wording.test.ts` every reason why a play isn’t allowed is its own, and says what the rule is

- **Broke:** in `src/ui/game/wording.ts`, had no words for a fifth hand.
- **Saw:** "Not right now." where "Four hands is the most." was expected.

### `src/ui/game/sitting.test.ts` the other players > get more chips before they run out, however badly the evening goes for them

- **Broke:** in `src/ui/game/sitting.ts`, never gave them any. The automatic breaks had shown that nobody would notice until the table fell over.
- **Saw:** "The table refused to bet: not-enough-cash."

### `e2e/release.spec.ts` whoever plays on after the last level that’s finished comes to what’s next, and never to another table

- **Broke:** four breaks, one at a time. In `src/ui/levels/LevelsPage.tsx`, went on to level 6 as before. In `Montage.tsx`, promised level 6 on the button. In `levels.css`, made both buttons so wide that one leaves a small window. In `LevelsPage.tsx`, led to the title when Free Play was pressed.
- **Saw:** "The true count" where "Next stop: Reno" was expected. Then a button "On to level 6". Then, on the phones, 0.39 of a button in the window. Then no "Free Play" to read.

### `e2e/release.spec.ts` a game that waits for the rest of the story goes on by itself once that’s there

- **Broke:** in `src/progress/story.ts`, had every game wait after level 5 for good.
- **Saw:** "More of Reno to come" where "Level 6" was expected.

### `e2e/release.spec.ts` whatever the first release left in a browser opens on this page, right where it was

- **Broke:** two breaks, one at a time. In `src/progress/save.ts`, kept saved games under another name. Then in `src/ui/settings.ts`, read no settings.
- **Saw:** no "Carry on, Sam". Then a page that moves, where somebody had switched that off.

### `e2e/release.spec.ts` a page that the browser kept in memory hears what was changed while it was asleep

- **Broke:** two breaks, one at a time. In `src/audio/open.ts`, didn't look again when the page comes back, which is how it was. Then the same in `src/ui/settings.ts`.
- **Saw:** the button still said "Mute the sound". Then "full", where "reduced" was expected. The Mac's own WebKit does keep pages: a small program around it showed that both work there for real, with a table, a second tab and a hand played on after Back.

### `e2e/release.spec.ts` whoever left before the game was there gets it when they come back

- **Broke:** in `src/main.tsx`, left the page as it was.
- **Saw:** no title.

### `e2e/release.spec.ts` a level that’s tried out by its address goes on past the finished story

- **Broke:** in `src/ui/levels/address.ts`, ended it where the finished story ends.
- **Saw:** "Next stop: Reno" where "Level 6" was expected.

### `e2e/release.spec.ts` Safari, which clears what’s saved after a week, says so, and nobody else is told, nor a game on the Home Screen

- **Broke:** four breaks, one at a time. In `src/ui/forgets.ts`, never said so. Then said so in every browser. Then, in session 15, said so on the Home Screen too, as before. Then in `src/ui/AboutPage.tsx`, left out what to do when it has happened.
- **Saw:** 0 lines where 1 was expected, and then the other way around, twice. Then no line about the test on the title.

### `e2e/release.spec.ts` the page about the game is one press from the title and from any table, and has what it has to say

- **Broke:** three breaks, one at a time. In `src/ui/levels/LevelsPage.tsx`, left the link out of the title. In `src/ui/SettingsDialog.tsx`, opened it in the place of the table. In `src/ui/AboutPage.tsx`, had the old number behind the new one.
- **Saw:** no link. Then no second tab ever came. Then "tel:+18005224700".

### `e2e/release.spec.ts` every link on the pages about the game leads somewhere, and the licenses are all there

- **Broke:** two breaks, one at a time. In `src/ui/AboutPage.tsx`, linked to the typefaces' license at the top of the site. Then in `vite.config.ts`, left out the licenses of the libraries.
- **Saw:** no link to it under the game's own address. Then 404 for `licenses.md`.
- **Later broke:** two more, one at a time, that it didn't notice at first. In `src/ui/SoundsPage.tsx`, led from "To the game" to the front page of the site around it. Then the same with "To the title" in `src/ui/AboutPage.tsx`.
- **Saw:** that address, both times, where no link out of the game was expected but the ones the test names.

### `e2e/release.spec.ts` every page has all that it asks for, and asks for nothing from anywhere else

- **Broke:** in `src/audio/open.ts`, fetched the sounds from where the test version is.
- **Saw:** "404 …/the-long-count/sounds/card-slides-1.mp3", and all the others.

### `e2e/release.spec.ts` the whole build is there, file by file

- **Broke:** in the test itself, asked for every file by a name with one letter more. No server that leaves a file out can be made from here.
- **Saw:** a 404 for each of them.

### `e2e/release.spec.ts` a connection that’s gone just before the first table is said to be gone, and nothing is lost by it

- **Broke:** two breaks, one at a time. In `src/ui/Table.tsx`, blamed the browser, which is how it was. Then in `src/ui/try-again.ts`, loaded the page again without a connection. The second is for Chromium: Safari's engine stays where it is by itself. Then in `src/ui/free-play/FreePlayPage.tsx`, had no way back to the title.
- **Saw:** no "The table didn’t load". Then no "There’s still no connection.", because the browser had put its own page there. Then no button to the title.
- **Later broke:** in `src/table/renderers/open.ts`, didn't say that it was the fetching that failed.
- **Saw:** no "The table didn’t load".

### `e2e/release.spec.ts` without a connection, something from the title that didn’t load leads back to it

- **Broke:** two breaks, one at a time. In `src/ui/TryAgain.tsx`, had a way back that does nothing. Then in `src/ui/levels/levels.css`, had "There’s still no connection." beside the two buttons, which is how it was.
- **Saw:** no title. Then a button outside the window, or on the heading.

### `e2e/release.spec.ts` whoever starts over can still change their mind at the name, and is asked again the next time

- **Broke:** three breaks, one at a time. In `src/story/NameScreen.tsx`, left the button out. In `src/ui/levels/LevelsPage.tsx`, didn't ask again the next time. In `src/story/Title.css`, put the button on top of the one that mutes the sound.
- **Saw:** the button never came. Then "What do they call you?" where "From the very beginning?" was expected. Then that it isn't clear of the other one.

### `e2e/release.spec.ts` the page about the game opens beside a game that this browser can’t keep

- **Broke:** in `src/ui/levels/LevelsPage.tsx`, always opened it in this tab.
- **Saw:** no second tab ever came.

### `e2e/first-screen.spec.ts` the title needs little enough for a slow phone, and asks for all of it at once

- **Broke:** three breaks, one at a time. In `tools/site/first-screen.ts`, left out `crossorigin`. The first version did that too, and the tests of the sound found it in the pipeline. In `vite.config.ts`, left the names of the scripts out of the page. In `src/ui/levels/LevelsPage.tsx`, had the title fetch all of PixiJS.
- **Saw:** every style fetched twice. Then a list of scripts that the page doesn't name. Then 519 kilobytes, where less than 280 was expected.

### `e2e/first-screen.spec.ts` the pages that aren’t the game don’t fetch it

- **Broke:** in `tools/site/first-screen.ts`, left the table to try things at out of the list.
- **Saw:** the game's script was fetched there too. At first the test took its list from the same place, and noticed nothing.

### `e2e/page.spec.ts` the link has a picture of its own when somebody sends it, and the tab has one too

- **Broke:** two breaks, one at a time. In `tools/site/link-preview.ts`, gave only the picture's name. Then in `index.html`, named an icon that isn't there.
- **Saw:** "Invalid URL". Then "text/plain" where a picture was expected.

### `e2e/accessibility.spec.ts` nothing keeps anybody out of the pages around the game

- **Broke:** two breaks, one at a time. In `src/ui/levels/levels.css`, made the words on every page between tables too dark to read. Then in `src/story/Title.tsx`, left the name off the settings button.
- **Saw:** a list of texts without enough contrast. Then no button called "Settings". Making the line under the title too dark was never noticed: on top of a picture this check can't tell, so there somebody has to look.

### `e2e/accessibility.spec.ts` nothing keeps anybody out of a lesson

- **Broke:** two breaks, one at a time. In `src/ui/game/NumberStrip.tsx` and `CountCheck.tsx`, left the name off the strip and the box. Then, in session 15, in `src/ui/lessons/Decks.tsx`, made each deck a picture without a word on what it is.
- **Saw:** "critical", for a field without a name. Then "serious", for a picture without a text.

### `e2e/accessibility.spec.ts` nothing keeps anybody out of a level

- **Broke:** in `src/ui/levels/ReportCard.tsx`, misspelled the attribute that names the list of grades.
- **Saw:** "critical aria-valid-attr", for a passed level and for a failed one.

### `e2e/accessibility.spec.ts` nothing keeps anybody out of Free Play

- **Broke:** two breaks, one at a time. In `src/ui/game/Key.tsx`, wrote the sign of each key on its button, which is how it was. Then in `src/ui/Choice.tsx`, misspelled what a row of choices is.
- **Saw:** on the desktops, "label-content-name-mismatch" for every chip. Then "critical aria-roles" for every row, in all four.

### `e2e/free-play.spec.ts` help that’s picked goes along to the table that waits, and anything else is for a new one

- **Broke:** two breaks, one at a time, in `src/ui/free-play/FreePlayPage.tsx`. Dropped it, which is how it was. Then took it for another table.
- **Saw:** no button to ask for the running count. Then "Las Vegas rules, four decks, …" where the table that waits was expected.

### `e2e/lessons.spec.ts` after a wrong count in a lesson the next one takes its place in the box

- **Broke:** in `src/ui/game/CountCheck.tsx`, left the wrong answer where it was, as before. A phone has a strip there, so this is for the desktops.
- **Saw:** "9-7" where "-7" was expected.

### `e2e/lessons.spec.ts` a card that has to be called is named, because two or three lie there by then

- **Broke:** in `src/ui/lessons/lesson.ts`, didn't say which.
- **Saw:** "The card", where something like "The 3 of hearts" was expected.

### `e2e/levels.spec.ts` a deck’s worth of cards that come again after a wrong count is there whole, on a desktop

- **Broke:** in `src/ui/game/Game.css`, left the box as high as it was.
- **Saw:** it was scrolled down, and the first row was cut off.

### `e2e/levels.spec.ts` the keys that scroll a page scroll its words, and nothing says “More below” once the end is there

- **Broke:** two breaks, one at a time. In `src/ui/levels/Screen.tsx`, left the keys to the browser. Then in `levels.css`, had the end a gap below the last word. Both are how it was.
- **Saw:** Page Down did nothing. Then "More below" was still there, with only empty space under it. The first version of the test looked in the wrong place, and didn't notice that.

### `e2e/play.spec.ts` the sign of a key lies beside what’s written on its button, and never on it

- **Broke:** in `src/ui/game/Game.css`, left both lines in the middle of the button, as before. Phones have no such signs, so this is for the desktops.
- **Saw:** the sign lay on "Same bet".

## Small things that only breaks showed

42 breaks were made in the components around the table, each run against every browser test that could notice. Twelve of them were things a player sees that no test looked at, and the tests below are for those. How the breaks are made is in [development.md](development.md#breaks-around-the-table).

### `e2e/details.spec.ts` the cards that come again after a wrong count wait behind the settings, and look like themselves

- **Broke:** three breaks, one at a time, in `src/ui/game/CountCheck.tsx`. Went on through the cards behind the settings. Then didn't say what the player had answered. Then made every card black.
- **Saw:** more cards than before. Then no "You said −9." Then a list of hearts and diamonds that don't look red.

### `e2e/details.spec.ts` an answer can be changed with the keys, and stays what it is when the window changes

- **Broke:** three breaks, one at a time. In `src/ui/game/CountCheck.tsx`, turned the arrow keys around, which is for the desktops. In `NumberStrip.tsx`, for the phones, had Page Up do nothing, and then forgot where the strip was when the window changes.
- **Saw:** "−2" where "2" was expected. Then 0 where 5 was. Then another number in the middle than the answer.

### `e2e/details.spec.ts` the question about the true count says which way to round, on a desktop

- **Broke:** in `src/ui/game/CountCheck.tsx`, didn't say which way.
- **Saw:** "Type a whole number, like 3 or −2."

### `e2e/details.spec.ts` every chip to bet with has a picture of its own

- **Broke:** in `src/ui/game/ChipPicture.tsx`, drew the same one on every button.
- **Saw:** 1 picture, where as many as there are buttons were expected.

### `e2e/details.spec.ts` the same bet again is never more than there is

- **Broke:** in `src/ui/game/controls.tsx`, offered the last bet whatever is left.
- **Saw:** "Same bet $75" where $25 was expected.

### `e2e/details.spec.ts` the play advice says which count it goes by

- **Broke:** two breaks, one at a time. In `src/ui/game/controls.tsx`, didn't say which. Then in `PhoneControls.tsx`, for the phones, left the whole reason out.
- **Saw:** "stand from 0" where "stand from true 0" was expected. Then nothing.

### `e2e/free-play.spec.ts` Enter sits down from any of the choices, and on a phone the arrow keys go from group to group

- **Broke:** two breaks, one at a time, in `src/ui/free-play/Setup.tsx`. Had Enter do nothing. Then, for the phones, the arrow keys.
- **Saw:** no table. Then the keyboard was still on "Table".

### `e2e/free-play.spec.ts` the results are this visit’s in one column and all of them in the other, and say what’s different about plays here

- **Broke:** two breaks, one at a time. In `src/ui/free-play/NumbersTable.tsx`, swapped the two columns. Then in `FreePlayPage.tsx`, left out the line about the plays.
- **Saw:** 3,456 hands where 12 were expected. Then no line about insurance.

## What the refuter found

One more reviewer went through the repairs, trying to show that they don't hold. These are the tests for what didn't.

### `src/ui/free-play/visit.test.ts` help that’s picked for a table that then doesn’t load is neither saved nor on it

- **Broke:** in `src/ui/free-play/visit.ts`, wrote it down before anybody sat there, which is how it was.
- **Saw:** card values "gone" and a question every hand in what's saved, while the table still had the card values.

### `src/ui/free-play/visit.test.ts` the player’s own rules make another table only for as long as it’s played by them

- **Broke:** two breaks, one at a time, in `src/ui/free-play/visit.ts`. Compared them always, which is how it was. Then never.
- **Saw:** that a table by the rules of Las Vegas is another one than itself. Then that two tables with different rules of the player's own are the same.

### `src/ui/free-play/visit.test.ts` whoever comes back to a table that they had left sits down at the next one, with their chips

- **Broke:** two breaks, one at a time, in `src/ui/free-play/visit.ts`. Led on from a table that nobody had left. Then gave them what they had begun with.
- **Saw:** a second table where there should be one. Then $2,500 where $2,400 was expected.

### `e2e/details.spec.ts` the play advice never lies on a play, whatever it says

- **Broke:** two breaks, one at a time, for the phones. In `src/ui/game/controls.tsx`, had the reason on the advice there too, which is how it was. Then in `Game.css`, wrote the advice bigger.
- **Saw:** that it lies on "Split", both times.

### `e2e/details.spec.ts` a button that turns up under the mouse leaves the hint alone until somebody points at it

- **Broke:** two breaks, one at a time, for the desktops. In `src/ui/game/mouse.ts`, had every button speak as soon as it's there, which is how it was. Then in `Key.tsx`, had it stay silent when the mouse moves.
- **Saw:** "Put a chip down first." where "To bet, click a chip or press 1." was expected. Then the other way around.

### `e2e/details.spec.ts` after a click on a chip, Enter deals and doesn’t bet another one

- **Broke:** two breaks, one at a time, for the desktops, in `src/ui/game/Key.tsx`. Let the click take the focus, which is how it was. In Safari's engine it never does, so that one is for Chromium. Then left the focus where the keyboard had been.
- **Saw:** no cards, both times. Enter had put down another chip.

### `e2e/details.spec.ts` what helps on a desktop is as far apart as the buttons beside it

- **Broke:** in `src/ui/game/Game.css`, for the desktops, gave the aids no distance of their own, which is what an earlier repair had done by mistake.
- **Saw:** 3.2 pixels where the buttons have 7.2.

### `e2e/free-play.spec.ts` somebody who had walked away comes back to a table to play at, with their chips

- **Broke:** in `src/ui/free-play/FreePlayPage.tsx`, led back to the table they had walked away from, which is how it was.
- **Saw:** no button to deal, but the page that says how they left.

### `e2e/release.spec.ts` at a level that doesn’t load there’s a way back to the title too

- **Broke:** two breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Had no way back to the title, which is how it was. Then had one for somebody who's trying out a level, which has no title.
- **Saw:** no button. Then one where none was expected.

### `tools/pipeline.test.ts` the browser tests run where the browsers of the installed Playwright are

- **Broke:** in `.github/workflows/pull-request.yml`, asked for the image of the version before.
- **Saw:** `playwright:v1.66.0` where `v1.66.1` was expected.

## What the orchestrator found

The orchestrator checked all of it again with breaks of its own. Two mistakes came back, and eight breaks that nothing had noticed. These are the tests for them. The links out of the game are above, with the test that was there already.

### `src/ui/free-play/visit.test.ts` the pit boss at the next table remembers a part of what he saw, and not all of it

- **Broke:** two breaks, one at a time, in `src/ui/free-play/visit.ts`. Had him remember all of it. Then none.
- **Saw:** a suspicion of 34 where 17 was expected. Then 0.

### `src/ui/free-play/visit.test.ts` help that was picked for one table isn’t back at the next one, once it’s been changed there

- **Broke:** in `src/ui/free-play/visit.ts`, kept what was picked for every later table.
- **Saw:** the running count "gone", where the player had brought it back at the table before.

### `e2e/details.spec.ts` on a phone, whoever sits down for the first time is told how to bet, until they have

- **Broke:** two breaks, one at a time, for the phones, in `src/ui/game/PhoneControls.tsx`. Left out the hint. Then told them what to click.
- **Saw:** nothing where "Tap a matchstick to bet." was expected. Then "To bet, click a matchstick or press 1."

### `e2e/release.spec.ts` “Try again” fetches a game that didn’t load, as soon as there’s a connection

- **Broke:** two breaks, one at a time, in `src/main.tsx`. Had the button do nothing. Then took a style sheet that didn't arrive for a mistake of ours, which is how it was.
- **Saw:** that the page was never loaded again. Then "Unable to preload CSS for …", without a button, where "The game didn’t load. Check your connection." was expected.

### `e2e/release.spec.ts` a browser that can’t draw the table is told so, and not to look at its connection

- **Broke:** four breaks, one at a time, in `src/ui/Table.tsx`. Blamed the connection for everything. Then went by the kind of error, which is how it was. Then had no way back. Then had one for somebody who's trying out a level, which has no title.
- **Saw:** "The table didn’t load. Check your connection.", twice. Then no button to the title. Then one where none was expected.

### `e2e/release.spec.ts` a browser that’s full says so on every page between two tables, and never on top of what’s there

- **Broke:** seven breaks, one at a time. In `src/ui/levels/levels.css`, laid the note on top of the page, which is how it was. Then in `src/ui/levels/ComingNext.tsx`, said that the game is saved whether or not it is. Then left the note out of each of the five pages, one after the other.
- **Saw:** the note on "Count 100%" and "Bets 100%", or on "+$2,000" in the smaller desktop window. Then "It’s saved in this browser" under the note that says it isn't. Then no note, five times.

### `e2e/table.spec.ts` a browser that has no graphics chip to offer draws the same table without one

- **Broke:** in `src/table/renderers/open.ts`, went for the chip whether or not there's one.
- **Saw:** no table.

## Reno and level 6

The breaks are from session 15. Each one for a browser test was seen three times in three in every window.

### `src/ui/lessons/lesson.test.ts` a step with decks to look at > says how many are left and what the count is, and writes a share on each only when it’s asked to

- **Broke:** two breaks, one at a time, in `src/ui/lessons/lesson.ts`. Wrote the share on the decks in every step. Then left out the count beside the decks.
- **Saw:** a share of −2.5, where none was expected. Then no count, where −4 was.

### `src/ui/lessons/lesson.test.ts` a step with decks to look at > never says the count of cards that are still on their way

- **Broke:** in `src/ui/lessons/lesson.ts`, wrote the count down while the cards were still being dealt. It was like that.
- **Saw:** 4, where none was expected yet.

### `src/ui/lessons/lesson.test.ts` a step with decks to look at > that asks for the true count wants it rounded down, and no card has anything to do with it

- **Broke:** three breaks, one at a time. In `src/ui/lessons/lesson.ts`, wanted the running count. Then wrote on every card what it counts after a wrong answer. Then in `src/counting/true-count.ts`, rounded toward zero.
- **Saw:** −5 was taken for right. Then card values, where none were expected. Then −2 was taken for right.

### `src/ui/lessons/lesson.test.ts` a step with decks to look at > that asks for a bet goes by the count divided by those, or by what’s left at the table

- **Broke:** two breaks, one at a time, in `src/ui/lessons/lesson.ts`. Bet by the running count. Then went by the decks at the table instead of those in the picture.
- **Saw:** $200 was right at +7 with two decks left, where $100 is. Then $50 was right at +4 with one deck left, where $200 is.

### `src/ui/lessons/lesson.test.ts` a step with decks to look at > comes back with the right bet down when the page was closed after it

- **Broke:** in `src/ui/lessons/lesson.ts`, put down the smallest bet.
- **Saw:** $25 on the table, where $200 was expected.

### `src/ui/lessons/lesson.test.ts` Lorraine teaches in her motel room, for the level’s own bets and by its own rules

- **Broke:** in `src/ui/lessons/table-for.ts`, taught it at the casino.
- **Saw:** "reno", where "motel" was expected.

### `src/ui/lessons/lessons.test.ts` a count that’s said over cards on the table is what those cards come to, and that hand is over

- **Broke:** two breaks, one at a time. In `round-down.ts`, dealt other cards than the count that's said. Then in `why-divide.ts`, left the hand in the middle. The first version of both lessons did that.
- **Saw:** 3, where 5 was expected. Then "play", where the hand should have been over.

**What reads the numbers in the lessons** had an entry already, and got a lot to do. In copies, one at a time: made the biggest bet from level 6 on 6 smallest bets, rounded to the nearest, rounded −1½ to −1, divided by the decks that are gone, and called a bet too small that was too big. Each time the sentences that aren't so any more were named. A reviewer made 39 mistakes like these by hand, in the lessons and around them, and about 25 went through at first. So whatever names a count, divides, or says "too much" or "bet more" has to be read by a rule of its own now, and taking that away for the counts let four sentences through.

### `src/ui/lessons/lessons.test.ts` the numbers in every lesson > say nothing new about dividing, rounding or whom to count that nobody has read

- **Broke:** three breaks, one at a time, in `testing/numbers.ts`. Let any sentence about rounding through. Then any about whom to count. Then knew “divided” and not “divide”, as before. The seven sentences in this test are from somebody who was told to refute that every wrong one is noticed, and all seven had got through.
- **Saw:** nothing against “The others at the table don’t matter”. For the other two only that the number before it isn’t so in every place, where “nobody can check what’s said about” was expected.

### `src/ui/levels/rules.test.ts` the card on arriving in Reno > has what changed since Hot Springs, one thing at a time, and one page for what didn’t

- **Broke:** three breaks, one at a time, in `src/ui/levels/rules.ts`. Showed every rule, changed or not. Then said nothing about doubling after a split. Then told somebody at the club that the rules had changed.
- **Saw:** "Blackjack pays 3 to 2" and "The dealer hits soft 17" as pages of their own. Then a page was missing. Then three pages at the club, where six were expected.

### `src/ui/levels/rules.test.ts` the card on arriving in Reno > says outright what level 1 taught to double and can’t be doubled here, and what to do instead

- **Broke:** two breaks, one at a time. In `src/ui/levels/rules.ts`, had an ace and a 6 stand instead of an ace and a 7. Then in `src/engine/rules.ts`, let Reno double any two cards.
- **Saw:** “Only with an ace and a 7 do you stand” wasn’t there. Then a 9 and every hand with an ace could be doubled.

### `src/ui/levels/rules.test.ts` the card on arriving in Reno > has the smallest bet, the pace and the quiet right, and says that no split hand is doubled

- **Broke:** two breaks, one at a time. In `src/ui/levels/rules.ts`, asked for $50. Then in `src/engine/rules.ts`, let a split hand be doubled in Reno.
- **Saw:** "Every bet is $25 or more" wasn't there. Then the table had nothing against doubling a split hand.

### `src/ui/levels/rules.test.ts` the card on arriving in Reno > has hands to try that can’t be doubled there, each with one right play by its own rules

- **Broke:** two breaks, one at a time, in `src/ui/levels/rule-hands.ts`. Dealt a 10 instead of a 9. Then called it right to hit an ace and a 7 against a 6.
- **Saw:** "double" was the right play, where "hit" was expected. Then "stand", where "hit" was.

### `src/ui/levels/reno.test.ts` what comes before level 6 > is a look at the place, its rule card, Lorraine, and then her four lessons

- **Broke:** two breaks, one at a time. In `src/ui/levels/parts.ts`, put the rule card before the place it's about. Then in `round-down.ts`, had Earl teach it.
- **Saw:** the card came first. Then nobody's name, where "lorraine" was expected.

### `src/ui/levels/reno.test.ts` what comes before level 6 > is only the lessons on another try

- **Broke:** in `src/ui/levels/parts.ts`, showed everything again.
- **Saw:** seven parts, where four were expected.

### `src/ui/levels/reno.test.ts` Earl in Reno > may be in the casino, and says why: it’s Las Vegas that shuts its doors on him

- **Broke:** two breaks, one at a time. In `broke-reno.ts`, sent him out on the street. Then in `arriving-in-reno.ts`, had Gus say nothing about what he may do there.
- **Saw:** "strip" among the places. Then "Make yourself at home", where "You can have a drink" was expected.

### `src/ui/levels/reno.test.ts` Earl in Reno > never touches a card, and is never seen to know the player

- **Broke:** two breaks, one at a time. In `broke-reno.ts`, had him hand over the money. Then in `broke-reno-again.ts`, gave him a deck of cards.
- **Saw:** no newspaper. Then "stand", the picture with the cards, where only "out" was expected.

### `src/ui/levels/reno.test.ts` Earl in Reno > says something else about Gus than he said about Dub

- **Broke:** in `arriving-in-reno.ts`, had Earl say what the draft had: "Don't show him one."
- **Saw:** that line, which is too close to "So don't give him one."

### `src/ui/levels/reno.test.ts` Lorraine and the player > have a history that’s set up: a hustle, a bad end, and each sure that it was the other

- **Broke:** two breaks, one at a time, in `reno-meeting.ts`. Left it open whom the player suspects. Then told a part of it only after one of the replies.
- **Saw:** “You say it was her, and she says it was you” wasn’t there. Then "St. Louis" wasn't among what everybody hears.

### `src/ui/levels/reno.test.ts` Lorraine and the player > and not explained: nobody says who it really was, or that there’s more to it

- **Broke:** three breaks, one at a time, in `reno-meeting.ts`. Had her say that somebody set them up. Then had Earl know about St. Louis. Then said that it was neither of them, which leaves only somebody else.
- **Saw:** the scene was named, twice, and once Earl's line was another one.

### `src/ui/levels/reno.test.ts` nobody chats at the table in Reno, as the rule card says

- **Broke:** in `src/ui/game/dealer-words.ts`, moved what Virgil says to level 6.
- **Saw:** Virgil, where nobody was expected.

### `src/ui/levels/reno.test.ts` the finished story > has a scene and lessons before every level up to there, and none after it

- **Broke:** the same.
- **Saw:** level 7 had no scene. The first version of this test crashed there instead of failing, which doesn't count.

### `src/ui/game/in-a-level.test.ts` the decks left, beside the true count > are what the true count was divided by, after every card that has landed

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Went by the tray instead of the cards that have landed. Then said nothing of them to a screen reader.
- **Saw:** 2 decks, where 1½ were expected. Then "True count −5." with nothing after it.

### `src/ui/game/in-a-level.test.ts` the decks left, beside the true count > are never there without it: not when the count is asked for, and not where nobody asked for them

- **Broke:** two breaks, one at a time, in `src/ui/game/sitting.ts`. Left them there when the true count is hidden. Then showed them at every table.
- **Saw:** 2 decks, where nothing was expected, both times.

### `src/ui/forgets.test.ts` only Safari’s engine clears a game, and not for whoever opened it from the Home Screen

- **Broke:** two breaks, one at a time, in `src/ui/forgets.ts`. Turned around what the Home Screen means. Then told a Mac about it too.
- **Saw:** nothing was said on an iPhone. Then a line about the Home Screen on a Mac, which has none.

### `src/ui/forgets.test.ts` what’s said about the Home Screen lets nobody expect this game there, and it opens by itself

- **Broke:** two breaks, one at a time. In `src/ui/levels/words.ts`, promised it without a word about this game. Then in `index.html`, left out the tag.
- **Saw:** "So put it there", where "it's a new one" was expected. Then no such tag.

### `src/ui/lessons/reno-test.test.ts` the decks to count > are real ones: no card twice, and nobody plays anything but the chart

- **Broke:** two breaks, one at a time, in `src/ui/lessons/reno-test.ts`. Began the count again with every hand. Then let hands through with an ace for the dealer.
- **Saw:** a count of 3, where 2 was expected. Then a hand with "A 2" for the dealer.

### `src/ui/lessons/reno-test.test.ts` the decks to count > are others each time, and good for telling who counts from who doesn’t

- **Broke:** three breaks, one at a time, in `src/ui/lessons/reno-test.ts`. Dealt the same decks every time. Then took any decks, however few good counts there are. Then took decks where going on after a shuffle can be right, which the first version of this test didn't notice.
- **Saw:** 1 deck, where 200 were expected. Then 1 good count, where at least 3 were. Then a last count of 1 or less before every shuffle.

### `src/ui/lessons/reno-test.test.ts` who gets to Reno > everybody who does what Hot Springs asks, with a slip in each part

- **Broke:** two breaks, one at a time, in `src/ui/lessons/reno-test.ts`. Allowed no slip. Then wanted exactly the bet that the table says, where any raise is right.
- **Saw:** nobody passed, where all 40 were expected to, both times.

### `src/ui/lessons/reno-test.test.ts` who gets to Reno > they have it at the moment of the last answer, and nobody else does

- **Broke:** in `src/ui/lessons/reno-test.ts`, handed the game to everybody who gets to the end.
- **Saw:** it was handed over at “Your bets were right 6 times out of 9.”

### `src/ui/lessons/reno-test.test.ts` who gets to Reno > however much they raise: nobody runs out of chips or into half a dollar

- **Broke:** in `src/ui/lessons/reno-test.ts`, gave them $500 for all nine hands, as before.
- **Saw:** the table refused a bet, for want of cash, at 20 smallest bets a hand.

### `src/ui/lessons/reno-test.test.ts` who gets to Reno > nobody with a habit instead of a count

- **Broke:** two breaks, one at a time, in `src/ui/lessons/reno-test.ts`. Let anybody through whatever they bet, and then whatever they count.
- **Saw:** somebody who never raises passed. Then somebody who says zero every time did.

### `src/ui/lessons/reno-test.test.ts` who gets to Reno > nobody who doesn’t know the chart, and they find out before they’ve counted anything

- **Broke:** in `src/ui/lessons/reno-test.ts`, went on to the counting whatever they had played.
- **Saw:** they were asked for the count.

### `src/ui/lessons/reno-test.test.ts` who gets to Reno > nobody with two wrong in a part, whatever the others were

- **Broke:** in `src/ui/lessons/reno-test.ts`, allowed two slips.
- **Saw:** all 40 passed, where nobody was expected to.

### `src/ui/lessons/reno-test.test.ts` what’s said > is two short sentences at the most, and gives the count only once it’s been given wrong

- **Broke:** two breaks, one at a time, in `src/ui/lessons/reno-test.ts`. Never said what the count was. Then said a number after a right answer.
- **Saw:** it wasn't said once, where 8 times were expected. Then "That's it, +2."

### `src/ui/lessons/reno-test.test.ts` what’s said > at the end is how each part went, and what Reno takes

- **Broke:** two breaks, one at a time, in `src/ui/lessons/reno-test.ts`. Spoke of the count when it was the bets. Then called 8 of 9 too few.
- **Saw:** "Your count was right 6 times", where the bets were meant. Then a cross where a check mark was expected.

### `src/ui/lessons/reno-test.test.ts` what it’s said to be before it begins > is as many hands and decks as there are, and about as long as it takes

- **Broke:** three breaks, one at a time, in `src/ui/levels/words.ts`. Promised six hands to count. Then asked for nine of the twelve by the chart. Then said that it takes two minutes.
- **Saw:** “Then 9 more” wasn’t there, and then “10 have to be right”. Then it was off by more than a minute.

### `src/ui/lessons/reno-test.test.ts` what it’s said to be before it begins > and Earl never says that it’s nearly over while there’s more to come

- **Broke:** in `src/ui/lessons/reno-test.ts`, had him say what he says before level 1.
- **Saw:** "Halfway there.", with fourteen hands to go.

### `src/ui/lessons/reno-test.test.ts` what it’s said to be before it begins > and whoever plays the hands wrong is told what to look at, and never that it’ll be taught

- **Broke:** in `src/ui/lessons/reno-test.ts`, promised lessons.
- **Saw:** "We'll work on doubling and aces", where "Brush up on" was expected.

### `src/ui/lessons/reno-test.test.ts` nothing helps on the way, and nothing counts before the cards have landed

- **Broke:** three breaks, one at a time, in `src/ui/lessons/reno-test.ts`. Took a count before the cards had landed. Then showed the count. Then left the hand on the table while it asked for the count, so that anybody could add it up. It was like that.
- **Saw:** it was one hand further. Then a running count of 0, where none was expected. Then the last bet being paid, where the cards being cleared away was expected.

### `e2e/reno.spec.ts` a game that the first release left waiting for Reno goes on through level 6, to what’s next

- **Broke:** two breaks, one at a time. In `src/progress/levels.ts`, finished the story at level 5 again. Then in `src/ui/levels/LevelsPage.tsx`, promised a level 7.
- **Saw:** no arrival in Reno. Then “Go on”, where the page that says what’s next was expected.

### `e2e/reno.spec.ts` a game from the test version before the first release opens, and can get to Reno

- **Broke:** in `src/ui/levels/LevelsPage.tsx`, let somebody play on at a level that has no lessons yet.
- **Saw:** “Level 8”, where “More of Reno to come” was expected.

### `e2e/reno.spec.ts` the rule card in Reno says what has changed, one thing at a time, in every window, and then has two hands

- **Broke:** two breaks, one at a time. In `src/ui/levels/RuleCard.tsx`, left out what’s new in the room. Then in `src/ui/game/wording.ts`, didn’t say why neither hand can be doubled.
- **Saw:** “Double only on 10 or 11” came first. Then “Not right now.” on the button, where the rule was expected.

### `e2e/reno.spec.ts` the decks in a lesson are all in sight in every window, with the count beside them

- **Broke:** two breaks, one at a time. In `src/ui/lessons/Teaching.css`, drew the decks nearly three times as big. Then in `Decks.tsx`, left out the half deck.
- **Saw:** “something is cut off”. Then 1 deck, where 2 were expected for “1½ decks left”.

### `e2e/reno.spec.ts` a wrong true count in a lesson says how to divide, and the right one has to be given

- **Broke:** two breaks, one at a time, in `src/ui/lessons/lesson.ts`. Rounded toward zero. Then wrote on the cards what they count.
- **Saw:** −2 was taken for right at −5 with two decks left. Then numbers on the cards, where none were expected.

### `e2e/reno.spec.ts` at level 6 the table says how many decks are left with the true count, until it asks for it

- **Broke:** five breaks, one at a time. In `src/ui/game/controls.tsx`, didn’t show the decks. Then in `src/ui/levels/playthrough.ts`, didn’t ask the table for them. Then in `src/ui/game/wording.ts`, said what was fine as before. Then left the true count there while it’s asked for. Then in `CountCheck.tsx`, didn’t say what the numbers under the cards are.
- **Saw:** “True count +2” with nothing after it, twice. Then “−3 to −1 was fine”, where “Anything from” was expected. Then the count that was asked for. Then no line under the cards.

### `e2e/reno.spec.ts` whoever has no game any more can show what Hot Springs taught them, and begins in Reno

- **Broke:** four breaks, one at a time. In `src/ui/levels/LevelsPage.tsx`, began at the kitchen table. Then gave them the $2,000, as when a level is tried out. Then in `src/ui/Table.tsx`, left the last hand in what a screen reader has when a new table is laid out. Then in `src/ui/lessons/reno-test.ts`, began the game only once “On to Reno” is pressed, as before.
- **Saw:** level 1, where 6 was expected. Then $2,000 of their own, where $200 was. Then cards on a table that’s empty. Then no game at the moment of passing.

### `e2e/reno.spec.ts` whoever doesn’t pass gets no game, only another try with other decks

- **Broke:** two breaks, one at a time. In `src/ui/lessons/reno-test.ts`, let everybody through. Then in `src/ui/levels/BeginInReno.tsx`, dealt the same decks again.
- **Saw:** “There’s a game here already”, where “Not yet” was expected. Then “Your count slipped, and your bets with it”, where only the count should have been wrong.

### `e2e/reno.spec.ts` a game that’s there is never offered Reno in its place, and one that’s begun during the test stays

- **Broke:** two breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Put the new game in the place of the other one. Then didn’t take a game from a newer page for one.
- **Saw:** “The first look at Reno”, where “There’s a game here already” was expected. Then a button to begin in Reno, where none was expected.

### `e2e/reno.spec.ts` a game that begins while the title is open takes the button away, and pressing it late does nothing

- **Broke:** two breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Led on without looking again. Then didn’t hear about another tab.
- **Saw:** the page about the test, where the title was expected. Then no way to carry on with the game from the other tab.

### `e2e/reno.spec.ts` a damaged game can’t be carried on, so Reno is offered then too, and so it is only once it’s finished

- **Broke:** two breaks, one at a time, in `src/ui/levels/LevelsPage.tsx`. Only offered it where there’s nothing at all. Then offered it before Reno is finished.
- **Saw:** no button. Then one where none was expected.

### `e2e/reno.spec.ts` without a connection, beginning in Reno says that it didn’t load, and leads back

- **Broke:** in `src/ui/levels/LevelsPage.tsx`, showed nothing.
- **Saw:** an empty page, where “This didn’t load” was expected.

### `e2e/reno.spec.ts` the test for Reno can be left at any moment, and Escape is enough on a desktop

- **Broke:** in `src/ui/lessons/LessonPage.tsx`, left out the way back.
- **Saw:** the test was still there.

### `e2e/reno.spec.ts` leaving the test and coming back to it deals other decks, so nobody can write the answers down

- **Broke:** in `src/ui/levels/LevelsPage.tsx`, drew one seed for as long as the page is open, as before.
- **Saw:** the same first cards both times.

### `e2e/reno.spec.ts` a browser that can’t save tells whoever passes, before they go on

- **Broke:** in `src/ui/levels/BeginInReno.tsx`, went on without a word.
- **Saw:** “The first look at Reno”, where “You passed” was expected.

### `e2e/reno.spec.ts` and whoever goes back to the title instead finds the game there, for as long as the page is open

- **Broke:** in `src/ui/levels/LevelsPage.tsx`, forgot the game of whoever goes back to the title. The first version of this test never went there, and didn’t notice.
- **Saw:** no word on the title about a game that isn’t saved.

## A livelier table

The breaks are from session 15b. Each one for a browser test was seen three times in three, in every window it is for.

### `src/ui/deck/deck-game.test.ts` a deck against the clock > begins face down with the clock standing still, and turns one card for each press

- **Broke:** two breaks, one at a time. In `src/progress/deck-clock.ts`, never stopped on the way. In `src/ui/deck/deck-game.ts`, never told the watch what the clock was at.
- **Saw:** the first question was the one “at the end”, where the one “at a stop” was expected. Then 0 on the clock, where 10 seconds were expected.

### `src/ui/deck/deck-game.test.ts` a deck against the clock > goes on right away after a right count, and after a wrong one once the cards have been seen

- **Broke:** two breaks, one at a time. In `src/ui/deck/deck-game.ts`, turned cards while others are being looked at. Showed the last card before the player was done with looking.
- **Saw:** a card was turned while the others were being looked at. Then 52 cards face up, where 51 were expected.

### `src/ui/deck/deck-game.test.ts` a deck against the clock > says how it went next to the best one so far, and keeps a better one at once

- **Broke:** in `src/ui/deck/deck-game.ts`, kept no best time.
- **Saw:** the second deck was “first” too, where “best” was expected, with 38.4 seconds before it.

### `src/ui/deck/deck-game.test.ts` a deck against the clock > has another order of cards every time, and the same ones for the same seeds

- **Broke:** in `src/ui/deck/deck-game.ts`, drew one seed for as long as the page is open.
- **Saw:** one order of cards in six decks, where six were expected.

### `src/ui/deck/deck-game.test.ts` a deck against the clock > is put away when nobody can see it while the clock runs, and only then

- **Broke:** two breaks, one at a time. In `src/ui/deck/deck-game.ts`, put it away while the count is asked for too. Let the clock run on.
- **Saw:** the second deck, where the first was still waiting to begin. Then the first one with its clock running, where a new one was expected.

### `src/ui/deck/deck-game.test.ts` a deck against the clock > tells whoever is watching about every change, and nobody about a press that did nothing

- **Broke:** in `src/ui/deck/deck-game.ts`, told everybody again though nothing had changed.
- **Saw:** three changes were heard of, where there were two.

### `src/ui/deck/guessers.test.ts` somebody clever who doesn’t count > gets no further by adding up the last few cards, or by what they were told

- **Broke:** in `src/progress/deck-clock.ts`, let the count change by no more than 1 up to each stop.
- **Saw:** one try in 27 was right (0.0364), where fewer than one in 40 may be.

### `src/ui/deck/guessers.test.ts` somebody clever who doesn’t count > gets no further with the best answer there is to the last cards, at the stops and at the end

- **Broke:** in `src/progress/deck-clock.ts`, stopped so early that a few cards are all there is to know.
- **Saw:** 18 tries in 100 were right for somebody who remembers the last 7 cards, where fewer than 5 may be.

### `src/ui/deck/words.test.ts` what’s said around a deck against the clock > has the times right, to a tenth of a second

- **Broke:** two breaks, one at a time. In `src/ui/deck/words.ts`, wrote 1:0.0 for a minute. Left out the tenths.
- **Saw:** “1:0.0”, where “1:00.0” was expected. Then “48 seconds” for 48.3.

### `src/ui/deck/words.test.ts` what’s said around a deck against the clock > says beforehand how often the deck stops, and it stops that often

- **Broke:** two breaks, one at a time. In `src/ui/deck/words.ts`, spoke of one stop. In `src/progress/deck-clock.ts`, only stopped once.
- **Saw:** “I’ll stop you once on the way”, where “twice” was expected. Then the other way around.

### `src/ui/deck/words.test.ts` what’s said around a deck against the clock > says what the clock does, and it does that

- **Broke:** two breaks, one at a time. In `src/ui/deck/words.ts`, said that it runs on. In `src/progress/deck-clock.ts`, let it run on while the count is asked for.
- **Saw:** “It runs on while I ask.”, where “It stands still whenever I ask.” was expected. Then a clock that was running at the first question.

### `src/ui/deck/words.test.ts` what’s said around a deck against the clock > says what becomes of the deck while the phone is upright

- **Broke:** in `src/ui/deck/words.ts`, swapped the two.
- **Saw:** “The clock was running, so that deck was put away.”, where “The deck is waiting, and the clock stands still.” was expected.

### `src/ui/deck/words.test.ts` what’s said around a deck against the clock > names a time to aim for that’s in the research, with the book it’s from

- **Broke:** two breaks, one at a time. In `src/ui/deck/words.ts`, aimed for the 30 seconds that nobody could confirm. Praised a time with a wrong count.
- **Saw:** the row in the research says 20 seconds, and not 30. Then a word about players for a deck with a wrong count.

### `src/ui/deck/words.test.ts` what’s said around a deck against the clock > says what the last card was, and that the deck comes to zero with it

- **Broke:** in `src/ui/deck/words.ts`, turned the last card’s value around.
- **Saw:** “The last one is a 2. It counts −1”, where +1 was expected.

### `src/ui/deck/words.test.ts` what’s said around a deck against the clock > says where to go on from, whether the count was right or not

- **Broke:** in `src/ui/deck/words.ts`, called a wrong count right.
- **Saw:** “That’s it, −2. Go on.”, where “Go on from −2.” was expected.

### `src/ui/deck/words.test.ts` what’s said around a deck against the clock > says how a time compares, and only calls it a best one when it is

- **Broke:** in `src/ui/deck/words.ts`, called a slower time the best.
- **Saw:** “that’s your best”, where “Your best is 41.3 seconds.” was expected.

### `src/ui/deck/words.test.ts` what’s said around a deck against the clock > tells nobody off, and is never more than three short sentences

- **Broke:** in `src/ui/deck/words.ts`, told somebody that they were slow.
- **Saw:** “Too slow. Your best is 41.3 seconds.”, where neither word is allowed.

### `src/ui/game/in-a-level.test.ts` a hand > is on the table from the moment it’s dealt until its cards are gone

- **Broke:** in `src/ui/game/sitting.ts`, only called it a hand while the player can do something.
- **Saw:** no hand on the table while the cards were on their way, where one was expected.

### `src/ui/levels/at-once.test.ts` a word right after a wrong play > comes after every wrong one, and never where that play is right by either chart

- **Broke:** two breaks, one at a time. In `src/ui/levels/at-once.ts`, answered a right play too. Answered a play that’s right by the chart for one deck.
- **Saw:** a list of plays that got a word though they’re right, beginning with splitting two 2s against a 2. Then the 35 that only the chart for one deck allows, such as doubling an 8 against a 5.

### `src/ui/levels/at-once.test.ts` a word right after a wrong play > says what was right for that hand, by the chart that’s taught

- **Broke:** three breaks, one at a time. In `src/ui/levels/at-once.ts`, called a soft 17 a 17. Said what the player did instead of what was right. Didn’t say that it can’t be doubled any more.
- **Saw:** lists of what was wrong: “17 against a 2: hit” for a 2, 2, 2 and ace, then “A pair of 2s against a 2: hit” where splitting was right, then “4 against a 2: hit” without a word on why it’s no pair any more.

### `src/ui/levels/at-once.test.ts` a word right after a wrong play > gives a reason that’s true of that hand, against that card, worked out from the rules

- **Broke:** six breaks, one at a time. In `src/ui/levels/at-once.ts`, drew the line at 13 against a 4. Called a 7 trouble for the dealer. Gave a 16 the reason that’s for 17 and up. Had everything that’s doubled be doubled against a 2 as well. Said that a 9 is never strong enough for twice the bet. Called a hard 13 only 13 where it says what’s never doubled.
- **Saw:** each time a list of what isn’t so. First “don’t hit hard 13 or more” for a 12 against a 4, then a 13 against a 7 that got the reason for a 12, then “Never take a card on hard 17 or more” for a 16 against a 2, then “9 doubles only against 2 to 6”, then “9 is never strong enough for twice the bet” for a 9 against a 7, and then “12 is never strong enough”, which leaves out that it’s a hard one.

### `src/ui/levels/at-once.test.ts` a word right after a wrong play > is two short sentences at the most

- **Broke:** in `src/ui/levels/at-once.ts`, added a third sentence.
- **Saw:** three sentences, where two are the most.

### `src/ui/levels/at-once.test.ts` a word right after a wrong play > turns down insurance whatever the hand is, and says nothing when the player did

- **Broke:** in `src/ui/levels/at-once.ts`, answered whoever turned it down as well.
- **Saw:** “Turn insurance down”, where nothing was expected.

### `src/ui/levels/at-once.test.ts` a word right after a wrong play > is only for plays and insurance, and only at the levels where those are being learned

- **Broke:** two breaks, one at a time. In `src/progress/levels.ts`, went on with it to the last level. Answered a wrong count as well.
- **Saw:** levels 1 to 9, where 1 to 3 were expected. Then “Wrong.” for a count, where nothing was.

### `src/ui/levels/at-the-table.test.ts` a word at once > is there from the wrong play on until the cards of that hand are gone, at levels 1 to 3

- **Broke:** three breaks, one at a time. In `src/ui/levels/at-once.ts`, kept it for the next hand. In `src/ui/game/sitting.ts`, let the hand go on while the count is asked for. In `src/ui/levels/playthrough.ts`, had nobody hear it again after coming back.
- **Saw:** the last hand’s “17 against a 7: stand” while the next one was dealt. Then the hand was still on the table when the count was asked for, and then nobody heard it again after coming back.

### `src/ui/levels/at-the-table.test.ts` a word at once > isn’t heard any more by somebody who comes back once that hand is over, whenever that is

- **Broke:** in `src/ui/game/sitting.ts`, said it again while the dealer shuffles.
- **Saw:** “15 against an 8: hit” was said again while the dealer shuffled, where it may not be.

### `src/ui/levels/at-the-table.test.ts` a word at once > is heard by somebody who can’t see it, once, at levels 1 to 3 and nowhere else

- **Broke:** two breaks, one at a time. In `src/ui/levels/playthrough.ts`, never had it read out. Had it read out at every level.
- **Saw:** it was never heard, where once was expected at levels 1 to 3. Then once at every level.

### `src/ui/levels/at-the-table.test.ts` a word at once > gives nothing away: with other cards face down and to come, it’s the same

- **Broke:** in `src/counting/grade.ts`, put the face-down card in the grade.
- **Saw:** “16 against a 10” and “16 against a 6”, with the face-down card in them, where all three were “16 against a 7”.

### `src/ui/levels/at-the-table.test.ts` a word at once > changes nothing else: the hand, its grade and everything after it are as they were

- **Broke:** in `src/ui/game/sitting.ts`, forgot the last bet along with it.
- **Saw:** a last bet of 0, where $25 was expected.

### `src/ui/levels/at-the-table.test.ts` a dealer who speeds up > is as fast after closing the page as before, whenever that is

- **Broke:** in `src/ui/levels/playthrough.ts`, began at the level’s own speed again.
- **Saw:** no right count in a row after opening the page again, where there was one.

### `src/ui/levels/at-the-table.test.ts` a dealer who speeds up > is told to the page at the moment of the answer that did it

- **Broke:** in `src/ui/levels/playthrough.ts`, told nobody.
- **Saw:** nobody was told, where it was expected at the third, sixth and ninth answer.

### `src/ui/levels/at-the-table.test.ts` a dealer who speeds up > is at full speed for somebody who counts right well before the level is over

- **Broke:** in `src/progress/streak.ts`, asked for eight in a row for each speed.
- **Saw:** 24 hands at level 3, where fewer than 21 were expected.

### `src/ui/levels/broke.test.ts` a word with Earl > has the right amount in each place: what he hands over, and what he’s owed with it

- **Broke:** four breaks, one at a time. In `broke-reno.ts`, swapped the stake and the debt. The same in `broke-club-more.ts`. The same in `broke-strip-again.ts`. In `src/story/loans.ts`, swapped them everywhere.
- **Saw:** “There’s $3,456 in that newspaper”, where $1,000 was expected, and the same for each of the others.

### `src/ui/levels/hot-springs.test.ts` what comes before the levels at the club > has nothing after the deck that says how it went, because it may have been skipped

- **Broke:** two breaks, one at a time. In `after-the-deck.ts`, said what he said before. Praised the count of somebody who may have skipped it.
- **Saw:** the scene had “got to the end” in it, and then “counted”, where neither is allowed.

### `src/ui/levels/reno.test.ts` what’s said about the money before beginning in Reno is what happens to it

- **Broke:** two breaks, one at a time. In `src/ui/levels/words.ts`, named all that Reno takes as the loan. In `src/progress/story.ts`, gave them $1,000 of their own.
- **Saw:** “Earl lends you the other $2,000”, where $1,800 was expected. Then $1,000 in their pocket, where $200 was.

### `e2e/deck.spec.ts` a deck is counted down from the title, without a game, and its time is there after closing the page

- **Broke:** three breaks, one at a time. In `src/story/Title.tsx`, said nothing of the best time. In `src/progress/best-time.ts`, didn’t save it. Kept it in the place of the saved game.
- **Saw:** “Against the clock”, where “Your best:” was expected. Then “nothing was kept”, twice.

### `e2e/deck.spec.ts` turning cards as fast as anybody can never answers what’s asked, with one thumb or two, in deck 40

- **Broke:** in `src/ui/deck/DeckPage.tsx`, let the presses that were meant for the deck through.
- **Saw:** the question was gone, because one of the presses had answered it.

### `e2e/deck.spec.ts` turning cards as fast as anybody can never answers what’s asked, with one thumb or two, in deck 43

- **Broke:** in `src/ui/game/use-leftover-presses.ts`, let a finger through that was down before the question, on a phone.
- **Saw:** the question was gone. The thumb that turned the last card had answered it when it was lifted. There are two decks because nobody noticed with deck 40 alone, while the test still tapped at whatever pace the computer had. With the page’s clock held, both notice.

### `e2e/deck.spec.ts` no press from before the question answers it, nor one right after it, and one that’s meant works at once

- **Broke:** three breaks, one at a time. In `src/ui/game/use-leftover-presses.ts`, let a finger through that was down before the question. Took a press for an answer a tenth of a second after the question. Had whoever has read it wait as long as at the end of a scene.
- **Saw:** an answer was taken where there was none, twice. Then none was taken from somebody who meant it, 0.7 seconds after the question.

### `e2e/deck.spec.ts` a phone that’s stuck when the question comes takes no tap for an answer that wasn’t one

- **Broke:** three breaks, one at a time. In `src/ui/game/use-leftover-presses.ts`, took it for seen before it was drawn. Went by when the page hears of a tap in the first moment. Went by it for the rhythm.
- **Saw:** an answer was taken where there was none, each time. The game did the same before this test was there: on a phone, a tap that came late had answered “0”.

### `e2e/deck.spec.ts` a tap that’s meant is an answer, however late the page hears of it

- **Broke:** in `src/ui/game/use-leftover-presses.ts`, dropped whatever the page only heard later.
- **Saw:** no answer was taken from somebody who tapped 0.9 seconds after the question.

### `e2e/deck.spec.ts` a press that was meant for the title doesn’t start the clock, and one that’s for the deck does

- **Broke:** two breaks, one at a time. In `src/ui/deck/DeckPage.tsx`, took every press for the deck. Went by when the page hears of it.
- **Saw:** five cards had been turned, where none was expected. Then three, by the presses that the page heard of a second later.

### `e2e/deck.spec.ts` the hand of the watch goes around with the clock, stands still with it, and goes on from there

- **Broke:** three breaks, one at a time. In `src/ui/deck/DeckPage.tsx`, let the hand go on while the clock stands still. Began at the top again after every stop. In `src/ui/deck/deck.css`, never moved it.
- **Saw:** the hand went on from 14.8 to 18.7 degrees while the clock stood still. Then it was back at 0 after a stop, where more than 12 were expected. Then it was still at 0 after two seconds.

### `e2e/deck.spec.ts` a press turns one card, however long it lasts, and a finger anywhere will do

- **Broke:** three breaks, one at a time. In `src/ui/deck/DeckPage.tsx`, turned a card for every repeat of a key that’s held down. Turned one for the finger and one for the click. Began with a finger anywhere.
- **Saw:** seven cards, where two were expected. Then five, where four were. Then one, before anybody had pressed the button.

### `e2e/deck.spec.ts` a wrong count shows where it slipped, and the deck goes on from the right one, with no best time

- **Broke:** two breaks, one at a time. In `src/ui/deck/deck-game.ts`, went on without the cards. In `src/ui/deck/deck.css`, gave the cards all the room they want.
- **Saw:** no word of “It’s −6, and you said −4”. Then “Go on” was out of the window at 844 by 390. There’s room for all of it on a desktop, so only the phones notice that one.

### `e2e/deck.spec.ts` a deck that nobody can see is put away while the clock runs, and waits while it doesn’t

- **Broke:** five breaks, one at a time. In `src/ui/deck/DeckPage.tsx`, didn’t hear that the page was hidden. The other four are for a phone: didn’t hear that it was turned. Said that a deck is waiting which has just been put away. Said so for a moment before it said what became of it. Said that it was put away while the count is asked for.
- **Saw:** no “You were gone for a moment”, the first two times. Then “The deck is waiting, and the clock stands still.”, where that deck was gone, alone and then as the first of two. Then “The clock was running, so that deck was put away.” at a stop, where it was still there.

### `e2e/deck.spec.ts` a best time can’t be undone in a second tab, and is there in both at once

- **Broke:** in `src/ui/best-time.ts`, didn’t hear about the other tab.
- **Saw:** the other tab said nothing of “Your best is 0.4 seconds”.

### `e2e/deck.spec.ts` a browser that can’t keep anything says so, and the time is there as long as the page is

- **Broke:** two breaks, one at a time. In `src/ui/deck/DeckPage.tsx`, said nothing. In `src/ui/levels/LevelsPage.tsx`, went to the page about the game in the same tab.
- **Saw:** “That’s your time to beat”, without a word on how long it’s kept. Then a link that opens in the same tab.

### `e2e/deck.spec.ts` every button on the title is in sight and can be pressed in every window, with a game and without

- **Broke:** two breaks, one at a time. In `src/story/Title.css`, let a third button in beside the two halves. Let no word on them take a second line.
- **Saw:** the words on “Begin in Reno” ran over its edge. Then those on “Free Play” did.

### `e2e/deck.spec.ts` a deck is in sight in every window at every moment, and nothing keeps anybody out of it

- **Broke:** three breaks, one at a time. In `src/ui/deck/deck.css`, made the card too big for a phone, on a phone. Made the card too big for a desktop, at a desktop. Let the card and the hand of the watch move for somebody who wants it still.
- **Saw:** only 83% of the card was in the window on a phone, and 61% on a desktop. Then the stopwatch was moving.

### `e2e/deck.spec.ts` the keyboard is enough for all of it, and a screen reader hears each card and what’s asked

- **Broke:** two breaks, one at a time. In `src/ui/deck/DeckPage.tsx`, didn’t say which card it is. Left the keyboard nowhere after the stop.
- **Saw:** nothing was read out, where a card was expected. Then the button didn’t have the focus.

### `e2e/deck.spec.ts` before level 4 everybody gets a deck of their own, and the story goes on whatever comes of it

- **Broke:** two breaks, one at a time. In `src/ui/levels/parts.ts`, left it out. In `src/ui/levels/LevelsPage.tsx`, let somebody who tries out a level beat the player’s own time.
- **Saw:** “To the shuffle”, where “A deck against the clock” was expected. Then “that’s your best. It was 1 minute 0.0 seconds”, which was the player’s own.

### `e2e/deck.spec.ts` without a connection the deck says that it didn’t load, and leads back

- **Broke:** in `src/ui/levels/LevelsPage.tsx`, showed nothing.
- **Saw:** an empty page, where “This didn’t load” was expected.

### `e2e/deck.spec.ts` a deck that’s settled by the address is none of the player’s own times, and never comes twice

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelsPage.tsx`, let a deck with a seed count as the player’s own. Dealt the same one again after going to the title and back.
- **Saw:** the player’s own best time was 4.5 seconds, where there should be none. Then the same first 14 cards, with the same count.

### `e2e/livelier.spec.ts` a wrong play at Earl’s table gets a word at once, beside the cards and never on them

- **Broke:** four breaks, one at a time. In `src/ui/levels/LevelTable.tsx`, said nothing. In `src/table/layout.ts`, made its place so wide that it lies on the cash, on a phone. In `src/ui/game/AtOnce.css`, let it shrink with the table, on a phone. Made it so big that its end is cut off, at a desktop.
- **Saw:** nothing was there. Then it lay on “Matchsticks 201”. Then letters of 10.4 pixels, where 13 is the least. Then its end was cut off.

### `e2e/livelier.spec.ts` a wrong play at the club gets what Earl would say, in Virgil’s place, and never on a card

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelTable.tsx`, had Earl at the club. In both layouts, let Virgil and Earl talk at once.
- **Saw:** no “Earl would say” anywhere. Then somebody else was talking in the same place.

### `e2e/livelier.spec.ts` the word is there after closing the page, holds nothing up, and is gone before the count is asked for

- **Broke:** in `src/ui/levels/LevelTable.tsx`, left it there after the hand.
- **Saw:** it was still there when the count was asked for.

### `e2e/livelier.spec.ts` from level 4 on a wrong play waits for the report card, and the tests say nothing until the end

- **Broke:** in `src/ui/levels/LevelTable.tsx`, answered at every level.
- **Saw:** a word about the play was there at level 4, where none was expected.

### `e2e/livelier.spec.ts` a second right count in a row is seen and heard, and nothing is said while it’s asked for

- **Broke:** three breaks, one at a time. In `src/ui/game/CountCheck.tsx`, began with the third. Said how many it’s been while the count is asked for. In `src/ui/game/Game.tsx`, let nobody hear it.
- **Saw:** no “2 in a row”. Then “1 in a row” before the answer. Then nothing was heard, where a chip was expected.

### `e2e/livelier.spec.ts` a third one makes Virgil faster and says so, and he still is after closing the page

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelTable.tsx`, kept the level’s own speed. In `src/ui/game/CountCheck.tsx`, didn’t say why.
- **Saw:** still “slow”, where “medium” was expected. Then “3 in a row” without “Virgil picks up the pace.”

### `e2e/livelier.spec.ts` a wrong count ends it without a word of blame, and takes one speed back

- **Broke:** two breaks, one at a time. In `src/progress/streak.ts`, took no speed back. In `src/ui/game/wording.ts`, said what was lost.
- **Saw:** still “brisk”, where “medium” was expected. Then “You lost your streak.”

### `e2e/livelier.spec.ts` whatever is said about a wrong count after a long shoe is in the window, and inside its frame

- **Broke:** two breaks, one at a time. In `src/ui/game/Game.css`, let the panel grow as far as it likes, at a desktop. Had the cards give way to nothing, on a phone.
- **Saw:** the panel ended below the window at 1024 by 600. Then the last line was under its frame at 844 by 390. At first no window was low enough to notice the first one. The same again in session 16, when it began to count only the cards that really come again.

### `e2e/livelier.spec.ts` the longest explanation of a wrong count leaves room for everything under it

- **Broke:** in `src/ui/game/Game.css`, put what’s under the cards on two lines, on a phone.
- **Saw:** “The dealer slows down a little.” was under the frame at 844 by 390.

### `e2e/livelier.spec.ts` where every card waits for a tap, right counts in a row are only counted

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelTable.tsx`, promised a faster dealer in the kitchen. In `src/ui/PlayerSettings.tsx`, said that three right counts make it faster there.
- **Saw:** three dots on the way to a faster dealer, where none were expected. Then the settings didn’t say that every card waits.

### `e2e/livelier.spec.ts` the dealer can be kept at the level’s own speed, and what the settings say is so

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelTable.tsx`, sped up whatever was set. Said that the dealer goes faster when nobody does.
- **Saw:** the settings didn’t say “Dealing speed: Slow”. Then “Virgil picks up the pace”, though he didn’t.

### `e2e/livelier.spec.ts` Free Play stays at the speed that was picked, however many counts are right

- **Broke:** in `src/ui/game/Game.tsx`, made something of it there too.
- **Saw:** “3 in a row. The dealer picks up the pace.”, where nothing was expected.

### `e2e/livelier.spec.ts` somebody who goes broke in Reno with a debt already hears both amounts, each in its place

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelTable.tsx`, swapped what he lends and what he’s owed. Left out what he has just lent.
- **Saw:** “There’s $2,800 in that newspaper”, where $1,000 was expected. Then “That’s $1,800 you owe me”, where $2,800 was.

## Levels 7 and 8

The breaks are in the order of the files. Each was made in a copy of the project, one at a time.

### `src/ui/table-sounds.test.ts` the table’s sounds > nothing that’s done about a pit boss can be heard, and neither can new chips

- **Broke:** in `src/ui/table-sounds.ts`, had a tip sound like a chip again.
- **Saw:** a chip was heard, where silence was expected.

### `src/ui/free-play/words.test.ts` whoever comes from the Story is told that the count decides on some plays here, and where it teaches them

- **Broke:** in `src/ui/free-play/words.ts`, said “later” again.
- **Saw:** the sentence had “The Story teaches them later.”, where “at level 8” was expected.

### `src/ui/testing/releases.test.ts` whatever a released version left in a browser > has the best time for a deck in it, from the release on that had one

- **Broke:** in `src/progress/best-time.ts`, looked for it in another place.
- **Saw:** null for the release that has one, where 14 tenths were expected.

### `src/ui/testing/releases.test.ts` a game that waited on the test version after level 6 > goes on with level 7, with every dollar, and then to the end of Reno

- **Broke:** two breaks, one at a time. In `src/progress/levels.ts`, had the story end with level 6. Then in `src/progress/story.ts`, lost a cent with every step.
- **Saw:** it still waited, where it should have gone on. Then $8,149.99, where $8,150 was expected.

### `src/ui/lessons/count-plays.test.ts` the published list is the five plays that were decided on, each with its number

- **Broke:** in `docs/research/counting-math.md`, wrote +3 for a 15.
- **Saw:** a 3 in the list, where a 4 was expected.

### `src/ui/lessons/count-plays.test.ts` every sentence about a play that goes by the count > is so at every count, for the hand it’s about and for every other one it takes in

- **Broke:** two breaks, one at a time. In `src/ui/lessons/scripts/twelve.ts`, had them stand one count too early against a 3. Then in `src/ui/lessons/scripts/by-heart.ts`, said it of a 9, which nobody on that table is holding.
- **Saw:** “12 3 at 1: hit, and not stand”. Then 19 such lines, from “16 9 at 2: hit, and not stand” on.

### `src/ui/lessons/count-plays.test.ts` every sentence about a play that goes by the count > is read here, or it isn’t about when to do something

- **Broke:** in `src/ui/lessons/scripts/sixteen-fifteen.ts`, said it in a way that nothing here reads.
- **Saw:** a list with that sentence in it, where an empty one was expected.

### `src/ui/lessons/count-plays.test.ts` every sentence about a play that goes by the count > would be noticed if its number were another one

- **Broke:** in the test itself, had everything stand from +2 on, so that wrong numbers pass.
- **Saw:** a lesson with a wrong number that nobody had noticed.

### `src/ui/lessons/count-plays.test.ts` the list of all five is the published one

- **Broke:** in `src/counting/count-plays.ts`, swapped the two for a 12.
- **Saw:** +3 and +2 for a 12, where +2 and +3 were expected.

### `src/ui/lessons/count-plays.test.ts` the scene before the lessons says how many there are, and nothing that they’d contradict

- **Broke:** in `src/story/scenes/the-truce.ts`, spoke of six.
- **Saw:** the scene without “There are 5 plays worth learning where the count overrules the chart”.

### `src/ui/lessons/count-plays.test.ts` at the table of level 8 > every hard hand, of two cards or more, is graded and explained as the list has it

- **Broke:** two breaks, one at a time. In `src/counting/strategy.ts`, had each play begin one count later. Then in `src/ui/levels/words.ts`, said “or less” where it’s below.
- **Saw:** “hit” on 12 against a 2 at +3, where “stand” was expected. Then “because the true count was +3 or less”, where “below +3” was.

### `src/ui/lessons/count-plays.test.ts` at the table of level 8 > insurance is right from the published count on, whatever the player has

- **Broke:** in `src/counting/count-plays.ts`, took it from +2 on.
- **Saw:** insurance called right at +2, where it should have been wrong.

### `src/ui/lessons/count-plays.test.ts` at the table of level 8 > a hand with an ace that counts as 11, and a pair of 8s, have none of these plays

- **Broke:** in `src/counting/strategy.ts`, turned hard and soft around.
- **Saw:** “stand” on an ace and a 5 at 0, where “hit” was expected.

### `src/ui/lessons/lesson-table.test.ts` a shoe that’s under way > has so many cards in the tray, and they really come to the count that’s said

- **Broke:** in `src/ui/lessons/lesson-table.ts`, forgot that the burned card is in the tray too.
- **Saw:** a 9 as the first card to come, where the 10 was expected.

### `src/ui/lessons/lesson-table.test.ts` a shoe that’s under way > goes on from there: the count, the tray and what’s left all fit each other

- **Broke:** three breaks, one at a time. In `src/ui/lessons/lesson-table.ts`, began counting at 0. Then left the tray empty. Then had the dealer shuffle right away.
- **Saw:** a count of 0, where 4 was expected. Then 1 card in the tray, where 50 were. Then a shuffle that was due.

### `src/ui/lessons/lesson-table.test.ts` a shoe that’s under way > can be one with nothing on the table, for somebody who bets or looks at the tray first

- **Broke:** in `src/ui/lessons/lesson-table.ts`, put the smallest bet down whatever they had bet.
- **Saw:** a bet of $25, where $100 was expected.

### `src/ui/lessons/lesson-table.test.ts` a shoe that’s under way > says so when no cards come to that count

- **Broke:** in `src/ui/lessons/lesson-table.ts`, took whatever came closest.
- **Saw:** no error, where one was expected.

### `src/ui/lessons/lesson-table.test.ts` what somebody can do about a pit boss > takes a chip for the dealer, and nothing else

- **Broke:** in `src/ui/lessons/lesson-table.ts`, gave the chip to the player.
- **Saw:** $2,525, where $2,475 was expected.

### `src/ui/lessons/lesson-table.test.ts` what somebody can do about a pit boss > lets the others play a hand without them, whose cards still count

- **Broke:** in `src/ui/lessons/lesson-table.ts`, bet for somebody who sits out.
- **Saw:** a hand with a bet on it in the player’s seat, where none was expected.

### `src/ui/lessons/lesson-table.test.ts` what somebody can do about a pit boss > empties their chair, and clears away what’s on the table

- **Broke:** in `src/ui/lessons/lesson-table.ts`, left the last hand lying there.
- **Saw:** two cards of the dealer’s still on the table.

### `src/ui/lessons/lesson-table.test.ts` what somebody can do about a pit boss > a hand can be cleared into the tray as soon as it’s over

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson-table.ts`, never cleared one. Then cleared every hand.
- **Saw:** 48 cards in the tray, where 52 were expected. Then 52, where 48 were.

### `src/ui/lessons/lesson.test.ts` judging the decks left > takes whole decks at first, then half decks, and never anything finer

- **Broke:** two breaks, one at a time. In `src/ui/lessons/scripts/the-tray.ts`, asked for half decks at once. Then in `src/progress/count-check.ts`, put quarters on the strip.
- **Saw:** “half” where “whole” was expected. Then steps of 0.25 on the strip, where 0.5 was.

### `src/ui/lessons/lesson.test.ts` judging the decks left > goes by what’s really in the tray, and so does a true count that comes from it

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson.ts`, divided by two decks whatever is in the tray. Then in `src/ui/lessons/scripts/half-decks.ts`, asked halfway between two answers.
- **Saw:** the right answer was called wrong. Then a tray 0.46 of a step away from the nearest mark, where less than 0.25 was expected.

### `src/ui/lessons/lesson.test.ts` judging the decks left > takes only the exact true count from then on, with the tray to divide by

- **Broke:** in `src/ui/lessons/lesson.ts`, let one more through.
- **Saw:** −2 and −1 both taken, where only −2 was expected.

### `src/ui/lessons/lesson.test.ts` judging the decks left > has marks beside the tray only while they’re explained, and never when it’s asked for

- **Broke:** in `src/ui/lessons/scripts/the-tray.ts`, left the marks there for the question.
- **Saw:** marks there in the third step, where none were expected.

### `src/ui/lessons/lesson.test.ts` a hand that goes by the count > has its true count beside it, which stays while the rest of the hand is played

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson.ts`, went on dividing while the rest of the hand was played. Then showed it before the cards were there.
- **Saw:** a true count of 0 after the hand, where −1 was expected. Then one that was there before the cards.

### `src/ui/lessons/lesson.test.ts` a hand that goes by the count > can be insured where that’s right, and then turning it down is wrong

- **Broke:** in `src/ui/lessons/lesson.ts`, took both buttons for a no.
- **Saw:** “wrong” after taking it, where “right” was expected.

### `src/ui/lessons/lesson.test.ts` a hand that goes by the count > is at the count that’s said, in every one of these lessons

- **Broke:** in `src/ui/lessons/scripts/twelve.ts`, had less than a deck left.
- **Saw:** half a deck less than one, where one deck was expected.

### `src/ui/lessons/lesson.test.ts` the pit boss in a lesson > looks up at a bet that’s eight times the last one, as he would at the table

- **Broke:** in `src/ui/lessons/lesson.ts`, compared the bet with itself.
- **Saw:** he stayed elsewhere, where he should have glanced over.

### `src/ui/lessons/lesson.test.ts` the pit boss in a lesson > has each of the four levers pulled once, and every one gets him off the phone

- **Broke:** three breaks, one at a time. In `src/ui/lessons/lesson.ts`, let any lever be pulled. Then had him stay on the phone after a hand sat out. Then in `src/ui/lessons/scripts/gus.ts`, taught the tip twice.
- **Saw:** the step was over after the wrong lever. Then he was still on the phone after the hand sat out. Then a list with two tips and no drink.

### `src/ui/lessons/lesson.test.ts` the pit boss in a lesson > does with each of them what it does at the table

- **Broke:** three breaks, one at a time. In `src/ui/lessons/lesson.ts`, let the tip cost nothing. Then had the stranger say nothing. Then left the player in the chair.
- **Saw:** a tip that cost nothing, where $25 was expected. Then no stranger. Then $2,500 in front of an empty chair.

### `src/ui/lessons/lesson.test.ts` the pit boss in a lesson > is at the level’s own table, where nobody is in a lesson without him

- **Broke:** in `src/ui/lessons/scripts/gus.ts`, had Gus in Lorraine’s room.
- **Saw:** a motel room, where none was expected.

### `src/ui/levels/parts.test.ts` the lessons about the pit boss are only there while he is, and nothing moves without them

- **Broke:** two breaks, one at a time. In `src/ui/levels/parts.ts`, put the first of them before the tray. Then listed them for somebody who has switched him off.
- **Saw:** his lesson right after the scene, where the tray was expected. Then both of his lessons in a list that should have had none.

### `src/ui/levels/playthrough.test.ts` the table of a level > keeps to the first hands of help, 12 at this level, even if some of them don’t count any more

- **Broke:** in `src/progress/levels.ts`, had help for half of the level again.
- **Saw:** the help was still there by itself after 12 hands.

### `src/ui/levels/reno.test.ts` Lorraine teaches in Reno, in her room or at the table, and Earl only what he promised

- **Broke:** in `src/ui/lessons/scripts/insurance-now.ts`, had Lorraine keep Earl’s promise.
- **Saw:** “lorraine”, where “earl” was expected.

### `src/ui/levels/reno.test.ts` what comes before level 7 > is why she’s still there, the tray, half decks, and what to do about Gus

- **Broke:** in `src/ui/levels/parts.ts`, left the scene out.
- **Saw:** a list without the scene.

### `src/ui/levels/reno.test.ts` what comes before level 7 > takes up that she said one week, and gives a reason in her own words that isn’t a reply

- **Broke:** in `src/story/scenes/one-week.ts`, left out why she stays.
- **Saw:** her lines without the one about staying where she can see the player.

### `src/ui/levels/reno.test.ts` what comes before level 8 > is the truce, what Earl has to take back, and the other four plays

- **Broke:** in `src/ui/levels/parts.ts`, left out Earl’s lesson.
- **Saw:** a list without his lesson.

### `src/ui/levels/reno.test.ts` what comes before level 8 > is a truce in which each of them still says that it was the other one

- **Broke:** in `src/story/scenes/the-truce.ts`, had her doubt it.
- **Saw:** the scene without “I still say it was you. You still say it was me.”

### `src/ui/levels/reno.test.ts` what comes before level 8 > has Earl say that “never take it” has changed, as he promised at level 1

- **Broke:** in `src/ui/lessons/scripts/insurance-now.ts`, had him say nothing of his promise.
- **Saw:** “The true count’s plus 3.”, where his promise was expected first.

### `src/ui/levels/reno.test.ts` the second ejection > comes for everybody who passes level 8, with the pit boss switched off too, and for nobody else

- **Broke:** in `src/ui/levels/parts.ts`, showed it only to somebody who was being watched.
- **Saw:** no scene for somebody who had switched him off.

### `src/ui/levels/reno.test.ts` the second ejection > never says how the night went, or that a bet gave the player away

- **Broke:** in `src/story/scenes/shown-out.ts`, had Gus speak of the bets.
- **Saw:** the word “bets” in the scene.

### `src/ui/levels/reno.test.ts` the second ejection > is one that Lorraine could have walked away from, and didn’t

- **Broke:** in `src/story/scenes/shown-out.ts`, left out the moment when she decides.
- **Saw:** no “She puts it down.”

### `src/ui/levels/reno.test.ts` the second ejection > sends them somewhere else for the weeks that the page after it pays for

- **Broke:** in `src/ui/levels/words.ts`, had them play on in Reno for weeks.
- **Saw:** “Weeks of play”, where “Up at the lake” was expected.

### `src/ui/levels/reno.test.ts` Earl in Reno > is never in the same picture as the player’s table there, once Gus has begun to ask

- **Broke:** in `src/story/scenes/shown-out.ts`, had Earl at the casino that night.
- **Saw:** a line of Earl’s in the casino, where none was expected.

### `src/ui/levels/reno.test.ts` the finished story > goes on to the end of Reno, and waits there

- **Broke:** in `src/progress/levels.ts`, went on into Las Vegas.
- **Saw:** level 9, where 8 was expected.

### `src/ui/levels/skills.test.ts` nobody is kept at level 7 or 8 for long, whoever they are

- **Broke:** two breaks, one at a time. In `src/progress/report-card.ts`, waited for a skill though the level was failed already. Then in `src/ui/levels/playthrough.ts`, left a question that’s missing to chance.
- **Saw:** 459 hands, where less than 80 was expected. Then 122 for somebody who gets everything right, where less than 50 was. When level 8 began to ask more often, this test didn’t notice the second one any more, and got three other games.

### `src/ui/levels/words.test.ts` before a level > it says everything that’s new at a level, so that nobody finds out from a wrong answer

- **Broke:** three breaks, one at a time. In `src/ui/levels/words.ts`, said nothing about half decks. Then told somebody who has switched him off about leaving a shoe. Then said that nobody tells them what to bet, on a try where that help is back.
- **Saw:** the line about half decks was missing. Then there was one about leaving a shoe, for somebody who can’t. Then one that said nobody tells them what to bet.

### `src/ui/levels/words.test.ts` before a level > the nearest whole deck really is fine at level 7, and the nearest half is what it takes at 8

- **Broke:** in `src/progress/levels.ts`, judged level 8 as loosely as level 7.
- **Saw:** one deck was called right at level 8 with a deck and a half left.

### `src/ui/levels/skills.test.ts` a level asks more often only for what hasn’t come up, and not once it has

- **Broke:** in `src/ui/levels/playthrough.ts`, took every skill of the level for missing all along. Somebody else had found that no test noticed this.
- **Saw:** 121 questions about the decks left in six tries at level 7, where less than 95 was expected.

### `src/ui/levels/skills.test.ts` one wrong count doesn’t cost anybody level 8, and two do

- **Broke:** two breaks, one at a time, in `src/progress/levels.ts`. Asked as seldom as before, after one hand in four and at least 10 times. Then passed level 8 with 90% of the counts.
- **Saw:** all twelve tries with one wrong count failed on the counts, where a pass was expected. Then all twelve with two wrong ones passed.

### `e2e/levels-7-8.spec.ts` a game that waited after level 6 goes on through levels 7 and 8, and then there’s only Las Vegas

- **Broke:** two breaks, one at a time. In `src/progress/levels.ts`, had the story stop after level 7. Then in `src/ui/levels/parts.ts`, left the second ejection out.
- **Saw:** the page didn’t go on to level 8. Then there was no “Good morning, Sam.” after it. Three times in three in each of the four windows, as for all of the browser tests here.

### `e2e/levels-7-8.spec.ts` with the pit boss switched off, level 7 has no word about him, and they’re still thrown out after level 8

- **Broke:** two breaks, one at a time. In `src/ui/levels/LevelsPage.tsx`, gave everybody the lessons about him. Then in `src/ui/levels/BeforeLevel.tsx`, told everybody what leaving a shoe costs.
- **Saw:** a lesson about him, where the page before level 7 was expected. Then “leave during a shoe” on that page.

### `e2e/levels-7-8.spec.ts` each of the four ways out does in the lesson what it does at the table, and looks the same there

- **Broke:** two breaks, one at a time. In `src/ui/lessons/lesson.ts`, left the player in the chair. Then in `src/ui/lessons/TeachingTable.tsx`, let every lever be pressed at any time.
- **Saw:** the cards of the last hand were still there after walking away. Then a lever that could be pressed before anybody asked for it.

### `e2e/levels-7-8.spec.ts` the pile in the tray is as high as its cards, and the marks beside it say how many decks that is

- **Broke:** two breaks, one at a time. In `src/table/tray.ts`, drew every pile a third too high. Then in `src/ui/lessons/TeachingTable.tsx`, put the marks where the decks left would be.
- **Saw:** a pile 11 dots high on a phone, where 8 were expected. Then marks at 2 and 1 half decks, where 1 and 2 were.

### `e2e/levels-7-8.spec.ts` the number of the level lies on nothing, in a window of any shape

- **Broke:** two breaks, one at a time, in `src/ui/game/Pit.css`. Put it where it was before, by the shorter side of the window. Then let it stay on a phone, where there’s no room for it. The first was a real mistake, which somebody had seen on a tablet.
- **Saw:** “Walk away” and “Sit out” under it at 1024 by 768. Then it was 74 dots wide on a phone, where 1 was expected.

### `e2e/levels-7-8.spec.ts` Lorraine’s table is her own: no kitchen matches, no oilcloth and no felt

- **Broke:** two breaks, one at a time. In `src/table/table-look.ts`, taught at Earl’s oilcloth. Then taught on felt.
- **Saw:** the red and brown of Earl’s oilcloth on her table. Then the green of a casino’s felt.

### `e2e/release.spec.ts` whatever the release with all of Reno left in a browser opens on this page too, with the best time and a dealer at one speed

- **Broke:** two breaks, one at a time. In `src/progress/settings.ts`, took “One speed” for something it doesn’t know. Then in `src/progress/best-time.ts`, looked for the best time in another place.
- **Saw:** “Speeds up” was picked, where “One speed” was expected. Then “Against the clock” on the title, where “Your best: 1.4 s” was.

### `e2e/sound.spec.ts` nothing about the pit boss can be heard, and the next table brings its sound along

- **Broke:** in `src/ui/table-sounds.ts`, had a tip sound like a chip again.
- **Saw:** a chip was heard, where nothing was expected.
