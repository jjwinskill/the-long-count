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

## Session 3: counting, strategy and grading

Merged 2026-12-28, first try. [Pull request 4](https://github.com/jjwinskill/the-long-count/pull/4).

- **There now:** the game knows the right count, bet and play at any moment, and grades the player's. An answer that could fairly be right is never marked wrong. Nothing on the page has changed yet.
- **Checked by the orchestrator:** every command, with the same results as the session's and the pipeline's. The chart was worked out again from the odds alone, assuming endless decks: 319 of 320 cells match, and the last one is a close call that depends on the number of decks. In 900,000 rounds at full tables the count was never wrong. Of 20 new breaks, 19 were caught, and the other can't happen in a real game.
- **Worth knowing:** two skills could be skipped and still pass, so sessions 6 and 8 each have a new box. A player who never divides is right about 97% of the time in Reno, and one who never raises the bet about 81%.

## Session 5: the table

Merged 2026-12-28, first try. [Pull request 5](https://github.com/jjwinskill/the-long-count/pull/5).

- **There now:** a table that looks real, dealing and playing by itself at [the test version](https://jjwinskill.github.io/the-long-count/). It's made for a phone held sideways, with positions of its own on a desktop. Everything on it is drawn in code.
- **Checked by the orchestrator:** every command, twice, with the same results. The hardest case, five hands with one split to four, fits at both sizes and on a smaller phone too. A round was followed moment by moment, with and without reduce motion. All 46 of the session's breaks were caught again, and so were seven new ones. It held 120 frames a second, even with the processor slowed down four times.
- **Worth knowing:** the discard tray and the shoe changed sides from the mockup, because that's where they are at a real table. Nobody has tried it in Safari or on a real phone yet.

## Session 4: simulator and the game's numbers

Merged 2026-12-28, after bringing in session 5. [Pull request 6](https://github.com/jjwinskill/the-long-count/pull/6).

- **There now:** a simulator that plays the real game, millions of hands a second, with a player whose skills can be switched on and off. What it found is in [simulation-results.md](research/simulation-results.md). Nothing on the page changed.
- **What it settled:** the house's edge matches the published one for all 17 sets of rules. Both bet tables beat flat bets. A pass always pays enough for the next level. Someone who plays right wins the last night about three times in four.
- **Checked by the orchestrator:** every command, twice, before and after session 5 came in. A second simulator, written separately and with other seeds, agreed on the last night and both bet tables. Five of the published studies were run again and came out identical. Of 22 new breaks, all were caught.
- **Sent back once**, for more time and not for a mistake: several copies of the tests at once on a busy computer hit the 5-second limit. Every unit test now has 30.
- **Worth knowing:** never dividing passes levels 6 and 7 almost every time, so session 8's box now covers that too. Level 9 allows no wrong counts at all in practice, which is a question for the owner in [morning-notes.md](morning-notes.md).

## Session 9: story scenes and art kit

Merged 2026-12-28, first try. [Pull request 7](https://github.com/jjwinskill/the-long-count/pull/7).

- **There now:** a title screen, a place to type a name, and three draft scenes: Earl's kitchen, the last night in Hot Springs, and Reno. Earl, Lorraine, Calloway and the pit bosses each have an outline of their own, and there are seven places. It's all drawn in code. See it at [the test version](https://jjwinskill.github.io/the-long-count/?scene). The levels join it to the table later.
- **Checked by the orchestrator:** every command, twice, with the same results. All 58 of the session's breaks were caught again, and so were nine new ones. Every scene was played to its end in three window sizes. Thirty-five difficult names were all judged right. Of 69 new lines written to gender the player, the check stopped 64, and it let all 29 harmless ones through. The title doesn't fetch the table.
- **Worth knowing:** the check on gendering words only reads the scenes, so session 10 now has a box for the lessons and everything else. Fresh reviewers said two early drawings looked like old racist caricatures. Both were redrawn until nobody did.

## Session 6: controls and count checks

Merged 2026-12-28, after two short rounds. [Pull request 8](https://github.com/jjwinskill/the-long-count/pull/8).

- **There now:** anyone can sit down and play at [the test version](https://jjwinskill.github.io/the-long-count/), by thumb on a phone or with the keyboard on a desktop. Five aids can each be always on, on request or gone. Between hands the game asks for the count, and after a wrong answer it goes through the cards again.
- **Checked by the orchestrator:** every command, twice, with the same results. A referee written separately played about five million hands, switching aids, speed and checks in the middle of them. The count, what was asked, every judgment, every replay and all the advice agreed. All 88 of the session's breaks were caught again. Two studies were run again and came out identical.
- **Sent back twice**, and never for a mistake in the game. First for seven of the orchestrator's breaks that no test noticed, such as insurance advice that ignores the count. Then for one of session 9's tests, which sometimes read the page before it was there.
- **Worth knowing:** asking for the true count more often brings a player who never divides from 98% down to 55% at levels 6 and 7. Session 8 has to do the rest. A hand with two other players takes about 25 seconds at medium speed.

## Session 13: sound

Merged 2026-12-28, first try. [Pull request 9](https://github.com/jjwinskill/the-long-count/pull/9).

- **There now:** cards, chips, a room for each place and sparse jazz, from 46 real recordings that are credited and free to use. Mute is one tap away, and the settings have three volumes. [A page plays each one by itself](https://jjwinskill.github.io/the-long-count/?sounds).
- **Checked by the orchestrator:** every command, twice, with the same results, and the browser tests once more on a page that starts late. The license of all 35 Freesound recordings was looked up again in the collections' own files, and those of the three music pages on the pages themselves. All match. Every file was measured: none is silent, none is distorted, and each room's end runs into its beginning. Nothing runs before the first tap, and somebody who has muted it downloads nothing. All 83 of the session's breaks were caught again. Of 19 new ones, 16 were caught.
- **Worth knowing:** nobody has listened to it. The orchestrator can't, so that's for the owner. One sentence in the credits named two pages where only one says it, and was corrected. The breaks that weren't caught are small: which side of the table a sound comes from, which room Reno gets, and a key that shouldn't count as a first tap. The first two went to the next sessions that touch them.

## Session 7: heat

Merged 2026-12-28, after one round of fixes. [Pull request 10](https://github.com/jjwinskill/the-long-count/pull/10).

- **There now:** a pit boss who watches how the player bets. He glances over, comes closer, stands at the table and picks up the phone, and four levers each cool things down at a price. He has a picture and a line of words, and never a number. A switch in the settings turns him off. [heat-notes.md](heat-notes.md) says how to judge whether it's fun.
- **Checked by the orchestrator:** every command, twice, before and after sound came in, and the browser tests again on a page that starts late. A second referee played about 2.3 million hands through the real table. Nobody was thrown out without a warning, no warning was false, and no money went missing. In 157,000 pairs of shoes nothing gave a card away. Its rates for exact bettors match the simulator's. All 163 of the session's breaks were caught again, and every stage was looked at in three window sizes.
- **Sent back once**, for tests and not for the game. The test that he never goes by the count compared two counts that were both low, so one who treats high counts differently would have passed. Four mistakes with money and with the next table would have gone unnoticed too. All are caught now, and so are 18 more that the orchestrator tried afterward.
- **Worth knowing:** following the bet advice to the letter makes bets jump, because the count does. Doubling and no more is always safe, and just as right, so session 16's lesson has to say that. With one deck he's a lot stricter, which is for session 12.
- **The prototype is finished**, so the full proof was run on all core code: 1,829 breaks, 20 of them unnoticed and harmless, and all 284 tests caught at least one. It took 10 minutes on this computer.

## Session 8: levels, money and saving

Merged 2026-12-29, after one round of fixes. [Pull request 11](https://github.com/jjwinskill/the-long-count/pull/11).

- **There now:** a game with a beginning and an end. [From the title](https://jjwinskill.github.io/the-long-count/?story) it goes level by level to the door of Calloway's, with report cards that say why, money that carries over, loans from Earl, and a saved game that comes back to the same card. Any level can be tried by itself, such as [level 8](https://jjwinskill.github.io/the-long-count/?story=8).
- **Checked by the orchestrator:** every command, twice, with the same results, and the browser tests again on a page that starts late. A referee written separately played whole games twice each, once with the page closed at random moments: 221 pairs in the two rounds, about 150,000 hands and 22,000 closings. Every cent, grade, pass, loan and returned aid agreed, and closing the page changed nothing. The chance of going broke is within 1 point of 350,000 evenings played out by a second program. All 260 of the session's breaks were caught again.
- **Sent back once.** Somebody who loses a long count could rescue a failing grade by going from table to table. A note on the report card was wrong for some lines. And of 40 breaks by the orchestrator, seven went unnoticed, such as every new game being dealt the same cards. In fixing it, the session found that playing one hand at every table was a bigger hole still, and closed that too.
- **Worth knowing:** a shoe that's left in the middle now only counts for what went wrong in it. Levels 8 and 9 can take long: one try in 20 goes on for about 135 hands. Guessing still passes levels 7 to 9 about once in ten tries. One small gap in the tests went to session 10: the number of the hand beside a mistake, after leaving a table.

## Session 10: levels 1 and 2

Merged 2026-12-29, first try. [Pull request 12](https://github.com/jjwinskill/the-long-count/pull/12).

- **There now:** the first two levels, complete, at [the plain address](https://jjwinskill.github.io/the-long-count/). Earl calls the player by name, offers twelve hands to skip level 1 with, and teaches seven short lessons with real cards at his own kitchen table. [Every lesson by itself](https://jjwinskill.github.io/the-long-count/?lesson). The table to try things at has moved to [an address of its own](https://jjwinskill.github.io/the-long-count/?table).
- **Checked by the orchestrator:** every command, twice, with the same results, and the browser tests again on a page that starts late. Every step of every lesson was played with wrong and right answers in three window sizes, and looked at. The published pages behind the lessons were opened, and how often the dealer busts was worked out again from scratch: the same to a tenth of a point. A referee played 90 pairs of whole games, about 65,000 hands, and agreed on every cent and grade. Sixteen games saved before this session, each at another point, still open. All 137 of the session's breaks were caught again.
- **Worth knowing:** fresh reviewers found what no test could: five of the first texts taught something wrong. Of the orchestrator's own 43 breaks, five went unnoticed, four of them wrong numbers in a lesson, so session 11 has a box for that. The proof now runs in five parts, and the slowest took 9½ minutes instead of 23.

## Session 11: levels 3 to 5

Merged 2026-12-29, after two rounds of small fixes. [Pull request 13](https://github.com/jjwinskill/the-long-count/pull/13).

- **There now:** the whole of Hot Springs, from the first night at the club to being thrown out of town. The club has a rule card, a dealer who never stops talking, and five lessons: counting two cards at a time, a whole hand, the whole deck, why a higher count is worth a bigger bet, and how much. Going broke is a scene with Earl. [Level 3](https://jjwinskill.github.io/the-long-count/?story=3), [level 4](https://jjwinskill.github.io/the-long-count/?story=4) and [level 5](https://jjwinskill.github.io/the-long-count/?story=5) can be opened by themselves.
- **Checked by the orchestrator:** every command, twice, with the same results, and the browser tests again on a page that starts late. A simulator written separately played 200 million hands and agrees with the amount in the betting lesson: about $2 for every $100 at plus 3, and as much the other way at minus 3. A referee played about 85,000 hands with thousands of loans and found nothing wrong. Every step of every lesson and scene was looked at in three window sizes. Sixteen games from before still open. All 167 of the session's breaks were caught.
- **Sent back twice**, for eight small things and then for one. The one a player would have seen: in the betting lesson a chip said "That's all you have." to somebody with $500. The others were tests that would have missed a mistake, such as a count shown with the wrong sign, and tests that looked too early. In looking for more of those, the session found four older ones.
- **Worth knowing:** two of the session's own reviewers found the worst mistake. Somebody who went broke on the last hand of a deck was told that their count still held, when the dealer had just shuffled. The browser tests now run in four parts, and the slowest has taken up to 14 of its 20 minutes. Safari, a real phone and a real screen reader are still untried, and are for session 14.

## Session 12: Free Play and settings

Merged 2026-12-30, with three small repairs right after it. [Pull request 14](https://github.com/jjwinskill/the-long-count/pull/14) and [pull request 15](https://github.com/jjwinskill/the-long-count/pull/15).

- **There now:** [Free Play](https://jjwinskill.github.io/the-long-count/?free-play), open from the first visit. Somebody new is at a table after two taps, and can pick the decks, the rules, the other players, the help and how often they're asked for the count. 6 to 5 says what it costs in dollars. It keeps results, and tells apart what had help. The settings are in one place for the whole game, with a switch for Virgil's talk, and the title has a list of the lessons so far.
- **Checked by the orchestrator:** every command, twice, with the same results, and the browser tests again on a page that starts late. A simulator written separately, sharing nothing with the game, puts every play that changed for one and two decks at the same count. 160 whole games of the Story, 52,000 hands, came out letter for letter as they did before. All 168 of the session's breaks were caught. Of 37 new ones, 34 were, two change nothing that anybody could see, and the last is one of the repairs. Free Play was played in four window sizes.
- **Repaired afterward:** the job that updates the live page ran out of time right after the merge. One test did the work of all 24 simulator studies in a minute, and slow computers had needed 54 to 56 seconds even before this session. Each study has a test of its own now. A rare close call in the grading had no test, and a line on the setup screen was cut off on the smallest phones.
- **Sent back once**, for the new test of that last repair. It failed 2 times in 26, because it sometimes pressed a button before the page listens.
- **Worth knowing:** two things changed in the Story. A count that's asked for while the last cards are still moving counts as help now, because a check could be passed that way. And a browser that couldn't save for a while can no longer put an older game over a newer one from another tab.

## Session 14: the first release

Merged 2026-12-30, after one round of fixes, and live the same day. [Pull request 16](https://github.com/jjwinskill/the-long-count/pull/16) here, and [pull request 100](https://github.com/jjwinskill/joshua-win/pull/100) in the site's repository.

- **There now:** Hot Springs and Free Play at [joshua.win/skill/the-long-count/](https://joshua.win/skill/the-long-count/). After level 5 comes a page that says what's next, and a game waits there for Reno. An About page has the odds, the credits, and where to call if gambling is causing trouble. The first hand at a table says how to bet. A lost connection and a browser that can't draw the table are each told so, with a way on. It works in Safari's engine, and can be used after about 2 seconds on a simulated mid-range phone.
- **Checked by the orchestrator:** every command, twice, with the same results: 1,036 unit tests and 852 browser tests in four windows. Once more on a page that starts late. The new browser tests a dozen times each. All 150 of the session's breaks were caught, and the full proof made 3,176 more. The helpline's number was read at its source. Fourteen games saved by earlier versions open where they should.
- **On joshua.win:** all 145 files arrive exactly as built. It was played in both layouts and both engines: a hand in Free Play, an old game carried on, the page after Hot Springs, the credits. It contacts nobody but its own address, has no analytics, and tells search engines to stay away. The site's own pages are as they were, and none links to the game.
- **Sent back once,** for two mistakes and eight breaks that no test noticed. A browser that can't draw the table was told to check its connection, with a "Try again" that could never help. And the note that a game isn't being saved lay on top of the pages between two tables, on the grades.
- **Changed in the site's own checks,** because a second game would have made them weaker: a pull request there can't be merged any more when a game's build has failed, and the accessibility check waits until a page has been drawn.
- **Worth knowing:** Safari clears a saved game after a week without a visit, except for one opened from the Home Screen. Session 15 has a box for that. A real iPhone and a real screen reader are still untried.

## Session 15: Reno and level 6

Merged 2026-12-30, first try. [Pull request 17](https://github.com/jjwinskill/the-long-count/pull/17).

- **There now:** Reno. You walk in alone, Gus lets Earl stand around as long as he doesn't touch a card, and the rule card has only what's different from Hot Springs. Then you meet Lorraine in her motel room, and she teaches the true count in four short lessons. Level 6 comes after that. Whoever has lost a saved game can begin in Reno, by a test of about four minutes. It's all at [the test version](https://jjwinskill.github.io/the-long-count/), and joshua.win gets it after session 16.
- **Checked by the orchestrator:** the quick checks and all 928 browser tests twice, with the same result for every single one, and once more on a page that appears late. The new browser tests a dozen times each in every window, 768 runs without a failure. Every true count, bet and loan was worked out again apart from the game's own code, for every number of cards left and every count from −25 to +25, and none was wrong. All 87 of the session's breaks for the unit tests were caught again, and so were ten of its breaks for the browser tests, three times out of three in each window. Every new page was looked at in five window sizes and both browser engines.
- **Not held by a test yet:** of 29 new breaks, 25 were caught. One of the other four can't be noticed by a player, and one was caught by the tests of another folder. The last two changed what's said about money in a scene and on a page. Those words are right today, and session 15b gets a test for them.
- **Worth knowing:** the sixteen fresh readers of the lesson were copies of Claude and not people. Nobody has tried a real iPhone.

## Session 15b: a livelier table

Merged 2026-12-31, after one round of repairs. [Pull request 18](https://github.com/jjwinskill/the-long-count/pull/18). The owner added this one after the first release.

- **There now:** three things, all at [the test version](https://jjwinskill.github.io/the-long-count/). "One deck" on the title: count a deck down against Earl's watch, with a best time to beat. A word from Earl right after a wrong play at levels 1 to 3. And a dealer who gets one speed faster with every third right count in a row, and one slower after a wrong one. joshua.win gets all of it after session 16.
- **Checked by the orchestrator:** the quick checks and all 1,044 browser tests twice, with the same result for every single one, and once more on a page that appears late. Every new or changed browser test a dozen times in each window. All 64 of the session's breaks for the unit tests were caught again, and so were 26 of its 72 for the browser tests. Two whole games of level 4 were played at real speed: 19 minutes each, where it was 24, and the first decision of a hand comes after 6.5 seconds at full speed, where it was about 16. A robot that never counts gets a best time 1 time in 500. All 29 games saved by earlier versions open and go on.
- **Sent back once,** for four things. A new test failed 1 time in 720, and behind it was a real hole: on a phone that's stuck for a moment, a tap from before could answer "0" and cost the best time. A reason about doubling was true of the hand and wrong as a rule. A phone turned upright said that a deck was waiting which had just been put away. And four new breaks went unnoticed. All of it is repaired, and 16 more breaks were all caught.
- **Worth knowing:** whether the dealer *feels* right is for a person to say, because scripts and copies of Claude did all the playing. Nobody has tried a real iPhone.

## Session 16: levels 7 and 8

Merged 2027-01-01, after one round of repairs. [Pull request 19](https://github.com/jjwinskill/the-long-count/pull/19).

- **There now:** the rest of Reno. Lorraine teaches you to judge the decks that are left by looking at the tray, and what to do about Gus, the pit boss. Earl takes back "never take insurance", and she teaches the other four plays that change with the count. Then there's a truce, and a second ejection. Levels 7 and 8 have 40 hands and take about 19 minutes each.
- **Checked by the orchestrator:** the quick checks and all 1,072 browser tests twice, with the same result for every single one, and once more on a page that appears late. Every new or changed browser test a dozen times in each window. All 92 of the session's breaks for the unit tests were caught again, and so were its 36 for the browser tests. A separate program, written for this, agreed with all five numbers for the plays. Every sum in the lessons was done again by hand. Players who try to get through without a level's skill still hardly ever do. All 40 games saved by earlier versions open and go on.
- **Sent back once,** for three things. In 40 hands a single wrong count failed level 8, 95 times in 100, where it used to be let through. Three of 28 new breaks went unnoticed. And on a tablet "Level 8" lay on a button. All of it is repaired: one wrong count passes now, in 1,103 of 1,108 tries, and the other five had something else wrong.
- **Worth knowing:** a good counter passes level 8 more often than with 60 hands, and so does somebody who's only nearly good enough: 9 times in 100 for one missed card in a hundred, where it was 2. Repeating every break after the repair showed that one older test had stopped noticing its own. And the orchestrator found that "Deal" is cut off in a window that's higher than it's wide. That's as old as the buttons, and session 17 repairs it.
- **On joshua.win since 2027-01-01,** through [joshua-win #101](https://github.com/jjwinskill/joshua-win/pull/101). All 162 files there are the same as in the orchestrator's own build, and all 16 games kept from both releases open and go on with the same cash, on a phone and on a desktop, in both browser engines.
