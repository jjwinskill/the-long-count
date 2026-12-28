# The Long Count

A browser game that teaches card counting at blackjack through a noir story set in the 1960s.

## Which file answers what

| Question | File |
|---|---|
| What are we building? | `docs/game-design.md` |
| What did the owner decide? | `docs/decisions.md` (wins over every other file) |
| What's next, and what counts as done? | `docs/plan.md` |
| How does the overnight build run? | `docs/orchestrator.md` |
| How do I set up, run checks and add code or tests? | `docs/development.md` |
| Which word do we use? | `GLOSSARY.md` |
| Why is it built this way? | `docs/adr/` |
| Is this number or fact right? | `docs/research/` |

## Rules

- **Build, test, break.** For each feature: build it, write its tests, then break it on purpose and confirm they catch it. A test that has never failed doesn't count (`docs/adr/0003`).
- **Chance enters in one place.** The engine is handed its shoe. Tests use mocks or a stacked shoe, or a fixed seed when the test is about chance.
- **The owner doesn't read the code.** Explain work in plain English, by what a player would notice.
- **Two layouts.** Phone held sideways comes first, and desktop gets controls of its own. Look at both before calling anything visible done.
- **Teach only what's sourced.** Every number or claim in a lesson traces to `docs/research/`.
- **Undecided?** Choose, log it in `docs/decisions-log.md`, and carry on. Stop only for the stop rules in `docs/orchestrator.md`.
- **This repository is public.** No personal details, private paths or secrets.
