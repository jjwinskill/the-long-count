# Every fair answer is right

Some questions at the table have more than one good answer. The published charts differ a little between one, two and four decks, and nobody can read a discard tray to the card. So a grade doesn't compare an answer with the game's own. It works out every answer that a well-taught player could fairly give, and accepts any of them. The game's own answer comes along as `best`, for advice and for the report card.

Only two things can make a second answer fair:

- **Another published chart:** the one for exactly this number of decks and this dealer, beside the one the game teaches. It's looked up for the table being played, so a play that's right at one deck is still wrong at four. The same goes for the numbers of the count-based plays. With one deck four of them are different enough to matter, and with two decks one is, where the dealer stands on soft 17. In between both answers are right.
- **Another reading of the tray:** the next half deck, when the real amount is nearly halfway between two. Whatever follows from that reading is right too, for true counts, bets, insurance and plays alike.

## Considered options

- **One right answer, everywhere**: simplest, but it marks players wrong for knowing the better chart, or for reading 1¼ decks as 1.
- **A list of exceptions beside the chart**: easy to read, but it has to repeat the rules it depends on. One slip and a wrong play is accepted at the wrong table.
- **Accept anything that costs less than some small amount**: the most exact, but it needs the cost of every play at every count, and nobody could explain a grade.

## Consequences

- A screen that says "right" or "wrong" has to be ready for two right answers. Every grade lists them.
- The charts for one and two decks are in the code only as their differences from the taught chart, so correcting that chart corrects them all. The tests check each one against its own full published copy.
- How close to halfway is "nearly" is our judgment: an eighth of a deck. It's one number, in `src/counting/true-count.ts`.
