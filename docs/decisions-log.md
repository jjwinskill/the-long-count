# Decisions log

Calls made without the owner, for a veto. Newest first. Decisions the owner made are in [decisions.md](decisions.md).

To change one, say so in any session. The orchestrator then updates `game-design.md` and any later checklist it affects.

## Orchestrator, after session 16, 2027-01-01

| Call | Why |
|---|---|
| **One wrong count had to stop failing level 8 before it was merged** | With 60 hands it was let through nearly every time, because 95% of 20 counts leaves room for one. With 40 hands it would have been asked 16 times, and passed 5 times in 100. Nobody had decided that. How it was repaired, and that the level is easier than before for somebody who slips now and then, is under session 16 |
| Session 17 also brings levels 6 and 9 to 15 to 20 minutes | That's what the design promises for every level. Measured the same way as levels 7 and 8, they take about 25 and 31 |
| Level 9 still lets no wrong count through | That's the owner's question, and it's been open since session 8. A shorter level mustn't answer it by accident, so session 17 has to say what its changes do to it |
| **Session 17 also puts "Deal" back inside a window that's higher than it's wide** | On a tablet held upright, or in half of a screen, a part of it is outside, and in a window 720 pixels wide all of it is. Then only the Enter key deals. It has been so since session 6, and the orchestrator never looked at that shape before. A phone isn't affected. Nothing links to the game yet, so Reno didn't have to wait for it |
| joshua.win gets its next version when the whole game is finished, after session 19 | Decision 45: after Reno come Las Vegas and the Finale together. The test version is ahead of it again from session 17 on |

## Session 16: levels 7 and 8, 2026-12-31

**How long the two levels take**

| Call | Why |
|---|---|
| **Levels 7 and 8 have at least 40 hands, where they had 60. Worth a look** | Measured at real speed, with somebody who gets everything right: level 7 took 28 and 30 minutes, and level 8 took 27 and 33. The design says 15 to 20. With three others at the table a hand takes the dealer 18 seconds at full speed and the player about 9 more, so sixty of them can't be had in 20 minutes at any speed. Forty are what levels 1 to 5 have |
| **When something hasn't come up after 12 hands, one of the shoes after that is picked so that it does** | A level goes on until each of its skills has been asked for. At level 8 that took one try in ten 110 hands, which is 50 minutes, and the longest 245. Now nearly every try ends within 46. The page before the level says that there may be such a shoe, and nobody can tell which one it is. In the first version it was always the last one, and a reviewer passed level 8 with the chart alone by standing on everything in it, 42 times in 100. Now that works 6 times in 100, and it was 5 with 60 hands. It costs the player about $40 a try at level 8, because the hands it's picked for are bad ones to have. Letting people through without having been asked would have been easier to pass |
| Help that comes back, or is there at first, covers 12 hands at levels 7 and 8, and 20 at all the others | Of sixty hands 20 were a third. Of forty they'd be half, and then somebody who can't keep the count passed a second try twice as often as before |
| At levels 7 and 8 nobody waits for a skill any more once a grade isn't good enough | They have to try again whatever comes of it. Somebody who kept upsetting Gus never saw the end of a shoe, and would have been at level 7 for 459 hands |
| **Level 7 asks for 92% of the counts and of the bets, where it was 90 and 85. Worth a look** | In fewer hands chance decides more. With 90% of the counts, somebody who misses one card in a hundred would have passed 28% of the time, where it was 23%. Now it's 23% again. With 85% of the bets, somebody who bets big through one shoe and hopes for the best would have passed a second try one time in five. Now it's one in eleven, and it was one in 17. Nobody who bets by the count notices either. They're decision 58's numbers, which were to be adjusted after play |
| At level 7 the decks left are asked for after three in five of the hands early or late in the shoe, where it was every other one | For the same reason: otherwise somebody who only guesses them would have passed 12% of the time, where it was 7. Now it's 4 |
| **Level 8 asks for the count after every other hand, where it was one in four, and never ends before it has asked 20 times. Worth a look** | The mark is 95%, which has always left room for one slip. In 40 hands it asked about 16 times, and 95% of 16 is all of them, so a single wrong count failed the level. What's new there is the five plays. Now it asks about 25 times, as often as level 7 does, and one wrong count never fails it by itself. Two do. The mark stays as decided, every page is as true as before, and it takes 24 seconds more. Letting one wrong count through without asking more often comes to nearly the same, but 93% with a tick beside "Needs 95%" would need explaining |
| **That makes level 8 easier than it was with 60 hands, for everybody who slips now and then** | In fewer hands there are fewer cards to miss. Somebody who misses one card in 400 passes 72 tries of 100, where it was 50, and with one in 200 it's 41, where it was 17. **With one in 100 it's 9, where it was 2,** and 21 on a second try with the running count back, where it was 6. They get four counts in five right, and need about five tries, where it was about 17. With one in 50 it's 1 try in 200. Whoever never looks at the tray passes 3 or 4 tries of 100, where it was 2. Never raising, never dividing and playing the chart alone still never pass |
| Left alone: level 9 doesn't ask more often | Whether one wrong count is let through there is a question for the owner, and has been since session 8 |
| Level 7 begins at the same speed as level 8 | That's one of the twenty minutes, and it can't make anything easier. Somebody who slips is never slower than that |
| Left alone: somebody who counts and bets right, but goes by only the cards on the table for the five plays, passes level 8 in 28 tries of 100, where it was 22. If they also divide that by the decks left, it's 46, where it was 37 | They know all five hands and which way the count has to go, and have the right count in their head. All they have to do is use it |
| Left alone: level 6 takes about 25 minutes by the same measure, and level 9 will take longer than that | Neither is this session's. The same two things would help there: 40 hands, and `picksShoes` in `levels.ts`. Level 9 asks only 19 times in 60 hands, so with 40 it would have to ask more often too |

**Judging the decks left**

| Call | Why |
|---|---|
| The tray is drawn as it was | The source says that a deck is 0.24 to 0.25 of a card's width high, and it's drawn at 0.245 |
| A lesson about "a quarter as high as it's wide", and marks beside the tray that go away as soon as somebody is asked | It can be used at a real table, where there are no marks. It says to look at the white edges, because the back of the top card is on the screen too |
| Half decks get a lesson of their own, though level 7 still takes whole ones | The plan has them in that order. From level 8 on it takes the nearest half, and the page before that level says so |

**The pit boss in the Story**

| Call | Why |
|---|---|
| **His two lessons come last before level 7, and are left out for somebody who has switched him off** | Nothing else in the level needs them. Taking heat out for good means deleting two files, two lines in `parts.ts` and the words about leaving a shoe |
| They're at the level's own table, with Lorraine, and by his own rules | The levers are where they'll be, and each does what it does there. What he says comes from the same place |
| "Doubling your last bet is always safe, and right when the advice says more" | Both halves hold for every bet and every count: a test asks the code that he goes by, and the one that grades bets |
| A tip makes no sound any more | It was the very chip that says "right again" after a count check. Everything that can be done about him is silent now |
| The second ejection never mentions bets | It comes for everybody, also for whoever bet so carefully that nobody looked up, and with the pit boss switched off. What gives the player away is that they look at the tray, which everybody has done by then. Real casinos watch for that too |

**The plays that go by the count**

| Call | Why |
|---|---|
| Insurance is Earl's, and the other four are Lorraine's | He promised at level 1 to say when "never take it" changes. He says so in the scene, and again in the lesson for whoever skips it |
| No trick for telling the two 12s apart | They go by +2 against a 3, and by +3 against a 2. "Always five together" was in the first version, and two of the first three readers took it for a rule about other hands, or for nothing at all |
| One lesson says that a pair of 8s is still split | "Stand on 16 against a 10" would take it along. "The count only changes a hard 16" covers a 16 with an ace as well |
| The example hands have cards where the play is right to the card: 9 and 7 against a 10 at 0, and 8 and 4 against a 3 at +2 | With a 10 in the hand, hitting would have been better by about 1% of a bet, because one ten fewer is left. A reviewer worked it out |
| Left as it is: no lesson says that two 6s against a 3 are split at any count | It's a 12 as well. It comes up once in about 12,000 hands |
| Left as it is: 12 against a 2 in Reno would be a little better from +4 | It costs 0.6% of a bet, once in about 1,700 hands. +3 is the published number, and right everywhere else |
| The last of the four lessons has no help at all | It's where the player hears that the true count has to be exact and that nobody tells them what to bet. The page before the level says both again |

**The story**

| Call | Why |
|---|---|
| **Lorraine stays because of what happened the last time she looked away: "the police had my card room by morning."** Worth a look | It's cold, it's about what's between the two of them, and it says nothing about who's right. Her suitcase has been packed on that bed since the first picture of the room |
| The truce is on the Fourth of July, and not because anybody has changed their mind: "I still say it was you. You still say it was me." | Nobody may hint that both are innocent before Las Vegas |
| At the second ejection she gives herself away, and the best room in Reno with it | She has to lose something by it, or it isn't a choice. She still says it was the player, "but that's mine to be mad about. It isn't theirs" |
| After level 8 the weeks of play are "up at the lake" | Gus has just asked them not to come back. There really were casinos at Lake Tahoe then |
| Lorraine's table has a look of its own: a laminate top, her glass, and the key to room 9 where Earl has his matches | The table in her room said "Kitchen matches" |

## Orchestrator, after session 15b, 2026-12-31

| Call | Why |
|---|---|
| **Levels 7 and 8 are measured at real speed before they're merged,** and have to take 15 to 20 minutes | Level 4 took 24 minutes, and nobody knew until it was measured. With a dealer who speeds up and a pit boss to look at, these two could be too long, or too fast |
| What's said about the levers and the five count-based plays has to hold when it's taken for a rule | "It isn't strong enough for twice the bet" was true of the hand it was said about, and would have kept somebody from ever doubling a 9 |
| Left for session 19: the buttons at a table still go by when the page hears of a tap, and not by when the finger went down | It takes a slow phone that's stuck for most of a second just as somebody taps twice. It has been so since session 6, and nobody has seen it happen |

## Session 15b: a livelier table, 2026-12-30

**A deck against the clock**

