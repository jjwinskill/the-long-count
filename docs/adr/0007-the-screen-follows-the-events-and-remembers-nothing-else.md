# The screen follows the events and remembers nothing else

The table is always ahead of the screen, because it plays on until somebody has to choose. So the screen keeps its own small record of what has been shown, updated one event at a time, and never looks at the table while things are moving. Every event turns one still scene into the next, and each frame is worked out from those two scenes and how far along the event is. Nothing else is remembered between frames, so an event can be sped up, slowed down, skipped or drawn in a window that has just changed size, and it always ends in exactly the right place.

All of that is plain functions without a browser: where things go, what's shown, what's between two scenes, and when each event starts and lands. So tests can try a thousand mixes of hands, or play a long game and compare the screen with the table after every action. PixiJS only gets a list of things to draw.

## Considered options

- **Let each card animate itself**, starting when its event comes and running until it's done. That's how most games do it, but skipping or changing speed then has to find and correct everything that's still moving.
- **Draw from `look(table)`**, and compare it with the last one to see what changed. It shows the end of the round before the first card has landed, and it can't tell in which order things happened.
- **Ordinary page elements instead of PixiJS**: simpler to test, but sixty frames a second with shadows on every card is much harder on a phone.

## Consequences

- One event moves at a time. Two cards are never in the air together, which is also how a dealer deals.
- The count, sounds and anything else that has to match the screen listen to the same playback, for "it starts" and "it's shown".
- Every new event needs a place in `shown.ts`, a length in `pace.ts` and, if it moves something new, a line in `between.ts`.
