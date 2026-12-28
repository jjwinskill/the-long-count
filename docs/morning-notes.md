# Morning notes

For the owner, 2026-12-28. The orchestrator writes this. Current state is the status table in [plan.md](plan.md).

**Finished:** sessions 1 to 3 of 19. The game can deal, play and pay blackjack correctly, and it knows the right count, bet and play at every moment and grades yours.

**To play:** nothing yet. [The test version](https://jjwinskill.github.io/the-long-count/) still shows only the name. The first table you can see is session 5.

**Being built now:** sessions 4 (the simulator) and 5 (the table), at the same time.

**Waiting on you:** probably a message once those finish. While you're connected through Remote Control, the app only starts a session in answer to a message from you. "Carry on with the build." is enough.

**Decided without you**, all in [decisions-log.md](decisions-log.md) for a veto:

- When the discard tray could fairly be read two ways, both answers are right. "Fairly" means within an eighth of a deck of halfway.
- Your pass marks stay, but levels 6 to 9 will ask for something on top. Otherwise a player who never raises the bet could pass by luck.
- The true count is asked for only when dividing changes the answer. In Reno, a player who never divides would otherwise be right about 97% of the time.
