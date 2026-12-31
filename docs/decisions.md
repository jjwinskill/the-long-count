# Decisions

Every product decision, by planning round. The development plan is built from this file.

## Round 1 (2026-12-27)

1. **Audience**: anyone interested in learning to count cards. It also has to be fun in its own right.
2. **Starting point**: the player knows how to play blackjack but not perfect basic strategy. The game teaches basic strategy first, with a quick test to skip it.
3. **Real skill**: by the end, a player should be able to count at a real table at real speed. Where 1960s practice and today's differ (number of decks, when they're shuffled), practical use today wins.
4. **Counting system**: Hi-Lo only to start. Other systems may come later.
5. **Decks**: the Story goes 1, 2, then 4 (changed from 3 in round 2, because no record of a real three-deck game was found). Free Play adds 6.
6. **View**: straight down at the table. The Story is told in scenes between sessions, with no walking around.
7. **Setting**: gritty, 1960s, ending in Las Vegas (Atlantic City was dropped in round 2: no established card rooms there in the 1960s). The player gets kicked out for counting at various points. The house adding decks is its answer to the player winning.
8. **Passing a level**: skill (count accuracy, right bets, right plays), not money. Money drives the Story. Only the Finale is about beating the house.
9. **Devices**: phone held sideways is the primary view, desktop second. Each gets controls designed for it; desktop never just inherits the phone's.
10. **Size**: about 3 hours of Story in 8 to 10 levels of 15 to 20 minutes each, plus Free Play.
11. **Repository**: open source, on GitHub.

## Round 2 (2026-12-27)

12. **Where it starts**: Hot Springs, Arkansas (settled in round 3). Atlantic City was dropped for lack of a documented 1960s card scene.
13. **Who you play**: "you", taught by one mentor. The only setup is typing your name. The player is never shown and never given a gender: the Story is written in second person and characters use the name.
14. **Rating**: about PG-13. A little blood when a back-room beating calls for it, a few swear words, mild adult themes.
15. **Getting kicked out**: Story ejections happen at fixed points. Heat stays only if it can be made fun without punishing correct bets; otherwise it's cut.
16. **Lesson order**: basic strategy, card values, running count through a hand, running count through a deck, betting with the count, true count, judging decks left, count-based plays, full speed with distractions, Finale. The lessons assume no counting knowledge at all, including how much to bet at a given count and why.
17. **Aids**: each goes from always shown, to shown on request at a cost to the score, to gone. Failing a level brings one back for the retry.
18. **Count checks**: after every hand early on, at random moments later. A wrong answer replays the cards one at a time to show where the count slipped.
19. **Other players**: alone with the dealer at first, more players later. Idea to explore: a partner who counts another table and signals when it's hot.
20. **Controls**: two separate layouts, one designed for a phone held sideways and one for desktop.
21. **Art**: realistic table, noir silhouette scenes, all original and drawn in code. People dress for the place: suits in Las Vegas, tourists, beachwear at a beach.
22. **Name**: The Long Count (settled in round 3). "Backed Off" was rejected.
23. **License**: MIT for everything. The code is also a portfolio piece.
24. **Dealing**: face up, with a visible discard tray, even though 1960s practice differed.

## Round 3 (2026-12-27)

25. **Route**: Hot Springs (one deck), Reno (two decks), Las Vegas (four decks). Each town has its own look and its own ejection.
26. **Opening**: March 1964, when the Hot Springs casinos shut after one last night. Las Vegas announces tougher blackjack rules four days later.
27. **Identity**: name only. No gender, and the player is never shown.
28. **Mentor**: an old man, a former dealer with a chip on his shoulder about how pit bosses and casino owners treated him. He wants to help you bring down the house.
29. **Partner**: joins in Las Vegas, in level 9. Their signal gives you the count, and you sit down mid-game and carry on from it.
30. **Bet table**: true count +1 or lower bets $5, +2 bets $10, +3 bets $20, +4 or higher bets $40. It's the base while betting is being learned. After enough use it goes away, and the player bets whatever they want. Exact steps to be tested by simulation.
31. **Heat**: goes into an early prototype, and is cut if it isn't fun. It never lowers the skill score, has no meter (the pit boss shows it), and must give the player obvious levers to pull.
32. **Going broke**: the mentor stakes you for each level, so going broke means a short scene and a retry. The Finale runs over as many sessions as it takes to reach a money target.
33. **Scenes and sound**: short illustrated panels or simple animations, with text to tap through or skip. Card, chip and room sounds with sparse jazz. No voice acting.
34. **Tech**: TypeScript, React for menus, PixiJS for the table, rules engine as separate tested code, progress saved in the browser, no accounts or server. No chiptune music and no 16-bit graphics.
35. **Name**: The Long Count.
36. **How features are built**: create the feature, write its tests, then break the feature on purpose to prove the tests catch it.

