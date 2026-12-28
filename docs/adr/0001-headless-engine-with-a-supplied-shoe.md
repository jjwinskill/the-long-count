# The blackjack engine knows nothing about screens or chance

The rules engine is plain TypeScript with no browser code. It takes actions, emits events, and is handed its shoe instead of shuffling one itself. Real play hands it a shuffled shoe, tests hand it a stacked one, and the simulator hands it millions from a fixed seed. Randomness therefore enters in exactly one place, so a test can only fail because something broke, and the simulator that sets the game's numbers runs the same rules the player does.

## Considered options

- **Rules inside the table's drawing code**: quicker to start, but every rule test would need a browser and a lucky deal.
- **An engine that shuffles for itself, with a seed**: repeatable, but a test for "split aces against a 6" means hunting for a seed that deals it.
