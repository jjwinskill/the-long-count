# Settings belong to the player, and choices to a table

A player who switches something off at one table expects it to be off at the next one. So what's about the person is kept once, for the whole game and apart from every saved game: the sound, reduce motion, whether a pit boss watches, whether Virgil talks, and how fast the dealer goes in Free Play. Every table and every page goes by that one place, in every tab, and a change takes effect at once. What's about a table, such as its decks, its rules and its help, belongs to that table, and in the Story to the level.

**The dealing speed of the Story can't be picked.** It begins with the level's own, because full speed is what level 9 is about. A slower dealer would make a passed level mean less, and the report card couldn't say by how much. Since decision 70, right counts make it faster. How fast it has become belongs to the try and is part of the saved game. Whether it may speed up at all is about the person, so that's a setting. It only ever leads back to the level's own speed, and never below it.

Keeping the settings apart is also what lets Free Play promise that it never changes the Story. Somebody who switches the pit boss off there changes a setting, and not a letter of the saved game.

## Considered options

- **Settings in each saved game**, as the pit boss was at first: then Free Play and the Story each have their own, and starting over brings back what somebody had switched off.
- **Free Play's speed for the Story too:** simplest to explain, but level 3 would be dealt at casino speed to whoever likes it that way in Free Play, and level 9 at a tap for each card.
- **A slower Story that says so on the report card:** fairest to somebody who can't follow. It needs a new field in the saved game and an answer to what level 9 is worth then. Worth coming back to if anybody asks.

## Consequences

- A new setting goes into `src/progress/settings.ts` and `PlayerSettings.tsx`, and is then in every place where settings can be opened.
- Only what the player has set is kept, so a setting that nobody has touched can still get another usual value.
- A saved game from before this has its own word on the pit boss. It's looked at once: whoever had switched them off finds them off. After that it's never read or written again.
- Changing a setting never saves a game of the Story, even with its table open in another tab.