## Round 4 (2026-12-27)

37. **Heat levers**: walk away, sit out a hand, tip the dealer, order a drink. Each has a cost. All four go into the prototype; the fun ones stay.
38. **Story spine**: the Finale is at the casino of the owner who wronged the mentor. He brings in the four-deck game to stop the player, who wins anyway. By 1967 the player's photo is in every casino's book. Stakes climb at each step, so that by the end the winnings plausibly break the casino or badly hurt it.
39. **Cast**: Earl Tackett (mentor), Lorraine Voss (partner), Royce Calloway (owner), and one pit boss per town. Lorraine is an old flame with a contentious history with the player. Over many scenes she warms up, they flirt, and they end up together.
40. **Scoring**: separate grades for count, bets and plays, all needed to pass. No leaderboard. A minimum amount of cash is also needed to start the next level (how is settled in round 5).
41. **Pace**: early levels wait for a tap, the dealer sets the pace from around level 4, and it reaches full casino speed by level 9. The Story explains it: practice first, then a slow small-town casino, then a serious establishment.
42. **Free Play**: open from the first visit, with nothing locked. Choose decks, 0 to 2 other players, dealing speed, heat, and each aid.
43. **Music and sound**: real recordings only, with licenses that allow sharing, credited in the repo.
44. **Proving the tests**: break each feature by hand and log it, plus automated mutation testing. Every test must fail when something in the feature really breaks. No tests that only pad the count. The owner won't be reading the code, so the proof has to stand without that.
45. **Release order**: rules and simulator, prototype with heat, Hot Springs and Free Play (first public version), Reno, then Las Vegas and the Finale.
46. **Going public**: a public GitHub repo named `the-long-count` from the start, so people can follow along. The game goes on joshua.win/skill after the Hot Springs step.

Defaults: English only, no ads, no tracking, no real money, color never the only signal, and a reduce-motion setting.

## Rounds 5 and 6 (2026-12-27)

