# Morning notes

For the owner, 2026-12-28. The orchestrator writes this. Current state is the status table in [plan.md](plan.md).

**Finished:** sessions 1 to 3 of 19. The game can deal, play and pay blackjack correctly, and it knows the right count, bet and play at every moment and grades yours.

**To play:** nothing yet. [The test version](https://jjwinskill.github.io/the-long-count/) still shows only the name. The first table you can see is session 5.

**Waiting on you:** a message saying "Carry on with the build." Sessions 4 (the simulator) and 5 (the table) are ready to start together. The app wouldn't start them on its own, because while you're connected through Remote Control it only starts a session in answer to a message from you.

**Decided without you**, all in [decisions-log.md](decisions-log.md) for a veto:

- When the discard tray could fairly be read two ways, both answers are right. "Fairly" means within an eighth of a deck of halfway.
- Your pass marks stay, but levels 6 to 9 will ask for something on top. Otherwise a player who never raises the bet could pass by luck.
- The true count is asked for only when dividing changes the answer. In Reno, a player who never divides would otherwise be right about 97% of the time.
