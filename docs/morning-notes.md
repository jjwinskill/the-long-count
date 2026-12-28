# Morning notes

For the owner, 2026-12-28. The orchestrator writes this. Current state is the status table in [plan.md](plan.md).

**Finished:** sessions 1 to 5 and 9 of 19. The latest is the story: a title screen, the characters, and three draft scenes.

**To look at:** [the list of everything in the story](https://jjwinskill.github.io/the-long-count/?scene). Start with the title screen, or play [the opening](https://jjwinskill.github.io/the-long-count/?scene=title). Hold a phone sideways. [The table](https://jjwinskill.github.io/the-long-count/) still plays by itself until session 6 is merged.

**What to look for:** whether Earl, Lorraine and Calloway look the way you pictured them, and whether the lines sound right. The scenes are drafts, and sessions 10, 11 and 15 have the last word on them. Nobody has tried any of it on a real phone or in Safari yet.

**Building now:** session 6, the controls and count checks. It has passed every check on the game itself, and is adding five tests.

**Waiting on you:** nothing. Remote Control is off for this build, so each session can start after the last without you. If it ever goes quiet, "Carry on with the build." picks it up. Switching Remote Control back on is fine for a look, but the next session then waits for a message from you.

**Two things to decide**, whenever you like. Nothing waits for them before session 8:

1. **Is level 9 too strict?** It asks for the count about 15 times and needs 95% right, so a single wrong count fails it. In the simulator, someone who misses 1 card in 400 passes 29% of the time. If one wrong count were always let through, that would be 68%. No other level changes. The orchestrator would let one through.
2. **Which bet table from level 6 on?** Yours, 1, 2, 4, 8, stays. A gentler one, 2, 4, 6, 8, 10 from a true count of +2, goes broke just as often and wins $4 to $5 more per 100 hands, but takes until +6 to reach its top bet. The orchestrator would keep yours, because it's easier to remember.

**What the simulator found:** the house's edge matches the published figures, a pass always pays enough for the next level, and someone who plays right wins the last night about three times in four. On that night Earl will say to bet 16 at a true count of +5, which brings a typical try down from about 45 minutes to 25.

**Decided without you**, all in [decisions-log.md](decisions-log.md) for a veto:

- The discard tray and the shoe changed sides from the mockup, to where they are at a real table.
- Every hand shows its total. Adding up isn't what the game teaches.
- When the discard tray could fairly be read two ways, both answers are right.
- Your pass marks stay, but some levels will ask for something on top, so that nobody passes without that level's skill.