47. **Letting skill pay off**: table winnings and losses are real and stay with the player. After a passed level, a short montage covers weeks of play, and the grades set how much it earns. A pass always reaches the next level's minimum cash. Going broke mid-level brings a small stake from Earl, added to what the player owes him.
48. **Money**: roughly ten times more per town. Hot Springs $200 to $2,000 ($5 smallest bet), Reno $2,000 to $20,000 ($25), Las Vegas $20,000 to $200,000 ($50), Finale up to $1 million ($10,000). The Finale's last night starts with $750,000 and plays for the final $250,000. A level can always be restarted with the minimum cash for entering it. **No table maximums** anywhere.
49. **Places and pace**: levels 1 and 2 at Earl's kitchen table, waiting for a tap; 3 to 5 at a small Hot Springs club with a slow, chatty dealer; 6 to 8 at a busy Reno casino; 9 on the Las Vegas Strip at full speed; 10 at Calloway's casino.
50. **Table**: wide, not oblong, with five seats. The player sits in the middle. This raises the other players to a maximum of four (it was two in round 2). See `docs/design/table-mockup.html`; refine from there. The discard tray is tipped toward the player so its depth can be judged.
51. **Lorraine**: Earl sets the player up with a card shark he knows, and it turns out to be her. The backstory is in decision 64. Some replies can be chosen; they change the banter, not the ending.
52. **Tests**: automated breaks for blackjack, counting, scoring and money code, where a test that catches none fails the build. Every screen test has a logged break. A plain-English report for each feature. Tests that aren't about randomness use mocks or a stacked deck; tests that are about it use fixed seeds, so the pipeline never fails by chance.
53. **How it gets built**: one manifest and implementation plan, split into sessions. Each session has a checklist that must be fully checked before the next begins. One orchestrator session starts the others, watches them, talks to them, confirms they're complete, archives them and updates the plan. At the end of each session it checks for extra work or a change of direction. People are only asked when something very large and unexpected happens; most of the build is expected to run overnight. This replaces the earlier idea of a person approving each release step.
54. **Table rules**: whatever suits the time and place (see decision 63). Less familiar things such as insurance, splitting and doubling get their own short tutorials, including when to use them.
55. **Shuffling**: after a bit over half of one deck, about 65% of two, 75% of four. A suspicious casino shuffles sooner, as part of heat.
56. **First betting lesson**: running count only, at one deck: $5 at 0 or below, $10 at +1, $15 at +2, $20 at +3 or more. The true count table takes over at level 6.
57. **Count-based plays**: insurance at +3, stand on 16 against 10 at 0, 15 against 10 at +4, 12 against 3 at +2, 12 against 2 at +3 (all true counts).
58. **Pass marks, to be adjusted after play**: levels 1 to 3 need 80% of count checks and 90% of plays; levels 4 to 7 need 90%, 95% and, from level 5, 85% of bets; levels 8 to 10 need 95% of count checks, 95% of bets and 98% of plays.
59. **Judging decks left**: whole decks at first, half decks later, never finer.
60. **Lessons**: why, show, try, for people with very short attention spans. One idea at a time, hands on within seconds.
61. **Winning the Finale**: the money and passing grades.

## Round 7 (2026-12-27)

62. **Grading bets with no maximum**: a bet is right when it's small at a bad count and raised at a good one, however much it's raised. The report card also shows the chance of going broke betting that way. Big jumps still draw heat.
63. **Rules by town**: Hot Springs hits soft 17 and allows doubling any first two cards. Reno hits soft 17 and allows doubling only 10 or 11. The Las Vegas Strip stands on soft 17 and allows doubling any first two cards. **Every difference is told to the player explicitly on arriving in a town.** The player learns one chart; where a town's rules change the best play, either answer counts as right.
64. **Lorraine's history**: she and the player once ran a small card hustle together. A job went bad, and each believed the other had talked. Earl introduces them in Reno at level 6, unaware of the history. In Las Vegas they learn that Calloway's man set them up.
65. **What the orchestrator may do alone**: merge finished work here when every check passes, archive finished sessions, and update the public test version on GitHub Pages. Once the pipeline exists, it may also publish to joshua.win, as long as the game stays out of robots.txt.
66. **When to stop and ask a person**: a decision turns out impossible or wrong; something costs money or needs a new account or password; it would touch anything outside this repository (except publishing the game to joshua.win, above); or the same session fails its checklist three times. Everything else is decided, logged and carried on. Heat gets an off switch so its fun can be judged later.
67. **Audio**: sessions may download recordings that are public domain or free to share with credit, logging each file's source and license.

## Round 8 (2026-12-30)

Decided after the first release, from the orchestrator's three suggestions. Session 15b builds them.

68. **A deck against the clock**: the player counts down a deck themselves, where until now they only watched Earl do it. There's a best time to beat, and it can be played again at any time.
69. **An answer at once**: in the early levels a wrong play gets a word from Earl right away, and not only on the report card. A streak of right counts feels good.
70. **Speed is the reward**: in the Story the dealer speeds up as the player gets counts right, and eases off after a slip. This changes decision 41: a level's pace is where its dealer begins, and no longer the only speed there.

## Stretch goals

- An optional tutorial on how to play blackjack, for complete beginners.
- Practice drills with detailed skill breakdowns, separate from the Story. The first one, a deck against the clock, moved into the plan with decision 68.
- Other counting systems.
