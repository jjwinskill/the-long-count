# The Long Count

A browser game that teaches you to count cards at blackjack, wrapped in a noir story.

It's 1964. A retired dealer with a grudge teaches you to count at his kitchen table in Hot Springs, Arkansas. From there it's Reno, then Las Vegas, and the casino owner who wronged him. Every level takes away some of your help, until you're counting four decks at full speed on your own.

**[Play it](https://jjwinskill.github.io/the-long-count/)**, on a phone held sideways or at a desktop. It's free, there's nothing to install and nobody to sign up with, and it saves your game in your own browser.

![The title: an old dealer and a woman with a hand of cards under one lamp](docs/pictures/title.jpg)

| | |
|---|---|
| ![A lesson at a kitchen table: a 2 through 6 is plus 1](docs/pictures/lesson.jpg) | ![A table on a phone, with what every card counts written on it](docs/pictures/table.jpg) |
| **Lessons at Earl's kitchen table,** played for matchsticks. Each has one idea, and hands you a hand within seconds | **A table on a phone,** with all the help there is. Every level takes some of it away |

![A full table on a desktop, with the pit boss taking notes](docs/pictures/pit-boss.jpg)

*Las Vegas in Free Play, at a desktop. Mr. Pruitt has begun to write things down.*

## What's there

**Hot Springs, the first night in Reno and Free Play are finished.** That's six levels with their lessons and scenes, from which cards to hit to what a count is worth when there's more than one deck. After that it says what's next. Your game waits there, and carries on once the rest of Reno is built. The [implementation plan](docs/plan.md) has a table of what's done.

- **It teaches the real thing.** Basic strategy, the Hi-Lo count, the true count, and betting with them. The plays that change with the count come later in Reno.
- **It takes away the training wheels.** You start with everything shown, and lose a little of it at every level.
- **It shows you where you slipped.** Get the count wrong, and the cards come again one at a time.
- **It lets you just play.** Free Play is open from the start, with one to six decks and any rules you like, and it tells you what 6 to 5 costs.

## How it's being built

Claude builds it from a written plan. One session acts as orchestrator: it starts a session for each step, checks the result against a list, merges it and moves on. Everything it works from is here:

- [Game design](docs/game-design.md): what's being built
- [Decisions](docs/decisions.md): what was decided, round by round
- [Implementation plan](docs/plan.md): 20 sessions, each with a checklist
- [Orchestrator guide](docs/orchestrator.md): how the sessions are run
- [Counting math](docs/research/counting-math.md) and [1960s history](docs/research/1960s-setting.md): the research behind it

**About the tests:** each feature is built, tested, then broken on purpose. A test that has never caught a break doesn't count, and [the build enforces that](docs/adr/0003-a-test-counts-only-after-it-has-failed.md).

**To run it yourself:** the setup steps and commands are in [Development](docs/development.md).

## Worth knowing

There's no real money in this game. Counting cards gives a small edge over a very long run, and even perfect players lose often: after 100 hands, almost half of them are behind. If gambling is causing you trouble in the United States, call or text 1-800-MY-RESET, the [National Problem Gambling Helpline](https://www.ncpgambling.org/help-treatment/). Anywhere else, [Gambling Therapy](https://www.gamblingtherapy.org/) has free advice online. [Where that's from](docs/research/gambling-help.md).

## License

[MIT](LICENSE). The two typefaces keep their own open license, and are credited in [font-credits.md](docs/font-credits.md). The recordings in `public/sounds/` keep theirs too, and are credited in [audio-credits.md](docs/audio-credits.md). The licenses of the libraries go out with the game, in `licenses.md`.
