# Everything beside the table is made from what has landed

The game teaches counting, so nothing on the page may give away a card the player hasn't seen: no aid, total, button, reason or spoken word. The table is always ahead of the screen ([ADR (architecture decision record) 0007](0007-the-screen-follows-the-events-and-remembers-nothing-else.md)), so asking the table is only safe when the screen has caught up. `Sitting` therefore keeps its own copy of what has landed, updated one shown event at a time, and makes one plain object from it, the `View`. The buttons, aids, count checks and words for screen readers get that and nothing else. While cards are moving, the `View` says only that there's nothing to do yet.

That also makes the promise testable. Two shoes that are the same up to some card have to give the same `View` until that card lands, whatever comes after it. The test tries hundreds of them, at every pace, and it covers anything that's added to the `View` later.

## Considered options

- **Let each part of the page read the table when it needs to**: less code, but every part then has to know when that's safe, and one mistake gives a card away.
- **Read what's on the screen from the drawing**: it's already there, but it changes when a card starts to move, not when it lands.
- **Check for leaks by looking**: nobody notices a button that goes gray half a second too early.

## Consequences

- Something new beside the table goes into the `View` first.
- The picture itself isn't covered by this. `between.test.ts` checks that no total and no card value is drawn before its card has landed.
- A saved game needs `Sitting`'s copies too, because the table alone doesn't know what the player has seen.
