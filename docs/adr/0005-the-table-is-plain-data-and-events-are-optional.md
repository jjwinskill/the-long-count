# The table is plain data, and its events are optional

A game in progress is one plain object, and one function, `act`, changes it in place. Nothing else is remembered anywhere, so a game is saved by writing that object out as text, and the same shoe and actions always give the same game. Everything that happens is added as an event to a list the caller hands in, and that's all the drawing, counting and replays get. Without a list the events are never made, so the simulator plays the very same rules without paying for them.

The engine never pauses halfway through an action. It plays on until somebody has to choose, or until it needs a shuffled shoe, and it asks for both in the same way. So running out of cards in the middle of a round isn't a special case, and chance still enters only through the shoe ([ADR (architecture decision record) 0001](0001-headless-engine-with-a-supplied-shoe.md)).

## Considered options

- **A new copy of the table for every action**: safer to hold on to, but slower, and nobody needs old copies. `look` makes one when a screen wants it.
- **Events as the only record, with the table worked out from them**: one source of truth, but the simulator would have to make every event.
- **A listener called for each event as it happens**: the first version did this. An error in a listener left the table stuck in the middle of a round for good.
- **A shoe that reshuffles itself when it runs out**: simpler for callers, but it puts chance inside the engine, or repeats an order that a sharp player could know.

## Consequences

- The table object holds the face-down card and the shoe, because a saved game needs them. Screens must use `look`, which leaves both out.
- Everything up to the next choice happens at once, so a screen has to play the events back at its own pace.
- A saved table is enough to play on, but it doesn't know what the players have already seen. Save the count, or the events since the last `shuffled`, along with it.
