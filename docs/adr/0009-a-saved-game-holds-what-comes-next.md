# A saved game holds what comes next

A player can close the page at any moment, on purpose or not, and nothing may be won or lost by it: no bet undone, no count check skipped, no pit boss who forgets. So the whole game is one plain object, saved after every change, and that object already settles everything that's still to come.

- **Chance is fixed when a game begins.** It gets one seed. Every table takes its shoes, its count checks and its chatter from that seed and the number of tables so far, and the save says how many numbers have been used. Opening the page again carries on in the same place, so there's nothing to roll again.
- **A move and its result are one change.** The table plays on to the next decision at once ([ADR (architecture decision record) 0005](0005-the-table-is-plain-data-and-events-are-optional.md)), and it's saved before the first card moves. Nothing is saved halfway, when the report card has a bet that the table hasn't dealt yet.
- **What's been seen is saved too.** It's kept as the table was when everything had last been shown, all that has happened since, and how much of that has landed. The rest is shown when the player comes back.
- **A game belongs to the tab that opened it last.** Each save names its tab, and a tab looks at that name before it writes. Otherwise a lost bet could be undone in a second tab.
- **A sum over the text catches damage.** Checking every field instead would need a rule for each one, and would still miss a wrong amount.

## Considered options

- **Save only between hands**: much less to keep, but closing the page would take back any hand that's going badly.
- **Save the random source itself**: the same result, but its insides would become part of every save for good.
- **Lock the game with the browser's own locks**: cleaner than names, but the other tab could then never take the game over from one that's been forgotten.
- **Check every field on loading**: friendlier to somebody who edits their save, which nobody needs.

## Consequences

- A curious player can read the coming cards in the browser's storage. They could only ever cheat themselves.
- Anything new that a sitting remembers has to be in `SavedSitting`. `saved.test.ts` closes the page after every single change and compares, so it finds what's missing.
- When the shape of what's saved changes, the version goes up by one, with an upgrade in `src/progress/save.ts` and a real save of the new version beside the old ones.
- What the saved numbers mean has to stay the same as well. Another way to turn the seed into shoes would change the cards in the middle of somebody's game.
