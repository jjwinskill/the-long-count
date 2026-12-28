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

### `src/ui/game/sitting.test.ts` an aid > on request is there from the moment it is asked for until the next move, and is noted once

- **Broke:** in `src/ui/game/sitting.ts`, didn't put aids away after a move.
- **Saw:** card values, both counts and the advice were all still there.

### `src/ui/game/sitting.test.ts` an aid > can be switched at the table, each on its own

- **Broke:** in `src/ui/game/sitting.ts`, ignored the change.
- **Saw:** no running count, where −1 was expected.

### `src/ui/game/sitting.test.ts` an aid > says what to bet by the bet table

- **Broke:** in `src/ui/game/sitting.ts`, advised by a count of 0.
- **Saw:** $25, where $100 was expected.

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

### `src/ui/game/sitting.test.ts` at the slowest pace every card is said by itself, while the table waits for the next tap

- **Broke:** in `src/ui/game/sitting.ts`, said nothing while the table waits.
- **Saw:** nothing at all, where "Bet: $25." and then "You: 10." were expected.

### `src/ui/game/sitting.test.ts` how a hand came out is said at every pace, before anything else comes

- **Broke:** in `src/ui/game/sitting.ts`, kept the result for later. A reviewer found that at the slowest pace nobody ever heard it.
- **Saw:** "You win $25, 19 against 17. Place your bet." in one go, where two were expected.

### `src/ui/game/sitting.test.ts` the other players > sit beside the player first, bet, and play the chart

- **Broke:** in `src/ui/game/sitting.ts`, filled the seats from the right.
- **Saw:** someone in the first seat, where the second was expected.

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

- **Broke:** in `src/ui/game/wording.ts`, left it out.
- **Saw:** "It’s +3, and you said +7." and nothing more.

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

- **Broke:** in `src/ui/game/playing.ts`, took any number of other players.
- **Saw:** 9 of them, where 4 was expected.

### `src/ui/game/playing.test.ts` a level in the address brings that level’s checks, and what it judges by

- **Broke:** in `src/ui/game/playing.ts`, brought the count-based plays in at level 6.
- **Saw:** "count-based plays", where "chart" was expected.

### `src/ui/game/playing.test.ts` the first shoe can be chosen, after the card that is burned, and the same seed deals the same

- **Broke:** in `src/ui/game/playing.ts`, stacked every shoe and not only the first.
- **Saw:** the chosen cards again after the shuffle.

## Playing in a browser

Five times faster than for a player, except where a test moves the clock itself.

### `e2e/play.spec.ts` a whole shoe can be played with only the controls of this window

- **Broke:** three breaks, one at a time. In `src/ui/game/Game.tsx`, ignored the letters for plays. In `src/ui/game/controls.tsx`, had "Same bet" deal instead of bet. In `src/ui/game/Game.css`, left out the ring around the plays.
- **Saw:** on desktop, the first hand never ended. On the phone, there was no second bet to deal. On desktop, "no outline" where "shown" was expected. The other window passed each time.

### `e2e/play.spec.ts` buttons are big enough for a thumb, and stay off the cards

- **Broke:** two breaks, one at a time. In `src/ui/game/Spot.tsx`, made every group of buttons a tenth wider than its place. Then in `src/ui/game/Game.css` and `src/table/layout.ts`, let buttons be lower, and gave the aids and the settings less room.
- **Saw:** failed in both windows: "Add $500 to your bet. before a bet, at 844 by 390 is over the table". Then "Card values… at 667 by 375 is 49.65625 by 37".

### `e2e/play.spec.ts` a count check hides every aid, starts at 0, and stays off the discard tray

- **Broke:** two breaks, one at a time. In `src/ui/game/CountCheck.tsx`, started at 1. Then in `src/ui/game/Game.tsx`, kept the running count on the screen.
- **Saw:** failed in both windows: 1, where 0 was expected. Then one aid, where none was expected.

### `e2e/play.spec.ts` a card is counted when it lands, and not while it is in the air

- **Broke:** in `src/ui/game/sitting.ts`, counted cards as they leave the shoe.
- **Saw:** failed in both windows: +1, where 0 was expected.

### `e2e/play.spec.ts` each aid can be always on, on request or gone, on its own

- **Broke:** in `src/ui/game/controls.tsx`, showed a button for an aid that's gone.
- **Saw:** failed in both windows: four aids on the screen, where none was expected.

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

### `e2e/play.spec.ts` an answer can be flicked or typed, and typing nonsense is not an answer

- **Broke:** three breaks, one at a time. In `src/ui/game/NumberStrip.tsx`, ignored that the strip had moved. Then in `src/ui/game/CountCheck.tsx`, took nonsense for a 0, and took Enter for an answer before anything had been typed. That last one is how it was at first, and a reviewer noticed it.
- **Saw:** on the phone, the answer was still 0 after the strip had moved. On desktop, no word about it both times, because the check was over.

### `e2e/play.spec.ts` decks left are answered in half decks, with the tray in sight

- **Broke:** in `src/progress/count-check.ts`, gave decks steps of one.
- **Saw:** there was no ½ to tap on the phone, and 1.5 wasn't taken for an answer on desktop.

### `e2e/play.spec.ts` everything is read out once, and only after it can be seen

- **Broke:** in `src/ui/Table.tsx`, had the list of what's on the table read out as well.
- **Saw:** failed in both windows: `aria-live` was there, where it shouldn't be.

### `e2e/play.spec.ts` a player who has lost everything can take more chips and play on

- **Broke:** in `src/ui/game/controls.tsx`, had the button do nothing.
- **Saw:** failed in both windows: "Cash $0", where "Cash $25" was expected.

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

- **Broke:** in `tools/simulator/player.ts`, had a player who never divides judge in whole decks.
- **Saw:** 2, 1, 1 and 1 deck for that player, where 2, 1½, 1 and ½ were expected.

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

- **Broke:** six breaks, one at a time. In `docs/game-design.md`, raised level 8's minimum cash to $12,000. In `src/progress/count-check.ts`, asked for the count after one hand in 4 at level 6 instead of 3. Then in `tools/simulator/levels.ts`, took one player away from level 7, passed level 9 at 90% of counts, started the last night with $700,000, and took one player away from it.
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