| Call | Why |
|---|---|
| **The deck stops twice at a surprise moment, and once before the last card.** Every count has to be right for a best time | One card left has only three possible counts. At each stop there are thirteen. Somebody who only turns the cards gets through 1 time in 500. The first version had one stop, and a fresh reviewer got past 1 in 20 by adding up the last seven cards at each question. The best guess there can be, worked out exactly, is right 1 time in 89 with those now, and 1 in 27 with twelve. With thirteen it's 1 in 19, and left alone: whoever still has thirteen cards in their head at that speed isn't flicking through. The robot in the test knows a little less and gets 1 in 113, 1 in 34 and 1 in 26: [counting-math.md](research/counting-math.md#a-deck-against-the-clock) says what |
| The clock stands still while the count is asked for, and starts again with the next card | It's about counting, and not about how fast somebody can flick a strip of numbers |
| **Left alone: whoever counts only a part of it.** Counting up to the second stop and then guessing works 1 time in 3, and guessing at the first and counting from there 1 time in 13 | They've counted most of the deck by then. A third stop would get in everybody else's way |
| Left alone: whoever films the screen and counts from the film | It's work, and they fool nobody else |
| The decks are shuffled until they fit: where they stop, how much the count changes in between and what the last card counts are drawn first, each by itself | Otherwise the count at a stop would mostly be near zero, and the likeliest answer right too often. It's still a whole deck in another order each time |
| **It's called "One deck", with "Against the clock" or the best time under it, and shares a line on the title with Free Play. Worth a look** | There's no room for one more line at 568 by 320. Both are ways to play without the story |
| The time to aim for is 20 seconds, "Players learn to do a deck in 20 seconds" | Modern Blackjack, page 78, opened again. The 30 seconds that another page is said to name couldn't be confirmed this time either, so nobody hears of them |
| The watch has a hand and a red mark at 20 seconds, but no numbers. After a stop the hand goes on from where it was | Somebody who's counting has enough numbers in their head. It began at the top again after every stop at first, so nobody could see whether they were near the mark |
| **A press that began before the question never answers it.** For 0.3 seconds after it comes nothing does, and then taps in the same rhythm don't, for 1.5 seconds at the most. Anything else works at once | The strip begins at 0. A thumb that was still turning cards had said "0", and the best time was gone. It costs nothing to press again, because the clock stands still. It goes by when the finger went down, and not by when the page hears of it: a phone that was stuck for half a second took such a tap for one that's meant |
| A wrong count shows the cards again, and the deck goes on from the right one | As at a table. Ending it there would keep the last card, which is the point of it all, from whoever needs it most |
| Nobody hears that they were slow. After a wrong count it says that a count was off, that this time isn't kept, and what the best one is | The plan asks for it. The first version only said when a time is kept, and a player didn't know whether theirs was |
| **When the page is hidden or the phone turned while the clock runs, that deck is put away,** and there's a new one | The clock can't tell a phone call from a long look at the last card. While it stands still, everything waits. What's said while the phone is upright goes by which of the two it is |
| Times are compared as they're shown, to a tenth of a second | "Your best is 31.4" after a 31.4 would look like a mistake |
| The best time has a place of its own in the browser, and is only ever replaced by a better one, whichever tab that comes from | A new game or an old tab can't take it away |
| Closing the page in the middle of a deck loses that deck, and nothing else | It's a minute's work, and a clock can't be put down and picked up again |
| Whoever tries something out by the address, a level or a `seed`, has a best time of its own there | A deck with a `seed` can be learned by heart. The player's own time shouldn't be spoiled by it |
| There's no way to clear it | Nobody has asked for one. If two people share a browser, that's the next thing to add |
| Before level 4, Earl now counts down the deck and asks which card is left. Then the player gets one, and a short second scene follows | "You're at plus 1" and "You're the first who got to the end" were only true for somebody who had counted right. What he says now is true for everybody, also for whoever skips it: "You're the first who's still here" |
| A saved game that was in the lesson before level 4 is still in that lesson | Two parts have come in between, so the upgrade moves its place along |

**An answer at once**

| Call | Why |
|---|---|
| **It says what was right and one reason,** such as "12 against a 3: hit. Only a ten busts it, so 12 stands just against 4, 5 or 6." | The report card had only the first half. Every reason was worked out again for every hand of up to four cards, against every card of the dealer's |
| **A reason still has to be so when somebody takes it for a rule.** "Most cards would bust you" was true of a 17, and just as true of a 16 that has to hit. It says "Never take a card on hard 17 or more, because most cards bust it" now, and which of the dealer's cards a double is for: "soft 13 doubles only against 5 or 6" | Two fresh reviewers found twelve like that. The test checks how far each one goes, and not only the hand it's said about |
| Whoever doubles a hand that should only get a card hears when it would be right: "9 is only strong enough for twice the bet against 3 to 6." If it never is, it says that: "Hard 13 is never strong enough for twice the bet." | "It isn't strong enough for twice the bet" was true of a 9 against a king. Taken for a rule, nobody would ever double a 9 again. It goes by the chart that's taught. With one deck an 8 can be doubled against a 5 or a 6 too, and nobody hears that this was wrong |
| Where a double or a split isn't possible, it says so: "11 against a 6: hit, as you can't double now" | Or somebody would learn to hit an 11 |
| Left alone: with three or more cards, standing on 16 against a 10 is better by 0.014 of a bet, and it says "hit" | It's what every chart that goes by the total says, and what the game teaches and grades. Which cards make up the 16 is for experts |
| It's beside the table, at the lower left on a phone and at the lower right on a desktop, and it's gone with the cards of that hand | No card or button is ever there. After the hand comes a count check, and anything that's there then would look like a word about the count |
| **At the club it says "Earl would say", in a frame with a broken line, and Virgil is quiet for that long** | Earl has never met the player there. Both have the same place, and two people can't talk at once |
| It names the hand it's about: "16 against a 7", and never "that" | By the time it's read, there may be another card on the hand |
| Where two plays are right, neither gets a word. A third one gets the one that Earl teaches | The game takes both, by [ADR (architecture decision record) 0006](adr/0006-every-fair-answer-is-right.md) |
| A screen reader hears it first, before what happens next | It's about what they just did |

**A streak, and a faster dealer**

| Call | Why |
|---|---|
| **Three right counts in a row make the dealer one speed faster, and a wrong one takes one speed back.** Four speeds, from slow to casino. Worth a look | One right count for each would have been full speed after three hands. This way every step can be noticed, it always comes with the words that explain it, and somebody who gets one in three wrong stays at the level's own speed |
| It's said right under the right answer: "3 in a row. Virgil picks up the pace." | There it's plain that it comes from the answer, and that Virgil hasn't said anything himself. He's still quiet until the next hand |
| After a wrong count the cards come again, and under them it says "Virgil slows down a little." Nothing is said about the streak | The player would wonder otherwise. It's no punishment, and no word of blame |
| **A right count can be heard now from the second in a row on:** a chip for each, a handful for every third | Until now the rule was that no sound ever says whether anything was right. The owner wants a streak to be heard (decision 69). A single right answer is still as quiet as a wrong one, and none of it is only in the sound |
| Asking for the running count and then giving it neither adds to a streak nor ends it | It shows nothing, and it has its price on the report card already |
| Another table goes on at the same speed. Another try, or another level, begins with its own | The speed is for this night's counting |
| At levels 1 and 2 a streak is counted, and nothing gets faster | Every card waits for a tap there |
| "Story dealer: speeds up, or one speed" is a setting for the whole game | Not everybody wants to be hurried for being right. It works at once, and going back to it brings back the speed that was earned |
| Reno's rule card says "The dealer starts out faster" | It said "The dealer goes faster". For somebody whose Virgil had come up to full speed that wasn't so any more. A test holds the two towns' first speeds next to each other |

**What Earl lends**

| Call | Why |
|---|---|
| Every sentence with money in it, in all nine scenes for going broke and before beginning in Reno, is read by a test, letter for letter | The stake and the debt could be swapped without anybody noticing |

## Orchestrator, after session 15, 2026-12-30

| Call | Why |
|---|---|
| **A best time against the clock has to be out of reach for somebody who only guesses:** at most 1 try in 20 | A whole deck comes to zero. With one card left out, the best guess is right 38% of the time, and with five it's still 20%. A best time that anybody can have means nothing |
| An answer at once comes at levels 1 to 3 and stops at level 4 | That's where plays are still being learned. From level 4 on the count is the lesson, and a word after every play would drown it out |
| The dealer speeds up to 10 seconds or less for the first decision at level 4, and never goes slower than the level's own speed | It's about 20 seconds today, measured at real speed. Somebody who struggles shouldn't have it harder or slower than now |
| The dealer can be held at the level's own speed in the settings | Not everybody wants to be hurried for being right |
| Session 15b also checks that Reno's rule card is still true | It says that the dealer goes faster there. For somebody who had sped up all the way in Hot Springs, it might not be |
| Session 15b also gets a test for what's said about money when somebody goes broke, and before beginning in Reno | Two mistakes put there on purpose went unnoticed. The words are right today |
| Session 16 says why Lorraine is still there after "One week", and takes the kitchen matches off her table | Both were seen while looking at session 15. Neither was worth holding Reno back for |

## Session 15: Reno and level 6, 2026-12-30

**Beginning in Reno**

| Call | Why |
|---|---|
| **Whoever has no saved game can take a test from the title and begin at level 6. Worth a look** | Safari clears a game after a week, and Reno comes months after Hot Springs. It's a third button on the title, under a first visitor's eyes too, with "If you've finished Hot Springs" on it. Somewhere less in sight, nobody who needs it would find it |
| The test is the twelve hands from before level 1, and then three decks to bet on and to count, three hands each | It's everything that the five levels ask, in about four minutes. The hands were proved already: every chart agrees on them, and guessing doesn't get through |
| The twelve hands are the same on every try, and the decks aren't | Somebody could learn the twelve by trying again, in about five tries. Then they know the chart for those hands and still have to count. Whoever gets past that belongs at level 6 |
| The table is cleared before the test asks for the count | As at a casino. While the cards lay there, anybody could add them up at leisure without having counted |
| Any bet up to 100 smallest ones goes, and what's judged is whether it was raised or not | That's how level 5 judges it. The first version ran out of chips for somebody who raised a lot |
| One wrong count of nine and one wrong bet of nine is still a pass, and two aren't | Level 5 takes 90% and 85%. One of nine is 89%. Every habit we could think of was played through 40 tests each: never raising, always raising, counting only the last hand, never starting again after a shuffle. None passed once |
| After a wrong count the test says the right one | At a table it does too. Otherwise one slip would cost every answer after it |
| There's no limit to how often, with other decks every time, also after going back to the title | Nobody gets through by writing the counts down. Whoever can do it on the third try can do it |
| **They have $200 of their own, and Earl lends them the other $1,800** | The rule for starting a level again. They had more before, but nobody can know how much, and a gift would make losing a game worth something |
| The name comes before the test, and the game begins the moment somebody passes | Closing the page after three minutes of work can't take it away again |
| Closing the page in the middle of the test loses the test | Nothing is saved until there's a game, so that nothing can be in a game's place |
| It isn't offered where there's a game, whatever level that's at, nor one from a newer version. That's looked at again before the test and once more when it's passed | A game that's begun in another tab in the meantime stays, and the page says so |
| It's offered for a damaged game too | That's just as gone |

**The scenes**

| Call | Why |
|---|---|
| **Earl can be in the casino in Reno, as long as he doesn't touch a card.** Gus says so himself. In Las Vegas they shut the door on him | He dealt in Nevada for decades, and it was Calloway who had him shut out of Las Vegas. So going broke in Reno can stay in the casino |
| Nobody in there may see that he knows the player. He walks in two minutes later, and the money lies in a newspaper | Everybody in the pit knows him, so somebody seen with him would be watched from the first hand. In Hot Springs it was the same |
| The arrival and the meeting are two scenes, with the rule card in between | Three short things, one after the other: look around, read the rules, meet somebody who can explain the third |
| **Lorraine lives and teaches in a motel room,** which is a new picture. It has the kitchen's table when it's played at | Nobody would explain counting out loud in front of a pit boss. Level 7 can use it |
| What's between her and the player: a little card game in St. Louis four years ago, and then the police had it. "Somebody had talked. You say it was her, and she says it was you" | It says what each believes. It doesn't say what happened that night, that they were a couple, or that anybody else is in question. An earlier version did the sum for both of them, "It wasn't you, and she can do the same sum", and then a third person is all that's left. That's for Las Vegas to find out. Every reply leads to the same lines, so nobody misses it |
| Earl says "So you two have met", and goes to see about some ice | He has no idea, and he can tell that something's wrong |
| Reno begins in the second week of April | The radio was on April 1, and the black eye is still there |

**The rule card and the lessons**

| Call | Why |
|---|---|
| From the second town on, the card has only what's different, and one page for what isn't | Two of the four rules are the same as in Hot Springs. Reading them again would hide the one that matters |
| "What to do instead" has a page of its own: take a card, and only with an ace and a 7 stand | The page before says what can't be done, and somebody who just learned to double a 9 needs to hear what then. The ace and a 7 is the one place where it isn't "take a card" |
| **The lesson on the true count is four short ones, just under 3 minutes together** | Each has one idea: why, rounding, the bets, and both counts at once. As three, one of them took 55 seconds, and 45 is the most |
| They're taught with counts from −5 to +6, and with two decks left, one and a half, one, and half a deck | Those come up in Reno. +9 with four decks left and with two is only shown: "Say there were four decks left." Reno never has more than two, and there +9 always gets the biggest bet |
| **Half decks are taught as "double both numbers":** 5 over 1½ is 10 over 3 | The table counts by halves, so 1½ comes up on the second or third hand. Doubling both is the one way that works for every half and needs no fraction. "With half a deck left, you double the count" is true too, but both people who read it did it for 1½ as well |
| **"Extra high cards" is what a count means:** at +4 there are four more high cards than low ones left | A deck has as many of each, so it's exact. Hot Springs only said that there are plenty of tens left. It's what makes dividing make sense |
| It says to raise from plus 2 because that's where the player is ahead in Reno, and that plus 1 is about even | From our own simulation of this game's rules |
| Sixteen readers who knew nothing of a true count read it, in eight rounds with a rewrite after each of the first seven. All of them had every answer right, also for counts that aren't in it | They weren't people but copies of Claude that saw nothing except the lesson, so a person may still trip where they didn't. The rewrites were for sentences that could be taken another way. The worst one was "The half is worth nothing till it's whole": it makes −1½ into −1 |

**At the table of level 6**

| Call | Why |
|---|---|
| **The table says how many decks are left, under the true count. Worth a look** | The lesson says to divide by them, and nobody has taught the player to judge them yet. It's only there at level 6, and goes away with the true count when it's asked for. The grading is as it was |
| "1 off is fine" is said before the level, and after a wrong answer "Anything from +2 to +4 was fine" | It said "+2 to +4 was fine", which sounded as if the answer could have been a range |
| Whoever gives the running count instead of the true one is told so: "It's +3, and +7 is the running count" | It's the usual slip, and the cards that come again end on that very number. Without a name for it, it looked as if they had been right |
| "Rounded down" is only said where something was | "+6 divided by 2 decks, rounded down" made people look for what was rounded |
| Left alone: at level 6 the true count can be read off the table a moment before it's asked for | Level 6 shows the true count all the time, by the table of what helps where. Hiding it earlier would hide it from whoever is betting by it, and at level 7 it's only there when asked for |
| Left alone: a game from the test version that was left at the table of level 6 goes on there, without the lessons | They're in the list on the title. Only the owner can have such a game |
| A new table that's laid out at once is there for a screen reader at once too | Until something moved, it still had the last hand. Only the new test gets there |

**The week in Safari**

| Call | Why |
|---|---|
| In a game that was opened from the Home Screen nothing is said about the week | It isn't so there |
| **On an iPhone and iPad it says that a game on the Home Screen is never cleared, that it's a new one, and that this one can't come along** | It's true and cheap, and nobody should delete the wrong one |
| The page has the tag that makes an icon open as a page of its own | Before iOS 26 an icon without it only leads back into Safari, and then the promise would be false. Nobody has tried it on a real iPhone |

## Orchestrator, after session 14, 2026-12-30

| Call | Why |
|---|---|
| **The game is on joshua.win,** at `/skill/the-long-count/`, built from the merge of pull request 16 | Decisions 46 and 65. The next version goes there after level 8, when Reno is finished. Until then the test version is ahead of it |
| **Two of the site's own checks changed with it.** A pull request there is blocked when a game's build fails, and the accessibility check waits until a page has been drawn. **Worth a look** | GitHub lets a pull request merge when a required check was skipped, and a failed build skipped it. Mahjitos had opened that hole, and a second game would have doubled it. The other one failed 26 times in 30 without the wait. Both make the site's checks stricter. The price: if the build of either game ever breaks, nothing on the site can be merged until that's fixed |
| **Somebody who finished Hot Springs and lost the saved game can begin in Reno.** Session 15 decides how, and a short test like the one before level 1 would fit | Safari clears a game after a week without a visit, and nobody knows when Reno comes. Few people would play five levels a second time to get there |
| The README still sends people to the test version | Sending them to joshua.win is the owner's call, as a link on the site is |

## Session 14: the first release, 2026-12-30

**After Hot Springs**

| Call | Why |
|---|---|
| Whoever has passed level 5 gets the last night, the coffee can, and then "Next stop: Reno": what's next, that their game waits, and the way to Free Play | The page has the road out of town on it, so it looks like a chapter that ends and not like something that's missing. It never says when |
| It doesn't say when Reno is coming, only that it's still being built | Nobody knows |
| How far the story goes is one number, `FINISHED_LEVEL`. A game that waits is an ordinary saved game at the beginning of level 6, so it carries on by itself once the number is higher | Nothing about a saved game changes, and later sessions have one thing to move |
| Somebody who had got to level 6 or later on the test version sees that page now too. Their game stays exactly as it is, and goes on from there one day | There's no lesson for those levels yet. On joshua.win nobody has been that far |
| Levels that are tried out by their address, such as `?story=6`, go on to the end as before | They're for trying things out |
| **Safari clears a saved game after a week without a visit, and the page says so there. Worth a look** | It's Safari's rule for every page, on an iPhone in every browser, and the game can't change it. Whoever waits for Reno for a month there loses their game. A code to take along would help, or an offer to begin in Reno. Both are bigger than this session. [saved-games.md](research/saved-games.md) |

**The About page**

| Call | Why |
|---|---|
| It's on the title as a word, and behind every settings button as a link. From a table it opens in a tab of its own | An "i" would have to be explained. Nobody should lose their hand over it |
| It says how often a perfect player is behind: almost half the time after 100 hands, and after 10,000 still one time in four at the best tables, and more than one in three with six decks | The numbers are the most honest warning there is. The first version only had the best tables, and a reviewer noticed |
| "It's a skill to enjoy, and no way to pay the rent" | One plain sentence instead of a legal text |
| Outside the United States it names Gambling Therapy | It's the only one we read about that says it's for people anywhere, and free |
| It doesn't say who made the game, only where its code is | The rest is the owner's to write. **Worth a look** |

**Telling the truth in Free Play**

| Call | Why |
|---|---|
| Free Play says that insurance and four other plays go by the count there, beside the results and at the play advice | Earl teaches never to insure and always to hit 16 against a 10, and Free Play marked both wrong without a word. A reviewer who came from Hot Springs found it. What's right there hasn't changed |
| The play advice says "stand from true 0", where it said "stand from 0" | There are two counts on the table, and it means the true one. There's no room for more |
| Wherever the true count is explained, it says that it's rounded down | "−5 divided by 4" is −1.25, and most people would say −1. It was marked wrong, and only then explained |
| A new table says beforehand what stays at the last one: "You start with $2,500, and the $4,875 at your last table stays there" | New chips at a new table is how it is on purpose. But whoever had won money, or had been told "You keep your chips" at the door, only found out once they'd sat down |
| After a table is over the two buttons are "Another table like this" and "Pick another table", with a line that says the first keeps the chips | They said "Another table" and "Pick another table" |
| In the middle of a hand it no longer says how much is at the table, only that there's a hand going on | Whoever left while the last cards were on their way could read there whether they had won. With everything bet it said "$0" |
| "Back to my table" leads somebody who had walked away to the next table like it, with their chips | It led to the page that says how they had left, and only from there to a table |
| Help that's picked on the setup screen goes along to the table that's waiting, and only something else makes it another table | It was dropped without a word, and changing only the help offered new chips instead of the way back |

**For somebody who sits down for the first time**

| Call | Why |
|---|---|
| The first hand at a table says "Tap a matchstick to bet", and then that there's a Deal. After that hand it's gone | The lessons put every bet down for the player. At the first real table nothing said what to do, and nothing about a chip says that it's a button |
| On a phone, why the play advice says what it says stands below the player's cash: "12 against 2: stand from true +3" | On the advice itself it lay on the button to split, just when the advice was to split |
| A button that turns up under a mouse that isn't moving stays silent, and after a click on a chip Enter deals | Whoever clicked "Sit down" read "Take your bet back." instead of how to begin. And Enter, which is written on "Deal", put down another chip |
| Where every card has to be called, the lesson names the one that's meant: "The 6 of hearts" | Two or three lie there by then, and the question stays the same |
| The test before level 1 asks "Know when to hit and when to stand?" and not "Know the chart?" | Nobody has mentioned a chart by then |
| Three of Earl's replies to a wrong answer now fit every wrong answer there is | One said "One bet is plenty" to somebody who had only stood |
| In the smallest windows, 568 by 320, the buttons begin further down, so that none lies on another | "Double" lay on the top of "Hit", and a press there doubled the bet |
| **A wrong play still gets no word at the table, not even in the kitchen. Worth a look** | It's on the report card, hand by hand, and the first 20 hands have the advice beside them. A word at once would teach faster. It would also be a new thing in every level's design, so it's the owner's call |
| In the smallest windows the words on the aids are 8 to 10 pixels high, and betting everything takes many presses, because only two chips fit. **Left alone** | There's no more room there. Phones that small are ten years old, and on every other one it's fine |

**Without a connection, and other dead ends**

| Call | Why |
|---|---|
| When what draws the table can't be fetched, it says that the table didn't load, with a button to try again | It said "This browser can't draw the table", which wasn't so, and there was no way on |
| A browser that can't draw the table is told so, that a newer one might, and has only the way back to the title | "Try again" can never help there. The two are told apart by where it went wrong: while the code was being fetched, or once it began to draw. For a while everything counted as a missing connection |
| `src/table/renderers/open.ts` picks what the table is drawn with, in the order that PixiJS would | PixiJS throws the same kind of error for both of those, and doesn't say which it was |
| A game whose style sheet didn't arrive says "The game didn't load" too, with "Try again" | It showed a line for programmers, and no button |
| Each of these pages leads back to the title too | At a table that hadn't loaded, "Try again" was the only button |
| Trying again without a connection stays on the page and says so | The browser would have put its own error page in its place |
| Once something hasn't loaded, its button on the title leads to the same page again, also when the connection is back, until "Try again" is pressed. **Left alone** | It's one press, and then everything is there. A page that loads itself again could do so forever |
| Those pages say "What's saved is right where you left it" | They promised that nothing is lost, and in a browser that saves nothing that wasn't true |
| The name can be left again, with "Keep my game" for whoever was starting over | Until a name is typed the old game is still there, and nothing said so |
| From the first scene to the first table there's still nothing that leads back to the title. **Left alone** | Closing the page or loading it again is safe at every moment, and a button on every scene would cover the pictures. If players ask for it, it could go beside the mute button |

**Small things that were wrong or could be misunderstood**

| Call | Why |
|---|---|
| Backspace takes a bet back and does nothing else | In some browsers it would also have gone back a page |
| Earl says "So far it didn't matter what you bet" before level 5, where he said "So far you've bet the same every time" | Anybody can bet more at levels 3 and 4, and whoever went broke there had |
| The report card of level 5 says "The night isn't over yet", and not how much is in the coffee can | It gave the surprise away, and the next page then said "Not a word about it until now" |
| The settings say "In Free Play, and later in the Story" for the pit boss | It said "From level 7 on", and nobody can get there yet |
| Doubling an 11 against an ace still isn't mentioned in the lesson. **Left alone** | "Double when that's more than mine" could be read as a no, and in Hot Springs it's a yes. It depends on the town, and saying so takes the lessons of level 1 over the three minutes. The play advice at the table has it right |
| The page with every sound no longer asks to say which one to take out | That was for the owner, and players get there from the About page. It's in development.md |
| The note that this browser isn't saving the game is the first thing to read on every page between two tables, and scrolls with the rest | It lay on top of the page, on the grades or on the first lines, and couldn't be moved out of the way |

**At the bigger tables of levels 3 to 5**

| Call | Why |
|---|---|
| **Levels 4 and 5 take about 24 minutes, and the design says 15 to 20. Worth a look** | With three others at the table a hand takes about 36 seconds, count checks and all. The pace is a setting, and fewer hands would make the grade say less. Play one before anything changes |
| A page that's longer than the window can be scrolled with the keys from the start, and says "More below" where the last thing isn't in sight | On a low desktop window nothing showed that a report card went on |
| Every way to break the page's parts that a player could notice has a test: 42 by hand | Fourteen of them went by at first. They're in the break log |

**How it's tested from here on**

| Call | Why |
|---|---|
| Every browser test runs in WebKit too, in the same two windows, and at the address of the release | Two real problems turned up in the first run. It's twice the tests, in eighteen parts instead of five |
| The browser tests run in Playwright's own image in the pipeline | It has both browsers on it. Fetching WebKit's 150 packages one by one took 18 of the 20 minutes once, on a slow day of the server they come from |
| The accessibility check holds everything it finds, and not only what's serious | It found nothing at all in the end, and the site that will serve the game wants none |
| The first screen is held by its weight, and not by a clock | It's 239 kilobytes, and may be 280. The time was measured by hand, 2.0 seconds, and is in development.md |
| What the released version leaves in a browser is kept whole: the game, Free Play, the settings and the volumes together, at six moments | That's what a later version finds. Each of these has to open for good |

## Orchestrator, after session 12, 2026-12-30

| Call | Why |
|---|---|
| Session 12 was merged before its three repairs, and they came in a pull request of their own | Nothing was wrong with what a player gets, except for one line on the smallest phones. The test that ran out of time was only seen after the merge |
| From now on every new browser test is run a dozen times in each window, several at once, before it's merged | The one for the smallest phones passed for the session and in the pipeline, and failed 2 times in 26. A test like that turns the pipeline red at random |
| **The released game ends after Hot Springs, with a page that says what's next.** Session 14 builds it, and the levels after that stay reachable by their address | The first public version is Hot Springs and Free Play (decision 45). Levels 6 to 9 can be played today, but nobody explains the true count there yet, so whoever got that far would only fail |
| **The orchestrator merges the pull request that puts the game on joshua.win,** once the site's own checks pass | The site says that the owner merges those in person, but that's about Mahjitos. For this game the owner's OK came at the start (decision 65) |
| Nothing on joshua.win links to the game | The site says the same about Mahjitos: a link is the owner's call |

## Repairs after session 12, 2026-12-30

| Call | Why |
|---|---|
| **Every study of the simulator has a test of its own,** with the usual time limit. They were all in one before, with a minute for all of them together | The job that updates the live page failed on that minute, on a slow computer. What's compared is the same, digit for digit. A new study brings its own time along now, instead of using up everybody's |
| Nothing holds the small run as a whole to a minute any more. It takes about that long on a slow computer, and 4 seconds on a fast one | A clock in a test says more about the computer than about the studies |
| In a window narrower than 660, what's said on the setup screen goes above the buttons for somebody with a table to go back to. The choices get a little more room that way, too | Between four buttons there was room for two words in a line, and the last lines were cut off. Smaller letters or fewer words would have cost everybody something |
| The tests hold the taught chart as well as the taught numbers when the tray can be read two ways | Only the numbers were asked about, but the chart had the same gap: standing on two sixes against a 2 at level 8 could have been marked wrong without a test noticing |

## Session 12: Free Play and settings, 2026-12-29

The numbers behind this are in [simulation-results.md](research/simulation-results.md#every-table-in-free-play), from there on down to "Heat in Free Play".

**What's right at a table of the player's own**

| Call | Why |
|---|---|
| **With one deck, bets go by the running count,** 2, 3 and 4 from +1, +2 and +3, as in Hot Springs. With two, four and six they go by the true count, 2, 4 and 8 from +2, +3 and +4 | It's what the Story teaches for each. All 64 sets of rules were played out, 100 million hands each. At 3 to 2 the first raise pays at every one of them |
| **At 6 to 5 the same bets come later:** from a running count of +3, or a true count of +5 | The payout costs about 1.4 points, and a point of the count is worth half of one. With the usual table, the advice would have told people to raise while they're still behind |
| One bet table for all rules with the same decks and payout, so with the best rules a raise would pay a point sooner than it says | The Story does the same on the Strip. A number for each of 64 tables is nothing anybody could learn |
| With one deck, insurance is right from +2 as well as from +3. Standing on 12 against a 3 may wait until +3, on 12 against a 2 until +5, and on 16 against a 10 until +1 | We weighed all five plays at every count. With four and six decks the taught numbers hold. Marking somebody wrong for the better play would be a lie |
| With two decks, standing on 12 against a 2 may wait until +5 where the dealer stands on soft 17 | A reviewer with a simulator of their own found it. The first run of ours was too rough to see it. It shuffles each hand 64 times now instead of 8, and agrees |
| The advice still names the taught play first there, and the other one with it | Nobody should learn other numbers in Free Play than in the Story |
| Nothing about the count-based plays has changed in the Story. In Reno, standing on 12 against a 2 at +3 costs about half a percent of the bet, and it's still what's right there | They're the owner's numbers (decision 57), level 8 teaches them, and +3 is published. It comes up once in about 1,700 hands. No level has one deck together with these plays, or two and a dealer who stands |
| The chart is the same at 6 to 5 | Whoever has a blackjack has nothing to decide, and nobody else is paid by it |
| With one deck only the running count is asked for | It's all that the bets there go by, and all that Hot Springs asks |

**Heat with one deck**

| Call | Why |
|---|---|
| It's fairer now, and said beforehand too: "With one deck, right bets jump often, and that can get you thrown out. A tip or a drink helps" | With two other players, 60 hands end at the door 1 time in 15 by the running count's bets, where it was 1 in 4 by the true count's. With a lever now and then it's never. Two other players is still a bit over the 1 in 20 that session 7 set itself. Whoever stays for 300 hands is almost always thrown out without levers, and more often than not with them, so the words promise nothing. They keep their chips, and another table is one press away |
| A table with the player's own rules gets its room and its pit boss by its decks: Dub at one, Gus at two, Mr. Pruitt at four and six | It has to be somewhere |

**Picking a table**

| Call | Why |
|---|---|
| **The table that's there to begin with:** Las Vegas rules, four decks, two others, $25, medium speed. Card values and the running count are always there, the rest on request, and nobody asks for the count | Any two cards can be doubled there, which is what most people know. A question about the count after the first hand would throw somebody who only wants to play. The count is there to look at, and that's the invitation. **Worth a look** |
| The pit boss watches to begin with | It's one setting for the whole game, and the Story needs it on. It also shows heat to everybody who comes by |
| The smallest bet is $5, $25 or $100, and the player sits down with 100 of them | Enough for an evening, and enough to raise |
| Another table means new chips. Another one like it, after walking away or being thrown out, takes the chips along, and so does what the pit boss knows | Otherwise somebody could walk away from a loss |
| What's bet on a hand that isn't over stays at the table when somebody picks another one. They're asked first | The numbers would be worth nothing if a bad hand could be left behind |
| When the player had nothing left to decide, and only the last cards were on their way, that hand counts the way it ends, and the question says so | Taking the bet from somebody who had already won would be wrong, and they can't know yet |
| 6 to 5 says what it costs over 100 hands at the smallest bet, "and more if you bet more" | It's the least it can cost, and it's a number somebody can picture |
| "When I ask" for an aid that's on request, "Count checks", and "Your results" | Fresh readers took "Ask" for the game asking them, and "numbers" for the count. Four of them read the screen, two before and two after the rewrite. The last two could start in two taps and say what every choice does |
| Under "Pull up a chair" the title now says "The story, with lessons", and under "Free Play" "Any table you like" | With two buttons, nobody could tell which one was the story |
| The way back to the last table comes first, and a new one second, until something else is picked | Most people who come back want to go on |

**The results**

| Call | Why |
|---|---|
| An answer had help if an aid that makes it easier was on the table at any time since the last hand. For the count that's the card values, the running count and the true count. For a bet it's the advice and both counts. For a play it's the advice, and both counts where the count decides | Strict, so that no percentage looks better than it is. Both kinds are shown, so nothing is lost by it |
| Switching an aid off right before answering doesn't undo that | It was there |
| A count that's asked for while the last cards are moving is help with the next bet, and with the check after that hand. **In the Story too** | It's still on the table when the player bets. Until now nothing noticed, so a check could be passed that way with the count in sight |
| A count check that somebody leaves the table on isn't an answer, so it isn't in the results | In the Story it's a way to get out of a level, so the count is asked for first there. Here nothing depends on it |
| Clearing them in the middle of a hand leaves "1 hand" | That hand's money is still to come, and a result without a hand would be a riddle |
| A right count after a hand that was sat out counts here, and doesn't in the Story | There it would be a way to pass. Here leaving it out would only make somebody look worse than they are |
| A visit is one table that was picked, also over several days | It ends when somebody picks another, and not when they close the page |
| They're one sum for all tables, and clearing them clears both columns | Simple was the brief |

**The settings**

| Call | Why |
|---|---|
| Sound, reduce motion, the pit boss, Virgil and the speed of Free Play belong to the player. Decks, rules, help and the count checks belong to a table | [ADR (architecture decision record) 0010](adr/0010-settings-belong-to-the-player.md) |
| **The dealing speed of the Story can't be changed,** and the settings say so at every level. **Worth a look** | It belongs to the level. A slower dealer would make a pass mean less. Somebody who can't follow has Free Play at any speed |
| Whoever had switched the pit boss off in a saved game finds them off, everywhere. After that the game's own word isn't read any more | A saved game stays version 2 that way, and nothing about it changes |
| The table to try things at, `?table`, keeps settings of its own | It's set up by its address, and it's not for players |

**The list of lessons**

| Call | Why |
|---|---|
| It's on the title, for everybody who has a game. It has all lessons of every level up to the one they're at | From there no table is in the way. In the middle of a hand, "Leave, and carry on later" is two taps from it |
| The test before the first lesson isn't in it | It isn't a lesson, and it leads on to level 2 |

## Orchestrator, after session 11, 2026-12-29

| Call | Why |
|---|---|
| Virgil gets a switch in session 12, on by default | Counting while somebody talks is what levels 3 to 5 practice, so he stays on. But some people can't concentrate next to words that keep changing, and the pit boss has a switch too |
| From now on a browser test has to notice its break three times in a row in each window | One of session 11's noticed it only every other time, and three older ones could miss theirs too. Seeing it fail once wasn't proof enough |
| Session 15 decides whether Earl can be in the casino in Reno, and session 18 what going broke on the last night looks like | Both are drafts now. The scene for Reno has him inside, and the last night borrows the ones from the Strip |

## Orchestrator, after session 10, 2026-12-29

| Call | Why |
|---|---|
| Numbers in a lesson that can be worked out get a test, from session 11 on | Of 33 new breaks, five went unnoticed. Four were lessons with a wrong number in them: a sum, a chance, a total to stand on, and what a low card counts. The words are right today, but the next lessons have more numbers |
| Session 12 adds a list of the lessons so far, to take again at any time | Somebody who skips level 1 and then fails level 2 on their plays doesn't get level 1's lessons. This way they're there for everybody, and nobody is made to sit through them |
| Session 11 builds the short scene for going broke | The design asks for one, and no session had it. Level 3 is the first with real money |
| Reno's rule card says outright what can't be doubled any more, and Earl keeps his promise about insurance at level 8 | Both are things that level 1 teaches and a later town changes |
| Two bad habits at once can still pass the skip test now and then. **Accepted** | 5 pairs of 650. A longer test would cost everybody else more than it saves |

## Session 11: levels 3 to 5, 2026-12-29

Every claim in a lesson points to [section 10 of counting-math.md](research/counting-math.md#10-what-the-lessons-say-and-where-its-from).

**The act, and its calendar**

| Call | Why |
|---|---|
| Levels 3, 4 and 5 are on three Saturdays in a row: March 14, 21 and 28 | The story begins in the first week of March, and every table in town shut after the 28th. So there's a week between two levels in Hot Springs, and the page after a level says "a week of play" there and not "weeks". It pays the same. It says what the week brought in, and not that playing well brings that much: with the same bet every time, nobody wins that much in a week by counting |
| **After level 5 the money comes from Earl's coffee can.** The last night comes first, then four days, then that page, then Reno | Nobody could play for weeks after the town had shut. Earl has put some of it by every night, and it was never in the club, so nobody there could take it |
| The last night never says that the player won. Dub has noticed how they bet: up a little, down a little, like a clock | It comes for everybody who passes, and somebody who passes may have lost. Betting by the count is what passing takes, so that's always true |
| They leave the player every dollar, and Earl says so. "Dub likes to say it's an honest house" | Nobody should have to wonder where their money went |
| Before level 4 the player counts down a whole deck and knows what the last card is | It's the design's "you last a whole deck", and it's real: a deck comes to zero, so the count says what's left |
| The radio says what the hotels will do, and not why | "Too many winners" was in the first version, and no source has them saying it |
| Whose idea it was to shut the casinos stays open. "Nobody can agree on whose idea it was" | The sources don't agree either |
| Earl gives the five lessons at his own table, before going out. For the two about bets he has borrowed some chips | He says "I" and "my face-down card", and he doesn't deal at the club. The first two come before the scene at the club for the same reason |

**The rule card**

| Call | Why |
|---|---|
| One rule at a time on a printed card, six in all, each with why it matters, and then two hands to try | A list of rules is what people skip. Two short sentences at the most go for this too |
| It says outright that the club plays by the same rules as Earl. What's new is real money, somebody else at the table, and cards that don't wait for a tap | That's how it is, and a made-up difference would be a lie |
| The first hand to try is one that the player loses, because the dealer has to hit a soft 17 | It's the rule that costs the player something, and this is what it looks like |
| From level 3 on, all the rules are on top behind the settings button, in sight at once on a phone. **On the smallest phones, 568 by 320, the last ones take a scroll** | There's no free corner for a button of their own. At levels 7 and 8 the pit boss's four buttons fill the left side |
| In the list for Reno and Las Vegas the rules are right already. Their cards, with what's new there, are for sessions 15 and 17 | It's made from the rules that the engine plays by |

**Virgil, who deals and talks**

| Call | Why |
|---|---|
| He says something in about six hands of ten, and right after he shuffles. It stays until the next hand begins, or until the count is asked for | Often enough to be in the way, and nobody has to hurry to read it. If it came back after the verdict, it would look like a word about the answer |
| Not a word about cards, bets, hands or the count, or about whether anything was right | It could be taken for a hint |
| A screen reader says his line last, after the cards | Nobody should have to sit through a joke to hear what they were dealt |
| No numbers on the first night, and more from level 4 on | Somebody who counts for the first time with real money has enough to do. After that it's practice for the stranger with the drink at level 7 |
| He can't be switched off. **Worth a look** in session 12's settings | Counting while somebody talks is what these levels practice. The pit boss has a switch, so he could have one too |

**Going broke**

| Call | Why |
|---|---|
| A scene the first time in a try, two lines the second time, one the third, and then those two in turn | It can happen a lot to somebody who bets everything. The long one is six presses, and it can be skipped |
| Earl says that the count hasn't moved. If the dealer has just shuffled, he says that it's back to zero | To somebody who bets everything, that's one time in ten at least. Two reviewers found him telling the player to keep a count that was over |
| After the scene, presses in the same place or with the same keys do nothing until they stop. Anything else works at once | One tap too many bet the money that Earl had just lent. The first repair closed the table for half a second, and somebody who presses a bit slower than that still bet it all |
| Afterward the table says what was lent and what's owed, until the next hand | Whoever skips the scene has to know too |
| In Reno, Earl is in the casino. In Las Vegas he's out on the street | He's been shut out of Las Vegas. The draft for level 6 has him in the casino in Reno, and session 15 has the last word on that |
| No new field in what's saved | Where the player is in the scene fits into a place that nothing else uses at the table, so games from versions 1 and 2 need no upgrade |

**The lessons**

| Call | Why |
|---|---|
| Two for level 3 (two at a time, a whole hand), one for level 4 (to the shuffle), two for level 5 (why bet more, how much) | One idea each |
| "Cancel" and not "cross out the pairs" | The first fresh reader took "pairs" for two cards of the same rank, and crossed out two tens |
| In a lesson only the bet from the table is right. At the table itself, anything from twice the smallest bet is right at a good count, as before | It's the table that's being taught. Too much gets an answer of its own |
| The amount is "about $2 on average" for every $100, at plus 3 and at minus 3, and about $6 per 100 hands at this table | Both are from the game's own simulator. $6 isn't much, and it's better to hear that here than at a real table |
| A wrong count puts what it counts on every card, and the number strip stays where it was | It shows how to get there, and not the answer |
| Every number in a lesson is worked out again by a test, and changed by one to see whether it's noticed. One text can't be worked out, and [development.md](development.md#writing-a-lesson) says what else a test can't see | The box asked for the first half. The second half is what proves it |

**The rest**

| Call | Why |
|---|---|
| The browser tests run in four parts, and a last job compares them with the list of all tests | No part can tell that another one left something out |
| A robot plays the middle of each level in the test of the whole act, in the player's own saved game. The page plays the lessons, the scenes, and the last hands of every level | Every hand of four levels would take the pipeline far too long |

## Session 10: levels 1 and 2, 2026-12-29

Every claim in a lesson points to [section 10 of counting-math.md](research/counting-math.md#10-what-the-lessons-say-and-where-its-from).

**The test that skips level 1**

| Call | Why |
|---|---|
| Twelve hands, one answer to each, and it takes about a minute. The player can say "Teach me" instead | A beginner shouldn't have to guess twelve times to get to the first lesson |
| Ten right of twelve pass, if no more than one of the six about hitting and standing is wrong | Hitting and standing is most of the game. At first ten right was enough, and somebody who never hits a 12 to 16 got eleven. They'd have failed level 2 ninety-nine times in a hundred. A second reviewer then found somebody who only won't hit against a ten, so two of the six are against a ten |
| **Let through:** two habits at once, such as taking insurance and never hitting a 16. Of 650 such pairs that were tried, 5 passed and then failed level 2 more often than not | Four of the five take insurance, and there's one hand about that |
| **How often it lets somebody through:** whoever guesses passes 1 time in 2,500. Somebody who only knows "hit below 17" gets six right, always. Whoever knows the chart and slips on 1 hand in 20 passes 96 times in 100, and on 1 in 10, 84 times | The last two are about as hard as level 2 is for the same people |
| Every hand has the same answer in all the published charts, also in those for Europe, where the dealer takes the second card later | At first two hands didn't, and somebody who knew that chart well got nine |
| Nothing is said about an answer until the end, and Earl's remarks are the same for a right and a wrong one | Otherwise it's a lesson, and a bad start for whoever gets the first one wrong |
| Whoever fails gets only the lessons they need, going by what they got wrong. After failing the level, all of them | "We'll work on doubling" has to be followed by doubling |
| It can be taken again by starting a new game. **Accepted** | It isn't an exam. Whoever does that only skips what they'd need |
| A player who skipped level 1 and then fails level 2 on their plays gets the play advice back, and not the lessons of level 1. **Worth a look** | The report card names every wrong play. It should be rare, now that the test asks for more |

**The lessons**

| Call | Why |
|---|---|
| Five short ones for level 1 (hit or stand, doubling, aces, splitting, insurance) and two for level 2 (low and high, the count) | One idea at a time. Aces got one of their own, because "soft" was the first thing that readers stumbled over |
| Under 45 seconds each, and 3 minutes for a level, for somebody who reads 200 words a minute | That's slow, on purpose. Two sentences at the most, and 14 words in each, are checked for every text |
| They teach fewer rules than the chart has. Where charts disagree, or it depends on doubling after a split, the lesson says nothing. Some rarer hands are left out only to keep it short | Somebody who does exactly what the lessons say, and nothing else, gets more than 98% of the plays right. The level asks for 90% |
| 10 and 11 are one rule: double when the dealer shows less. A 10 just hits against an ace, and 11 against an ace isn't mentioned | The two ranges in the chart were the first thing that a reader forgot. 11 against an ace depends on the town |
| A wrong answer costs nothing, says why, and leaves the hand there to try again | It's a lesson |
| One hand is played right and lost | "Do that a thousand times, and you're way ahead" is what the whole game is about, and no reader had seen that a right play can lose |
| Insurance is "never", and "If that ever changes, I'll tell you" | Level 8 does |
| Before another try at a level there are only the lessons, each with a button to skip it, and no scenes | Nobody wants to see a scene twice |
| A scene of six lines before level 2, about the engineer's talk | The story needs it there, and no other session would write it. Nobody real is named |

**The kitchen**

| Call | Why |
|---|---|
| A table that's played for matchsticks has a checked oilcloth, a cigar box for the discards, a box of matches where the rack of chips would be, a cup of coffee, an ashtray, and a coffee ring for the bets | It's the kitchen from the scenes, seen from above. Everything has the same place as on felt, so nothing has to be learned twice |
| Matchsticks are matchsticks: single ones, five with a rubber band, and boxes of 25, 100 and more | A box says how many are in it. Half a matchstick, from a blackjack on an odd bet, is a broken one |

**The rest**

| Call | Why |
|---|---|
| The plain address opens the title, whatever else is in it. The table to try things at is `?table`, and `?story=6` still begins at a level | An old link with something odd in it should open the game |
| `?lesson` lists the lessons, and each can be opened by itself. `&straight` leaves out what comes before a level | For whoever writes the next ones |
| Every piece of text in the code is read by the check on words that give the player a gender, and there's a short list of exceptions with who each is about | A list of texts to check would have to be kept up. This way a new text is checked on the day it's written |
| The proof runs in five parts in the pipeline, dealt out by how big a file is and how many tests get to it. A sixth job gives the verdict | All of the core code takes 13 minutes that way, at the slowest. A part can't tell whether a test is any good, so only the last job may pass |
| What's saved is version 2 now, and a game from before this session still opens | The rule was that only a release needs a new version. But the test version has been public since session 8, and a game saved there would have crashed at the first lesson |
| A test may take 30 seconds in the proof too, as it may everywhere else | It was 5, and on a busy computer one test of the chance of going broke took longer. Then nothing gets proved at all |
| The simulator has a new study, of what each card's leaving is worth | The published tables are for six decks, or don't say. The lesson is about one |

## Orchestrator, after session 8, 2026-12-29

| Call | Why |
|---|---|
| The rule for walking away stands as session 8 made it: a shoe that's left in the middle only counts for what went wrong in it | It's stricter than what was asked for, but the gentler rule left a bigger hole than the one it closed. With seven ways of going from table to table tried again separately, none beats staying put |
| Session 10 splits the proof in the pipeline into parts | It took 23 of 30 minutes. A proof that runs out of time looks like a failed one |
| Free Play has to say what happens to a table that's closed, one way or the other | The Story now keeps everything, so people will expect it there too |
| Before level 7, the player is told that the decks left are asked for, and what leaving a table costs | Neither can be guessed, and both can fail a level |

## Session 8: levels, money and saving, 2026-12-28

The numbers come from [simulation-results.md](research/simulation-results.md#players-who-are-missing-a-skill).

**Still the owner's to decide.** Each is as it was, and each is one line to change:

| Question | Where |
|---|---|
| Does level 9 let one wrong count through? Now it doesn't | `wrongCountsLetThrough` of level 9, in `src/progress/levels.ts` |
| Which bet table from level 6? Now it's 1, 2, 4, 8 | `TRUE_COUNT_BETS` in `src/counting/bets.ts` |

**What it takes to pass**

| Call | Why |
|---|---|
| On top of the three grades there's a line for what the level teaches: raising at a good count from level 5, the true count from level 6, the decks left at level 7, and the plays only the count gets right from level 8. At least one has to have come up, and at least half have to be right | The owner's pass marks alone let a player who never divides pass level 6 more than half the time, and the chart alone passes level 9 nearly half the time. With the lines it's never, or once in 1,000 tries for the chart. It's one rule, so there's one thing to explain |
| Level 5 has a line too, for raising | Only levels 6 to 9 had to have one. Never raising passed level 5 once in 20 tries, and betting is all it teaches |
| A level goes on until each line has come up | Otherwise somebody could pass, or fail, because it never did. Before level 8 it's hardly ever a wait. In levels 8 and 9, one try in 10 takes about 110 hands and one in 20 about 135. **Worth a look:** letting them end sooner would let some through without the skill |
| But never for more than 240 hands. Then whatever still hasn't come up isn't needed | A second reviewer was stuck at level 7. With the pit boss at the table all night the dealer shuffles early, so it's never late in the shoe |
| The decks left have two lines at level 7, early and late in the shoe. It asks for them there after every other hand, on top of the other checks | A true count within 1 is right at that level. So somebody who never looks at the tray, says one and a half every time and divides by it passed more than nine times in ten. In between, both one and one and a half are right, so those answers show nothing. It's what the level teaches, and with fewer of them guessing passed one time in three. The level isn't longer for it: there's less to wait for |
| The count-based plays have a second line at levels 8 and 9, for all but standing on 16 against a 10 | That one is most of what the count changes. Somebody who always stands there, whatever the count, passed four times in ten |
| A bet isn't graded when the player has less than two of the smallest | It's right at every count, so tipping down to one bet would have been a way to pass on bets |
| **Let through:** guessing passes about 1 try in 10: which of two numbers of decks at level 7, or whether to stand on 16 against a 10 at levels 8 and 9. **Worth a look:** "more than half right" on every line would halve that, and is one sign to change in `isShown`. It would also fail 3 to 5 more in 100 good players who slip on one new play in 10 | There are only a few such answers in a level, and at least half is the rule for all of them |
| **Also let through:** somebody who knows the right play for 16 against a 10 at every count, and no other. Somebody who can say how many decks are left but always divides by the same number, 1 try in 10 at level 8 and 3 in 10 at level 9. | The first does go by the count, with the play that matters most. The second has most of the skill |
| Insurance is graded as a play | Level 1 teaches it, and it's one of the five plays that depend on the count |
| A grade is rounded down on the card | 89.6% isn't 90%, and the card shouldn't say it is and then fail |

**Aids**

| Call | Why |
|---|---|
| Asking costs as much as a wrong answer, in the grade that the aid helps with | One rule, easy to remember. Used now and then it's affordable, and used all the time it fails |
| On a skill line, an answer that was asked for isn't right. A look at the true count before the hand counts as asking too | Otherwise somebody who can't divide could ask at the right moments and pass level 7 |
| "Always, then request" is always for 20 hands, whether they counted or not. An aid that comes back after a failed level is there like that too | Half of an early level. If it came back for good, anybody could pass by failing once and then doing what it says |
| While such an aid is still there, answers don't count on the skill lines | They'd only show that the player can read |
| What came back stays until the level is passed, even if the next try fails on something else | Losing it again would send people back and forth between two grades |
| Play advice that comes back in level 8 or 9 is for every hand, not only for the new plays | Somebody who fails on plays may be getting the chart wrong |

**Leaving in the middle of a level**

| Call | Why |
|---|---|
| Walking away and being thrown out both lead to another table. The hands, the grades and the cash come along, and so do the heat and the hands until the next count check | A level is passed on skill, so it doesn't matter at how many tables |
| **But a shoe that's left in the middle only counts for what went wrong in it.** Its hands and right answers are taken back, whether the player walks or is thrown out | The first cards of a shoe are easy to count. Somebody who loses the count one time in three, once more than 25 cards are out, passed level 7 in 6 tries of 60. By playing one hand each at table after table it was 49 of 60, or all of them by doing it from the start. Now it's 1 in 60, less than by staying, because leaving can only cost. The button to walk away already says "You lose this shoe" |
| A count check after a hand that was sat out, or on walking away, can only cost. A wrong answer counts and a right one doesn't | The same player passed level 7 every time by sitting out one hand at each of 60 tables. No hand was played, so the level never ended in the meantime |
| The price: leaving costs a player who does everything right the hands since the last shuffle, two or three in Reno and about five in Las Vegas. One who leaves every shoe as soon as the count is bad needs about 160 hands instead of 60 | The heat is there to make that a bad idea. They still pass every time |
| The count is asked for first, as it is before a shuffle. Not if it has just been asked, and not before the first card | Somebody who has lost the count would otherwise get up and start with a new shoe |
| Being thrown out doesn't count as leaving in a hurry, and settles half of the times the player has. This changes what session 7 decided: leaving and being thrown out aren't worth the same any more | Somebody who had left six tables early was thrown out of every one after that within three hands, for good, however they played. Starting the level over didn't help |
| If enough has been graded, leaving is the end of the level | Otherwise a player could go from table to table until a failing grade was a passing one |
| A hand that's sat out isn't one of the level's hands, so the level takes one hand longer | It's the only fair way, and the dealer limits it |
| An early shuffle is like any other: the count is asked for, and the level can end there | The dealer's reasons aren't the player's fault |
| A level's own dealing speed, aids and count checks can't be changed in the settings. The pit boss can be switched off, and stays off | The speed is part of what level 9 asks for |
| "Waits between hands" at level 3 and "dealer leads" at level 4 look the same for now | No level deals before the player has bet, so all of them wait there |

**Money**

| Call | Why |
|---|---|
| The player starts with $200 of their own, and it stays in their pocket until level 3 | It's what level 3 asks for, and nobody should begin in debt |
| Whatever a player is short of the minimum cash is a loan from Earl, on every new try | Decision 48 gives them the minimum cash. As a loan it never undoes a loss. Whoever has more keeps it |
| Going broke is having less than the smallest bet. Earl then lends 40 smallest bets, and the level goes on | "Small", and still five of the biggest bets in the table. It's never more than the level asks for |
| Somebody who goes broke when enough has been graded gets their report card, and no loan | Nobody should have to borrow for a level that's over |
| Starting a level over in the middle of a hand loses the bet on it | Otherwise it would be a way to take a bet back |
| Matchsticks: 200 for everyone, 2 at the least, and as many as it takes. They're drawn as chips for now, without a dollar sign | A blackjack then pays three. Session 10 can draw them |
| The heat comes along to the next level in the same town. In another town nobody has heard of the player | Two levels in a row are in Reno |

**The chance of going broke**

| Call | Why |
|---|---|
| It's the chance of having less than the smallest bet before the level's least number of hands is over, with the money the player sat down with, betting as they did | "Going broke in the long run" is certain for anyone who doesn't count, so it says nothing. This can be pictured, and it can be checked |
| It's worked out, not played out, and it's within 2 points of the simulator on average. A single evening's card is within 6 points on 9 evenings of 10 | A phone can't play thousands of evenings. "Less than 1%" is all it says when it's rare |
| Not there for matchsticks | Nobody goes broke on those |

**Saving**

| Call | Why |
|---|---|
| Everything is saved after everything that happens, and what's still to come is settled when a game begins | [ADR (architecture decision record) 0009](adr/0009-a-saved-game-holds-what-comes-next.md) |
| A game that's opened in a second tab stops in the first, which offers to take it back | Otherwise a lost bet could be undone in the other tab |
| When the browser can't save, the page says so before the level and at the table, and the game goes on as long as the page is open. **Accepted:** an older save may still be there then, and opening the page again goes back to it | There's nothing to write with. It only happens with full or blocked storage |
| A damaged save isn't repaired: the title says so, and the player starts again. One from a newer version is left alone, and asks for the page to be reloaded | A repaired amount could be any amount |
| Starting over asks first, and the old game is only gone once there's a new name | It's hours of play |
| Trying out a single level has a saved game of its own | The owner can look at level 8 without losing the real one |

**The page for now**

| Call | Why |
|---|---|
| The game is at `?story`, and `?story=6` begins at level 6 with the cash that takes | Levels 1 to 5 have no lessons or scenes yet. The plain address stays the table to try things at |
| It has the title and the name from session 9, and a plain page before each level: what it takes, what help there is, and the money | The lessons and scenes go before that page |

## Orchestrator, after sessions 7 and 13, 2026-12-28

| Call | Why |
|---|---|
| Heat stays in for now, and the owner judges it | It works, it never touches a grade, and it can be switched off. Whether it's fun isn't something a session can say |
| Being thrown out, or walking away, can't be used to get out of a count check or a failing grade. Session 8 decides how | Both end a hand without the check that would have come. At a table that's fine, and in a level it would be a way around it |
| Until session 10 the plain address stays the table to try things at, and the levels get one of their own | Levels 1 to 5 have no lessons or scenes before then |
| Before the first release, breaks are made in the code around the table too, and not only in the core | Session 7 tried it. It found more than a dozen gaps that nobody had thought of |

## Session 7: heat, 2026-12-28

Every number comes from [simulation-results.md](research/simulation-results.md#heat), where what counts as good was written down before the first run. What to try when judging whether it's fun is in [heat-notes.md](heat-notes.md).

**What makes the casino suspicious**

| Call | Why |
|---|---|
| A jump is a bet more than twice the last one, and only upward | "More than one step" is the design's, and every step of the bet table is a doubling. Going by the table itself left two gaps: 1, 3, 7, 15 would be one step each, and from 8 to 800 none at all. This is also easier to say. Going down is what anybody does after a shuffle |
| Every jump counts a little more than the one before it at the same table | Repeating is what gives a counter away. It's also what keeps the two apart: a bet table followed exactly jumps about 5 times in 60 hands, and somebody who jumps on purpose 30 times |
| Winning is noticed from 15 bets ahead, after 15 hands. It brings the pit boss closer, and never to the table | Winning is what a right player does. It may make the rest more tense, but it can't get anybody thrown out by itself |
| After two hands sat out, the dealer wants to see three bets for each before the next one, and the button says so | Otherwise the best way to play would be to sit out every bad count. At first a third hand made the pit boss suspicious instead. Reviewers showed that this could be gotten around, and that a button that promised to cool things could then get somebody thrown out. **It replaces the eighth line of what counts as good**, which was about a player who sits out every bad count. Nobody can now |
| Leaving in a hurry is held against the player from the second time on, at the next table: right after a shuffle, or before ten hands. A longer stay makes up for half of one. The first time only gets a word of warning, and a shuffle that the pit boss asked for doesn't count | The design says "always leaving right after a shuffle". A reviewer found that leaving every bad shoe early was worth more than twice as much as the bet table, and never noticed |
| The first bet at a table is never a jump | There's nothing to compare it with. In level 9 the player sits down at a hot table with a big bet, and that's the whole trick |
| Heat has no chance in it. Only what the stranger says is drawn, from a source of its own | The same bets always get the same answer, so it can be learned |

**What the pit boss does**

| Call | Why |
|---|---|
| One stage in a hand is the most, and a phone call takes three hands, or two from the second time on | Nobody is thrown out without having seen it coming, and there's always a moment to do something |
| Thrown out only once the hand is over and paid. The count isn't asked for then | They keep their cash, so it has to be all of it |
| From the third stage the dealer shuffles once half as many cards are out as usual, after the count check and before anybody bets | Decision 55. A bet that's down is never touched, so it's always dealt from the shoe it was made for |
| Gus is the pit boss in Reno, Dub in Hot Springs and Mr. Pruitt in Las Vegas, each with words of their own | They're the ones in the scenes. Dub and Mr. Pruitt had no picture with a phone, so the table puts one to their ear |
| There's a line of words beside the picture | It says why he came closer, and it's what a screen reader says. It has no number and never says "heat". On the phone it says that small bets won't help now, because a reviewer bet small and was thrown out all the same. Before the last hand it names what still helps, and during it says that it's the last |
| Someone who follows the bet advice to the letter is told about their jumps too | It's what the heat is about: the count jumps by itself, and doubling is just as right. The end says so, and so should the lesson in session 16 |
| The pit boss has a small picture, at the bottom left on a phone and the bottom right on a desktop. Far away, turned to us, half length, close behind the edge of the table, and in front of a window with blinds | Each is another kind of shot, so they can be told apart in gray and without comparing sizes |

**The levers**

| Call | Why |
|---|---|
| A tip is one smallest bet | It's what hurts a little at every table, from $5 to $10,000 |
| Drinks and hands sat out wear off with repeating too, not only tips | With one lever that never wears out, nobody would ever be thrown out |
| All four only work between hands | It's one more thing to look at while deciding on a play |
| Each one gets the pit boss off the phone the first time | Whatever a player tries has to help |
| Walking away takes half of the heat to the next table, and so does being thrown out: "Welcome back." A table without a hand played there changes nothing | Without that, walking away after every shuffle would be free, and being thrown out cheaper than walking |
| A hand sat out holds up a phone call, and the last warning names only what still helps | Levers wear off. Nobody should be told to do something that doesn't work |
| A drink brings a stranger who says two things in each of the next four hands, mostly numbers. They have nothing to do with the count | The design wants chatter as the price. Numbers are what makes it one |
| A tip that would leave less than a bet isn't possible | It would end the visit by itself |

**The page for now**

| Call | Why |
|---|---|
| Heat is on when the page opens, except for a level below 7. It's off in the settings with "Pit boss" | The owner wants to judge it |
| Switching it off and on again leaves the heat as it was | Otherwise that would be the best lever of all |
| On a phone the name of the game makes room for the levers. On a desktop it moves up | There's no other room for a left thumb |
| The next table keeps everything the player has set at the last one: the pit boss, the aids, the count checks and the dealing speed. A level's own checks stay that level's | Somebody who has switched the pit boss off doesn't want him back |
| The settings don't fit on a phone, so "Done" stays in sight, and "More below: sound" is at the bottom edge until the end has been seen. One tap goes there | The volumes were below the edge, with nothing to say so. Making everything smaller would have cost the buttons their size |

**Heat and sound together**

| Call | Why |
|---|---|
| A tip sounds like any other chip that the player puts down | A chip without a sound would seem not to have been taken. It's always the same one, whatever the tip, the count or the cards |
| New chips are silent, for the player and for the others | The player's come right after losing everything, and that moment is better quiet. The others' would be a sound that nothing on the table explains |
| The pit boss has no sound: no steps, no phone | People play without sound, so it could only repeat the picture. The owner can ask for one |
| Sitting down at the next table, the dealer is heard putting one card aside | The first table opens before the first tap, so it's silent. Here the sound is on already, and that's what the dealer is doing |

## Session 13: sound, 2026-12-28

Nobody has heard any of this yet. It was chosen by its description and measured, so everything here waits for a pair of ears. The page at `?sounds` plays each recording by itself, and taking one out is one line.

**What's heard**

| Call | Why |
|---|---|
| **Cards:** a swipe out of a dealer's shoe when one leaves, a drop onto other cards when it lands, a flick when the face-down card turns, two riffles for a shuffle. **Chips:** one clay chip onto another for a bet, a handful for a payout. Each has three to six recordings, and never the same one twice in a row | Real cards and chips, and never a machine repeating itself |
| **Earl's kitchen** is an old fridge and a faint clock. **The club** is a few people murmuring, and ice in a glass. **Reno** is a crowd, with the wheels and levers of an antique slot machine behind it. **A table on the Strip** is eighty people in a big room. **Calloway's** is a large, hushed room. Behind the club and out on the Strip it's a summer night in Alabama with distant traffic, and the drive out of town is a car | Each says where we are, and Reno's machines have wheels and not beeps |
| **The jazz** is one double bass in the kitchen and one piano everywhere else: a swing in the club, by a pianist from Arkansas, and slow improvisations from Reno on. Nobody plays in a band | They're sparse, and each is by one person who made it up and plays it. With more people it was never clear who had said yes. The slow ones lean toward classical music |
| Old Hollywood recordings of casinos were replaced after a review, and so were three albums of jazz and a concert | They're marked as free, but nothing showed that whoever said so owned them. If it's unclear, it's left out |
| A tune plays once, then the band rests for 50 seconds. The first one waits three seconds | Music that never stops is hard to count by |
| Rooms and music are made to sound further away. At the usual volumes a card landing is 8 to 17 decibels louder than both together, and one sliding 8 to 11 | When in doubt, less |
| A black picture in a scene is silent | It's where the beating happens. The quiet says more |
| The title and the drive out of town have the kitchen's tune | It ends where it began |

**What isn't**

| Call | Why |
|---|---|
| The dealer looking for blackjack is silent, winning sounds like losing, and a count check has no sound at all | Sound gives nothing away, and never says it first |
| Buttons don't click | Only what's on the table makes a noise |
| No modern café, bar or casino | Music might be playing in the background, and that has owners |

**How it's set**

| Call | Why |
|---|---|
| Mute is under the settings button, in the top right corner of the table, and Q on a keyboard. In a scene it's in the top left | It has to be one tap away. M was taken |
| To make room for it on a phone, the advice plate and the Double and Split buttons got a bit less high. They're still 57 pixels at the usual size, and 44 on the smallest phones | There was no other free corner. A split hand reaches into the one beside the settings |
| Opening the settings quiets everything, and moving a volume lets that one be heard for a moment | Otherwise nobody could hear what they're setting |
| Volumes go from 0 to 10 and start at 7. They and mute are remembered apart from the saved game, and hold for every tab the game is open in | There's room to go up, and starting over doesn't bring the sound back |
| Somebody who has muted the game doesn't download any of the sound | It's 3.6 MB that they don't want |
| The settings have a link, "Who made these sounds", to the page at `?sounds` | The licenses want the credit where people can find it, and the About page comes later |
| ShareAlike licenses aren't allowed by the check | They'd ask something of the whole game. That takes a decision first |
| Sites that ask automated visitors to stay away were left alone, even where the sounds were free. That's Freesound, OpenGameArt, Kenney and BigSoundBank. Freesound's sounds came from collections that its own university gives to everybody | It's their site |

## Orchestrator, after sessions 6 and 9, 2026-12-28

| Call | Why |
|---|---|
| Session 13, sound, runs beside session 7 instead of waiting for 12 | All it needs is the table and the scenes, and both are there. It works in a folder of its own |
| The screens in `src/ui/` may use the story and the sound | Something has to join the levels, the scenes and the sound, and the pit boss at the table should look like the one in the scenes. The story and the sound still can't use the screens |
| True counts get a line of their own on the report card from level 6: at least one asked for, and at least half of them right | It's what session 6 found would stop a player who never divides, and it keeps nobody back who does. The owner's pass marks stay as they are. Session 8 builds it |
| Reloading the page can't be used to get out of a count check | Otherwise it's the easiest way to pass |
| Lessons, rule cards and whatever the dealer says go through the same check for gendering the player as the scenes | The owner's rule covers the whole game, and the check only read the scenes |

## Session 6: controls and count checks, 2026-12-28

**Count checks**

| Call | Why |
|---|---|
| A replay starts from the last time the player gave the right running count, or was shown it. If that hasn't happened since the shuffle, it starts there | The slip can only be in the cards after that, and 10 to 30 cards are easier to follow than a whole shoe. A right true count or number of decks left doesn't count for this, because either can come from a wrong running count |
| In levels 6 and 7 the true count is asked for after every hand where dividing changes the answer, on top of the level's other checks | That's only about 1 hand in 24. On the ordinary schedule it was almost never asked, and a player who never divides passed 98% of the time. Now it's 55%. **Session 8 has to do the rest:** a line of its own for true counts, at least one asked for and half of them right. Then it's 0%, in [simulation-results.md](research/simulation-results.md). The owner's pass marks stay as they are |
| From level 8 only the ordinary checks ask for the true count. Where dividing changes the answer, half of them do, and the other half ask for the running count | A reviewer noticed that the question gave the answer away. When it was always the true count there, being asked for the running count meant 0 or −1 nine times in ten at four decks. Now it's 1 in 4, against 1 in 7 after any hand. That being asked for the true count means the count isn't near 0 can't be helped, because there's nothing to divide at 0 |
| Up to level 5 the checks come exactly as often as the design says. From level 6 they're at random: "1 hand in 4" means the next one comes after 1 to 7 hands | Decision 18 wants random moments later. Pure chance would sometimes leave out a whole shoe |
| From level 7, one ordinary check in three asks for the decks left. Never before a shuffle | Before a shuffle a player should find out whether the whole shoe went right |
| A wrong number of decks left gets no replay, only how much is in the tray | The cards don't explain it |
| The discard tray stays in sight during a check | Judging it is part of the question |
| The numbers to choose from always reach every possible answer, and are always the same | A shorter strip would say something about the answer |
| A right answer goes away by itself after 1.3 seconds. A wrong one waits for the player | After every hand, one more tap would be tiring |

**Aids**

| Call | Why |
|---|---|
| An aid on request stays until the player's next move, and costs one request | A look that ends with the next card would be gone in 0.6 seconds. Asking twice for the same thing costs nothing more |
| In level 8 the button for play advice is there for every hand, and says "This one goes by the chart" where the count doesn't matter | A button that only appears for the count-based plays would give away for free which hands those are |
| Where two answers are right, advice names both | It would be odd to advise one and then accept the other without a word |
| Card values are small plates under the suit, blue for +1, gray for 0 and orange for −1, with the number on them. When another player's split hands get very long, only the newest card has one | There's no other room on a phone. These colors can be told apart by nearly everyone |
| Totals now wait until the card has landed. Before, a new one faded in while the card was still turning | A total mustn't give a card away either |

**Controls**

| Call | Why |
|---|---|
| On the phone, Hit is in the corner and Stand beside it, with Double and Split above | The two that are used most are the biggest and nearest |
| Three chips on the phone and four on desktop, from the biggest one that isn't more than the smallest bet. A chip that's worth more than what's left bets everything | That covers every bet in both bet tables in at most four taps, and a player who's short of cash can always bet right |
| "Same bet" puts down the last bet, and a second press deals | Quick to repeat, but the player still sees the bet before the cards |
| On desktop, Y and N answer about insurance, V, C, X and A ask for the aids, and M opens the settings. T, W, O and K are left for the heat levers | The design only named H, S, D, P and the number keys |
| After a bet by keyboard, the focus is on the group of plays and not on one of them. Holding Enter down does nothing more | So that pressing it once too often never plays a hand |
| A tap on a play or on insurance doesn't count when it's one of a quick run in one place that began on another button. It says so, and after a second it counts anyway. The buttons after a check wait 0.4 seconds | Double comes where Deal was on a phone, and Stand where Next was. Someone tapping for one more card would otherwise double or stand. Pressing Hit again and again always works |
| Enter doesn't answer a count check until something has been typed. For 0, the player types 0 | Someone pressing Enter for the next card would otherwise answer 0 without having seen the question |
| The narrowest phones, under about 640 pixels, get two chips instead of three | Three that are big enough for a thumb don't fit |
| There's no button to skip ahead. A tap on the table lands the card that's in the air, and that's all | Skipping would sweep up cards that the player still has to count |
| The table stands still while a phone is upright or the settings are open | Cards that land unseen can't be counted |
| A screen reader hears everything since the player's last move in one go, then what they have to decide, and how the hand came out before the cards are cleared away. At the slowest pace it's card by card. Suits are left out | A card every 0.6 seconds is too fast to read one by one, and suits don't matter |

**The page for now**

| Call | Why |
|---|---|
| Anyone who opens it sits down in Reno: two decks, a $25 smallest bet, $2,000, two other players, and a count check after every other hand. It's judged as in Free Play | It's the smallest table where all five aids have something to say |
| The settings have the pace, each aid and how often the count is asked for. They aren't saved | Enough to try everything until the levels and Free Play set them |
| A player who runs out gets $2,000 more | Money rules come in session 8 |
| The other players always bet the same: one, one, two and four times the smallest bet | They don't count, and nothing depends on it |

## Session 9: story scenes and art kit, 2026-12-28

**How it looks**

| Call | Why |
|---|---|
| People are flat black shapes with a crisp rim of light, one bright color and a few folds, like a film poster of the time. Every place has a palette of its own: amber in Earl's kitchen, cold green behind the club, coral and green inside it, red in Reno, violet and neon on the Strip, gold at Calloway's | It's what the design asks for, it stays sharp at any size, and a player knows the town before reading a word |
| **Earl** is thin and stooped, in a green eyeshade at home and a flat cap in town. **Lorraine** has big hair that flips out, and a hand on her hip. **Calloway** is huge, with a coat over his shoulders like a cape, a mane of silver hair and a cigar. **Dub** is round, with a hat too small for him and his thumbs in his suspenders. **Gus** is very tall, in a cowboy hat, with a mustache like a broom. **Mr. Pruitt** is small, narrow and straight, with thick square glasses | The design says who they are and not what they look like. Each has a shape nobody else has, so they can be told apart all in black |
| No white grins on black faces, and no hooked noses or drooping brims on anybody | In flat black they turn into old racist and antisemitic caricatures. Fresh reviewers caught Earl and Gus, and both were redrawn until they passed |
| The seventh outline is the dealer. The big man who works for Dub and a waitress are in the kit too | The list of characters has six names. Scenes at a table need a dealer, and the beating needs somebody big |
| Nobody in a crowd has their back to us, and the chair at Earl's table is empty | Anyone seen from behind would look like the player, who is never shown |
| Anybody who sits gets a blackjack table in front of them, without the writer asking for it | Without one they look cut off at the waist |
| Dub's club wears resort clothes and nobody there wears a suit. The Strip and Calloway's wear suits and cocktail dresses. Reno has ranch hands. Tourists are everywhere | Decision 21 |
| Calloway's sign is on the Strip from the start | Players should see where they're going |

**How it plays**

| Call | Why |
|---|---|
| Lines appear at once, with a short fade, and never letter by letter | People read at their own speed, and a screen reader needs the whole line |
| A press does nothing for the first 0.42 seconds of a line, and for 0.75 seconds when replies come up | A double tap is quicker than that, so its second half never skips a line or picks a reply |
| When there's a question, the keyboard waits beside the replies and not on the first one. Number keys, or arrows and Enter, pick one | Somebody pressing Enter to read on would otherwise answer without meaning to |
| The Skip button skips at once. Escape has to be pressed twice | A retry should be quick, but Escape is also what people press to leave a full screen, and a skipped scene is gone. Session 8 can offer scenes again from a menu |
| What the player answered isn't handed to anybody when the scene ends, and neither is whether it was skipped | Then nothing later can depend on it, even by mistake |
| Something a person does during one line, such as laughing, ends with that line | Otherwise a reply could change the pictures after it |
| Lines are at most 120 letters, with the name counted as 20, and replies 48 | It's what fits under the picture on a small phone |
| On a phone the picture fills the screen, the words lie over the bottom of it and the button is under the right thumb. On a desktop the picture is letterboxed like a film, with the script under it in columns | Two layouts, neither a resized copy |
| Scenes, the title and the name also ask for a phone held upright to be turned | Same rule as at the table |

**The name**

| Call | Why |
|---|---|
| Almost anything goes: any language, numbers, emoji, punctuation. Characters that can't be seen, or that turn the text around them backward, are taken out | It's their name. Only a name that shows nothing is refused |
| No more than four accents stay on one letter | A pile of them covers the lines above. Marks that belong to one language, such as Burmese, aren't touched |
| A chain that a computer calls one letter, such as three hundred emoji joined up, counts as what it's made of | It would run off the screen |
| A very wide name makes its line smaller, down to 11 pixels, before anything is cut off | Twenty of the widest letters there are would fill half the screen. Ordinary names never shrink anything |
| Someone called "Mr. Smith" can be. The check is over our words, not the player's | |

**The check over the script**

| Call | Why |
|---|---|
| It takes every "he", "she", "man", "sir" and so on to be about the player, unless the line says who it's about | A word list can't tell who "she" is. This way a mistake is caught and a right line costs one more word |
| "Sir", "miss" and the like need more than that: the line has to say who hears it | "She likes you, miss" is about Lorraine, and still tells the player who they are |
| It runs when a scene is read, as well as in the tests, and nothing else can make a scene that plays | Later sessions can't forget it |
| "Honey", "sweetheart", "kid", "friend" and "pal" are allowed | They were said to everybody |

**The three scenes**

| Call | Why |
|---|---|
| They're drafts: the opening for session 10, the last night in Hot Springs for 11, and meeting Lorraine for 15. Those sessions have the last word | They were written to prove the kit, and they use every part of it |
| The beating is a fist, two words and a black screen | About PG-13, and the player is never shown, so they can't be shown getting hit |
| The radio says the hotels will limit splitting and doubling | It's what [1960s-setting.md](research/1960s-setting.md) says they announced on April 1, 1964 |
| Calloway told Earl to cheat a schoolteacher from Tulsa, and Earl had dealt for 31 years | The design says "a customer" and "decades" |
| Lorraine and the player haven't met for four years, and she brings up policemen first | It hints at the job that went wrong without explaining it |
| The story has an address of its own, `?scene`, with a list of everything | Until session 8 joins it to the levels, the plain address stays the game |

## Orchestrator, after sessions 4 and 5, 2026-12-28

| Call | Why |
|---|---|
| Nobody passes level 6 or 7 without dividing, either. It joins never raising the bet and playing the chart alone in session 8's checklist | Every true count can be wrong and the player still passes about 98% of the time, because those questions are rare |
| A card is counted when it lands on the screen, never when it leaves the shoe | The game knows every card before the player sees it. A count that moves early gives the card away |
| Session 9, the story scenes, may run beside 6, 7 or 8 | It has a folder of its own, and it saves a night. It shows its work at a separate address until the levels join it to the table |
| How thick a deck looks in the tray gets a source before session 16 teaches players to judge it | It comes from general knowledge for now |

## Session 5: the table, 2026-12-28

**How the table looks**

| Call | Why |
|---|---|
| The discard tray is on the players' left and the shoe on their right. The mockup had the tray on the right | That's where they are at a real table, because the dealer deals from the left hand's side. Players should learn to look in the right place |
| The other players' cards lean toward the dealer, the other way from the mockup | Someone at the end of a table faces the dealer, so the top of their cards does too |
| Ranks are very big, in two corners, with fewer decorations between them | Casinos deal "jumbo index" cards for the same reason. Every rank can be read on a phone, even with a hand split to four |
| Cards of a split hand lie in a column, each lower than the last, and a hand that isn't split lies in a row | It's what lets four hands of several cards fit on a phone. Real dealers split sideways and lay the cards at a slant |
| Every hand shows its total, and so does the dealer once the face-down card is turned over. A soft hand shows both, such as 7/17, until its player stands | It isn't one of the five aids. Adding up isn't what the game teaches, and other computer blackjack does the same. Easy to make an aid if the owner disagrees |
| Every bet is written out beside its chips, and a doubled one as `2 × $260`. Once a hand is settled, that becomes what it won or lost | Chips can't be counted reliably at phone size |
| A bet never moves once it's down. What's added to it and what it wins go to either side, or on top after a split | That's how it's done at a real table, and it keeps clear whose chips are whose |
| Busted hands stay on the table, darker, until the round is over. A real dealer takes them away at once | The cards still have to be counted, and a learner needs time for that |
| Four and six decks come out of a box. One and two lie on the felt where the dealer picks them up | One and two decks are dealt by hand. A box for one deck would look wrong |
| The felt says the table's own rules: what blackjack pays, and what the dealer does with a soft 17 | As on real felt, and a small help on arriving in a town |
| Chips are white for $1, red for $5, green for $25, black for $100, purple for $500, then gold, brown, blue and yellow up to $100,000. Silver coins make up part of a dollar | The usual American colors as far as they go. The last casino needs bigger ones |
| The typefaces are Besley and Barlow Condensed, both free to share and served by the game | Georgia, from the mockup, isn't on Android or Linux. Credits are in [font-credits.md](font-credits.md) |

**The discard tray**

| Call | Why |
|---|---|
| A deck is 0.245 times as high as a card is wide, at every number of decks, so the pile looks as it would in a casino | A real deck is about 15.5 millimeters thick and a card 63 wide. This comes from measuring cards, not from our research, so check it before a lesson says it |
| The tray for six decks is drawn from a little farther away, so everything in it is smaller | A full pile has to fit, and the shape stays true. One deck is about 16 pixels high on a phone with one, two or four decks, and 12 with six |
| The cards in the tray are drawn wider than the dealer's cards | The tray is tipped toward the players, so it's closer. At the same width, half a deck would be only 6 pixels on a phone |
| No marks for each deck on the tray | Real trays have none, and judging it is the skill. The lesson in session 16 can add some for a while |

**How it moves**

| Call | Why |
|---|---|
| Cards and chips move one at a time, except when the table is cleared: then it's one hand after another | It's how a dealer deals, and it keeps the count and the screen together |
| Full speed is a card every 0.6 seconds, and the others take 1.35, 1.8 and 2.6 times as long. Only the pauses get much longer | The design only fixes full speed. Cards that crawl look odd |
| At the slowest pace, each card, the first bet that's settled and clearing the table wait for a tap. Bets and chips don't | One tap for every chip would be tiring |
| Results stay for 1.3 seconds at full speed before the cards are cleared | Any less, and nobody can see who won |
| With reduce motion, everything takes as long as before but fades | The count has to be kept at the same pace |

**The page for now**

| Call | Why |
|---|---|
| The page plays by itself: five seats that follow the chart, with bets at random, and a choice of pace and decks | There's something to watch and judge before session 6 brings the controls |
| Any table can be opened by its address, with chosen cards, and it stays that way | Tests, screenshots and bug reports need it. It gives nothing away: there's no game to cheat at |
| The phone's layout is used in any window less than 520 pixels high or wide | It's the height that's missing on a phone held sideways |

## Session 4: simulator and the game's numbers, 2026-12-28

Every number here comes from [simulation-results.md](research/simulation-results.md).

**Bets**

| Call | Why |
|---|---|
| The four-step bet table from decision 30 stays: 1, then 2 at +2, 4 at +3 and 8 at +4. **Worth a look:** 2, 4, 6, 8, 10 from +2 is slightly better | Six others were tried at four decks. That one goes broke just as often and wins $5 more per 100 hands at level 9, and $4 more at level 6. It needs 9% fewer hands until skill beats luck at four decks, and 22% fewer in Reno. The bar for a change was 10% at four decks. The four steps reach their top bet at +4 instead of +6, so there's less to keep track of. The others that win more also go broke more often. The rule for choosing was written down before the first run, and leans toward the owner's table on purpose |
| The level 5 table from decision 56 stays too | It wins $6.70 more per 100 hands than flat bets |
| On the last night, Earl's advice is to bet 16 at a true count of +5 or higher | By the bet table alone, four tries in ten last more than 200 hands. With this the middle try takes 90 instead of 159, and it still reaches the money 73% of the time instead of 76%. It's a line in a scene, not an aid or a rule. All of decision 48's amounts stay |
| The last night has no minimum number of hands to grade. It ends when the money's there, and whatever was played is graded | A level needs at least 30 graded bets, but 1 night in 11 is over sooner, and with Earl's advice 1 in 6. A perfect player would win the money and still have to go on, and could lose it again. The grades still stop gamblers: someone who bets 8 at every count gets the money 69% of the time and never passed in 40,000 nights |

**The table**

| Call | Why |
|---|---|
| The cut card stays after 55% of one deck, and 75% of six | One deck then gives 5.5 rounds to a player alone and 3 to a table of three. That's close to the usual "Rule of 6", players plus rounds make six, in [counting-math.md](research/counting-math.md) |

**Money**

| Call | Why |
|---|---|
| The minimum cash for each level stays as drafted | A careful player goes broke in about 1 visit in 360 at level 6, and never did in 100,000 visits to any other level |
| A montage pays the step from this level's minimum to the next one's for a bare pass, and twice that for top grades. In between it goes by how far each grade is from its pass mark to 100%, averaged | Easy to say on a report card, and it follows the owner's amounts. After level 6 that's $3,000 to $6,000 |
| If that isn't enough to reach the next minimum, the montage makes up the difference | Decision 47 says a pass always reaches it, and a bad night can cost $1,000 at level 6 |
| Everyone sits down on the last night with exactly $750,000. Whatever they had above $200,000 is added to what they leave with | Decision 48 fixes both amounts, and a player with top grades arrives with about $400,000 |

**The simulator**

| Call | Why |
|---|---|
| A margin of error is two standard errors, so the truth is inside it 19 times out of 20 | The usual choice, and stricter than the one in earlier sessions' quick runs |
| "Typical length" means the middle try, and the average is reported beside it | A few very long tries pull the average up. With Earl's advice both are between 30 and 200 hands. By the bet table alone only the middle try is |
| On a simulated report card, an insurance answer counts as a play | It's one of the five count-based plays. Session 8 decides it for the real one |
| The simulator's player misses each card with the same chance, and everyone else at the table plays the chart for the smallest bet | Simple enough to explain. Real mistakes come in clumps |

## Orchestrator, after session 3, 2026-12-28

| Call | Why |
|---|---|
| The true count is asked for only when dividing by the decks left changes the answer | In Reno about one deck is usually left, so the running count is nearly the true count. Asked at random, a player who never divides is right about 97% of the time |
| Levels 6 to 9 ask for something on top of the owner's pass marks: bets that were raised at good counts, and count-based plays that were made. Session 8 works out what | Most counts are bad ones, so a player who never raises is right about 81% of the time, and the mark is 85%. In a short level, luck is enough to pass |
| Sessions 4 and 5 run at the same time | Neither needs the other, and they work in different folders |

## Session 3: counting, strategy and grading, 2026-12-27

**Judging the count**

| Call | Why |
|---|---|
| Decks left means the cards still in the shoe. The dealer's face-down card has been dealt, so it isn't left, and it isn't counted until it's turned over | It's what the glossary says: decks left to deal. One card changes the answer by a fiftieth of a deck |
| The game reads decks left to the nearest half deck. Exactly halfway goes to the higher one, and less than half a deck is read as half | Two published sources use the nearest half deck, and the owner ruled out anything finer |
| When the real amount is within an eighth of a deck of halfway between two marks, both readings are right, and so is everything that follows from either | Nobody can tell 1.2 decks from 1.3 by eye. An eighth of a deck is 6 cards, and it's a judgment, not a published number |
| In the middle of a round, decks left can be judged from the shoe or from the discard tray | Most players use the tray, which doesn't have this round's cards yet. With a full table that's about a quarter of a deck |
| With half a deck or more left, the true count worked out from the exact number of cards is always right too | The truth shouldn't be marked wrong. With less than half a deck left, the exact number would need a finer reading than the game ever asks for |
| Through level 7, whole decks and half decks are both right, for bets too. From level 8 it's half decks only | The design accepts whole decks first and half decks later |
| A true count through level 7 is right if it's within 1 of the game's own, or if it follows from a fair reading in whole decks | Within 1 alone would mark one in five good readings in whole decks wrong. Adding 1 on top of those readings let a player pass without dividing at all |

**Plays**

| Call | Why |
|---|---|
| "Either answer" means the chart the game teaches, or the published chart for exactly that number of decks and that dealer. Nothing else | It covers every disagreement in our research, and only where it's real. In Reno that's one hand, a pair of 6s against a 2. In Las Vegas it's three, and in Hot Springs 13 |
| Free Play with one or two decks and a dealer who stands on soft 17 has its own published charts too | Our research didn't list them. They're now in section 3 |
| Two decks, dealer stands on soft 17, soft 18 against an ace: hit and stand are both right | The source's chart says to hit, and its text says to stand |
| Doubling on 10 or 11 only, but also after a split, splits the same pairs as ordinary doubling after a split | The second source has a chart for this mix, and that's what it shows |
| A double that isn't allowed becomes a hit, but soft 18 and 19 stand. A pair that can't be split is played as its total, and two aces are hit | This is what the published charts say to do |
| The five count-based numbers are the same at every number of decks | They're the owner's (decision 57), and the published ones for six decks. With one or two decks the exact points are a little different. Insurance is worth taking earlier, at about +1.4 and +2.4. With 16 against a 10 at exactly 0, hitting is a little better for two cards and standing for three or more, and over all of them it's a tie. Using one set cost about 2% of the win rate at one deck and nothing measurable at two |
| Count-based plays are for a hard total of any number of cards. A pair of 8s against a 10 is split first, and only stands if it can't be split | The published numbers are for the total. Splitting 8s isn't on the list, so it doesn't change |
| Insurance goes by the count alone, even for a player holding a blackjack | It's a bet on the dealer's card. The player's own cards are already in the count |
| A player who can't pay for insurance is right to turn it down | It's the only answer they have |
| Before level 8, a play that only the count makes right is graded wrong, and so is any insurance | It hasn't been taught yet, and the chart is what's being graded |

**Bets**

| Call | Why |
|---|---|
| At a good count, a player who can't afford twice the smallest bet has to bet everything they have, in whole dollars | They can't do more than that, so it's right |
| At a good count, anything between the smallest bet and twice that is wrong | The design says at least twice |
| When a shuffle is due, the next bet is graded by a count of 0 | It's dealt from a new shoe, so the old count means nothing |
| Sitting a round out isn't graded | It's a way to cool the heat, not a bet |
| A bet is on the highest step of the bet table that it reaches | Heat needs this to tell how far a bet jumped |

## Orchestrator, after session 2, 2026-12-27

| Call | Why |
|---|---|
| Sitting out a hand isn't offered when nobody else has a bet | A dealer doesn't deal to an empty table. It only comes up in Free Play, with heat on and no other players |
| A saved game also keeps the count and the cards since the shuffle | The table alone doesn't know what the player has already seen |
| Core code and money get independent reviewers, and screens and story get lighter checks | Mistakes in the odds are invisible to a player. The owner agreed to this split |

## Session 2: blackjack engine, 2026-12-27

The documents don't settle these. Each is what's usual at an American table, and all three towns share it unless it says otherwise.

| Call | Why |
|---|---|
| The dealer's first card is face up and the second is face down. With an ace or a ten showing, the dealer checks for blackjack before anyone plays | The usual American way. Nobody loses a doubled or split bet to a blackjack |
| One card is burned after every full shuffle, without being shown. Shuffling the discard tray in the middle of a round burns none | Our research describes burning for the period |
| Any two cards worth ten can be split, such as a king and a 10 | The usual rule. The chart never does it, but the player may |
| A hand that reaches 21 is finished without asking | No sensible choice is left, and it keeps the pace up |
| After a split, the first hand gets its second card and is played out before the other hand gets one | How a dealer does it, and it sets the order the cards are counted in |
| A bust hand loses at once and a blackjack is paid on its turn, before the dealer plays | As at a real table |
| Insurance costs exactly half the bet. "Even money" isn't a separate question | Insuring a blackjack comes to the same thing when blackjack pays 3 to 2 |
| A double is for exactly the first bet, not less | One less thing to explain. It only matters to a player who's short of cash |
| Bets are whole dollars | Every payout then comes out to an exact cent, 6 to 5 included |
| The cut card sits after 55% of one deck, which is 29 cards. Six decks use 75%, like four | "A bit over half" needed a number, and six decks had none. Session 4 can change both |
| When the cut card comes out, the round is finished and then the dealer shuffles | The usual rule |
| If one deck runs out in the middle of a round, the dealer shuffles the discard tray to finish it. The count then starts from the cards still on the table | As at a real table. With five players it happens about once in 50,000 rounds, by a quick simulation |
| Players sit down and leave between rounds only | Keeps a round simple. Nothing planned needs more |
| Core code can't read the clock, rename `Math` or use `globalThis`, and lint enforces it | Any of them could bring chance in by a side door. The orchestrator's review found the gap |
| The lint tests may take 30 seconds instead of 5 | One took 5.2 seconds on GitHub's slower machine and failed the pipeline by chance. What they check hasn't changed |

## Orchestrator, after session 1, 2026-12-27

| Call | Why |
|---|---|
| Session 1 merged with one box open, the live address, which was checked right after | GitHub Pages only publishes from `main`, so nothing could be there before the merge |
| `main` has no protection rule on GitHub | It would also block the plan updates that go straight to `main`. The orchestrator's own rule is what stops a red merge |
| Session 14 also tests in WebKit | iPhones use it, and the phone comes first. Everything until then is tested in Chromium |
| Sessions 2 and 8 gained a build line each, and sessions 14 and 19 name the full proof command | Things session 1 found out that later sessions need |

## Session 1: project skeleton, 2026-12-27

| Call | Why |
|---|---|
| A test that only crashes doesn't count as catching a break | A break in shared setup crashes every test near it, even empty ones. Details are in [ADR (architecture decision record) 0004](adr/0004-a-crash-is-not-a-catch.md) |
| Every test outside the core needs a break log entry, not only browser tests, and `npm run check` enforces it | The rule is that a test that has never failed doesn't count. This makes it impossible to forget |
| Code that no test covers is listed by `npm run prove`, but doesn't fail it | The agreed rule judges tests, not coverage |
| Core code can't use any package at all | Keeps it free of browser code, and quick to simulate |
| The phone window in browser tests is a phone-sized touch window in Chromium, not Safari | One browser keeps the pipeline quick. An iPhone uses a different one, so a check there is worth adding before the first release |
| TypeScript 6, although 7 is out | The lint tool doesn't support 7 yet |
| Screenshots are shown in pull requests but not kept in the repository | Nineteen sessions of images would make it slow to download |
| The page shows the game's name and says there's nothing to play yet | A blank page looks broken to anyone who finds the address |

## Planning, 2026-12-27

| Call | Why |
|---|---|
| Cash minimums for each level between the agreed town amounts | The owner set the amounts per town. These fill the steps, and session 4 tests them |
| How many other players sit at each level | Starts empty and fills to four by level 9, following "very basic to start, then more players" |
| Which aid fades at which level | Applies the agreed three steps to the agreed lesson order |
| How often count checks happen | Applies "every hand early, random later" |
| Level 1 isn't graded on count | Counting starts at level 2 |
| A true count within 1 is right until level 8 | People can only judge decks roughly at first |
| At a good count, a right bet is at least twice the smallest bet | Turns "raised at a good count" into something the game can check |
| Doubling after a split: yes in Hot Springs and Las Vegas, no in Reno | Often allowed on the Strip. Nothing was found for the other two |
| Why Earl hates Calloway: fired and blacklisted for refusing to cheat a customer | Gives the grudge a cause. The owner asked for a grudge about how he was treated |
| Pit boss names: Dub Hensley, Gus Lindqvist, Mr. Pruitt | One per town was agreed, without names |
| Calloway's man who set up the player and Lorraine is Mr. Pruitt | Uses the existing cast |
| Heat starts in Reno at level 7 instead of Las Vegas | The agreed lesson order puts managing heat in level 7, which is Reno |
| GitHub Pages is also hidden from search engines | Matches how joshua.win treats the game |
