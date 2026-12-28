# Build journal

What happened in each session, newest last. The orchestrator writes it. Current state is the status table in [plan.md](plan.md).

## Session 1: project skeleton and test proof

Merged 2026-12-27, first try. [Pull request 1](https://github.com/jjwinskill/the-long-count/pull/1).

- **There now:** a page with the game's name, live at [the test version](https://jjwinskill.github.io/the-long-count/). Every pull request is checked in about half a minute, and every merge updates the live page.
- **Checked by the orchestrator:** all three commands twice in a clean copy, with the same results. Five breaks repeated, including a test that checks nothing, which the proof named. The live page opened in both window sizes.
- **Worth knowing:** the tool that makes the breaks gave credit to empty tests when shared setup crashed. The session caught that and fixed it, in [ADR (architecture decision record) 0004](adr/0004-a-crash-is-not-a-catch.md).
