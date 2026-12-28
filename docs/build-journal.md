# Build journal

What happened in each session, newest last. The orchestrator writes it. Current state is the status table in [plan.md](plan.md).

## Session 1: project skeleton and test proof

Merged 2026-12-27, first try. [Pull request 1](https://github.com/jjwinskill/the-long-count/pull/1).

- **There now:** a page with the game's name, live at [the test version](https://jjwinskill.github.io/the-long-count/). Every pull request is checked in about half a minute, and every merge updates the live page.
- **Checked by the orchestrator:** all three commands twice in a clean copy, with the same results. Five breaks repeated, including a test that checks nothing, which the proof named. The live page opened in both window sizes.
- **Worth knowing:** the tool that makes the breaks gave credit to empty tests when shared setup crashed. The session caught that and fixed it, in [ADR (architecture decision record) 0004](adr/0004-a-crash-is-not-a-catch.md).

## Session 2: blackjack engine

Merged 2026-12-27, after one round of fixes. [Pull request 3](https://github.com/jjwinskill/the-long-count/pull/3).

- **There now:** the game can deal, play and pay a correct round for one to five players under each town's rules. Nothing on the page has changed yet.
- **Checked by the orchestrator:** every command, with the same results as the session's and the pipeline's. An independent referee agreed with the engine over about 150,000 rounds, and the house's edge over 450 million hands is within about one margin of error of the published figures.
- **Sent back once:** a test about split hands couldn't tell two of the hands apart, refused doubles in Reno were never really tried, and lint let the clock and a renamed `Math` into the core. Each was fixed, then broken on purpose and caught.
- **Worth knowing:** the engine plays about 1.4 million hands a second on one core. Proving all of it takes 2.5 minutes here and 8 to 11 on GitHub.
