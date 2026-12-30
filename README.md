# The Long Count

A browser game that teaches you to count cards at blackjack, wrapped in a noir story.

It's 1964. A retired dealer with a grudge teaches you to count at his kitchen table in Hot Springs, Arkansas. From there it's Reno, then Las Vegas, and the casino owner who wronged him. Every level takes away some of your help, until you're counting four decks at full speed on your own.

![An early mockup of the table, on a phone and on a desktop](docs/design/table-mockup.png)

*An early mockup. The real thing is further along: [play what's there so far](https://jjwinskill.github.io/the-long-count/).*

## Status

**Building is under way.** Two things can be played in the [test version](https://jjwinskill.github.io/the-long-count/): the first act, five levels in Hot Springs with their lessons and scenes, and Free Play, where you pick the table yourself. The levels after Hot Springs are there too, still without their lessons and scenes. The [implementation plan](docs/plan.md) has a status table that's updated as each piece is done.

## What it will do

- **Teach the real thing.** Basic strategy, the Hi-Lo count, betting with the count, the true count, and the plays that change with it.
- **Take away the training wheels.** You start with everything shown and finish with nothing.
- **Show you where you slipped.** Get the count wrong and the cards replay one at a time.
- **Let you just play.** Free Play is open from the start, with one to six decks and any rules you like, and it tells you what 6 to 5 costs.

## How it's being built

Claude builds it from a written plan. One session acts as orchestrator: it starts a session for each step, checks the result against a list, merges it and moves on. Everything it works from is here:

- [Game design](docs/game-design.md): what's being built
- [Decisions](docs/decisions.md): what was decided, round by round
- [Implementation plan](docs/plan.md): 19 sessions, each with a checklist
- [Orchestrator guide](docs/orchestrator.md): how the sessions are run
- [Counting math](docs/research/counting-math.md) and [1960s history](docs/research/1960s-setting.md): the research behind it

**About the tests:** each feature is built, tested, then broken on purpose. A test that has never caught a break doesn't count, and [the build enforces that](docs/adr/0003-a-test-counts-only-after-it-has-failed.md).

**To run it yourself:** the setup steps and commands are in [Development](docs/development.md).

## Worth knowing

There's no real money in this game. Counting cards gives a small edge over a very long run, and even perfect players lose often. If gambling is causing you trouble in the United States, call 1-800-MY-RESET, the [National Problem Gambling Helpline](https://www.ncpgambling.org/news/1-800-my-reset-announcement/).

## License

[MIT](LICENSE). The two typefaces keep their own open license, and are credited in [font-credits.md](docs/font-credits.md). The recordings in `public/sounds/` keep theirs too, and are credited in [audio-credits.md](docs/audio-credits.md).
