# Game design

What gets built, in one place. It gathers [decisions.md](decisions.md) into the detail a building session needs. Words follow [GLOSSARY.md](../GLOSSARY.md). If this file and `decisions.md` disagree, `decisions.md` wins.

Values marked **(start)** are starting points that the simulator or play may change. Values marked **(draft)** were filled in during planning without the owner, and are listed in [decisions-log.md](decisions-log.md) for a veto.

## The game in short

It's March 1964. Earl Tackett, a retired dealer with a grudge, teaches you to count cards at his kitchen table. You learn in Hot Springs, sharpen up in Reno, and take on Royce Calloway's casino in Las Vegas. Each level removes some of your help, until you're counting four decks at full speed with nothing on screen but the cards.

It's for anyone who knows how to play blackjack. No knowledge of counting or basic strategy is assumed.

## Levels

| Level | Place | Decks | New skill | Seats filled besides you (draft) | Pace |
|---|---|---|---|---|---|
| 1 | Earl's kitchen table | 1 | Basic strategy, including splitting, doubling and insurance | 0 | Waits for a tap |
| 2 | Earl's kitchen table | 1 | What each card is worth | 0 | Waits for a tap |
| 3 | Hot Springs club | 1 | Running count through a hand | 1 | Slow, waits between hands |
| 4 | Hot Springs club | 1 | Running count through the deck | 2 | Slow, dealer leads |
| 5 | Hot Springs club | 1 | Betting with the count | 2 | Slow, dealer leads |
| 6 | Reno casino | 2 | True count | 2 | Medium |
| 7 | Reno casino | 2 | Judging decks left, and managing heat | 3 | Brisk |
| 8 | Reno casino | 2 | Plays that change with the count | 3 | Brisk |
| 9 | Las Vegas Strip | 4 | Full speed, distractions, and joining the partner's table | 4 | Full |
| 10 | Calloway's casino | 4 | Finale | 4 | Full |

Full speed is a card about every 0.6 seconds during the deal (start).

**The pace in the table is where a level begins.** Every third right count in a row makes the dealer one speed faster: slow, medium, brisk, full. A wrong one ends the streak and takes one speed back. It's never slower than the level's own pace and never faster than full, and at levels 1 and 2, where every card waits for a tap, nothing changes. It begins again with every try. Somebody who asked for the running count and then gives it neither adds to the streak nor ends it. The player is told each time, and can keep the dealer at the level's own speed in the settings.

**A deck against the clock** comes before level 4, and from the title at any time, also without a saved game. The player turns over 51 cards at their own speed. The count is asked for twice at moments nobody knows, somewhere from the 14th card to the 22nd and from the 30th to the 38th, and once more before the last card. The clock stands still for all three. A wrong count shows the cards again, and the deck goes on from the right one. The best time is the fastest deck with every count right. It belongs to the browser: a new game leaves it alone, and only a better one replaces it. There's no other limit, and nobody needs a time or a right count to go on with the Story. If the page is hidden or the phone turned while the clock runs, that deck is put away and there's a new one.

**Length:** 15 to 20 minutes per level, about 40 hands at levels 1 to 5, and again at 7 and 8, and 60 at levels 6 and 9 (start). A level ends at a shuffle once enough has been graded: at least 10 count checks, or 20 at level 8, 40 plays and, where bets are graded, 30 bets. From level 5 it also goes on until each of its skill lines has come up, but never for more than 240 hands. At levels 7 and 8 it doesn't wait for that once a grade isn't good enough, because the player has to try again whatever comes of it. In level 9, one try in 10 takes about 110 hands, and one in 20 about 135.

**Why levels 7 and 8 have 40 hands:** with three others at the table a hand takes the dealer 18 seconds at full speed, and the player about 9 more. Sixty of them were 28 to 33 minutes, measured at real speed, and waiting for one of the plays of level 8 to come up made it 50 for one try in ten. Forty are 19 to 20 and a half on the real page, and 19 in the middle of 300 tries.

**A shoe that's picked, at levels 7 and 8:** when something on the level's list of skills hasn't come up after 12 hands, one of the shoes after that is picked for it. Which one is left to chance, so nobody knows. It's shuffled like any other until the skill comes up in it. One that's picked for a count-based play also has two hands in it where a count-based play would be wrong, so always standing, or always insuring, fails on the plays. A question that's still missing by then is asked at one of the first chances. The player is told beforehand. Nearly every try ends after 42 to 45 hands that way.

**Another table in the middle of a level:** walking away or being thrown out doesn't end it. The hands, the grades and the cash come along, and so does what the pit boss knows. The count is asked for first, as before a shuffle. **A shoe that the player leaves in the middle only counts for what went wrong in it.** Its hands have to be played again, and so does whatever they got right. The beginning of a shoe is the easy part, so otherwise somebody who loses a long count could pass by playing a hand each at a lot of tables. If enough has been graded by then, that's the end of the level.

## A word at once

At levels 1 to 3 a wrong play is answered right away: what was right, and why, in two short sentences at the most. "16 against a 7: hit. A 7 doesn't bust often, so a hard hand hits until it has 17."

- **It comes once the play has been graded,** and only where it was wrong by the taught chart and by the one for exactly these rules. It goes by the cards that were on the table, so it gives nothing away.
- **Earl says it at his own table.** At the club he has never met the player, so there it's what he would say, and Virgil is quiet for as long as it's there.
- **It holds nothing up,** and it's gone with the cards of that hand, before the count is asked for.
- **From level 4 on** plays wait for the report card, because there the count is the lesson. The test before level 1 and the one before Reno never say which hand was wrong.

## Aids

Each aid goes from **always** shown, to shown on **request** at a cost to the grade, to **gone**. Failing a level brings back the aid tied to the failed grade for the retry.

- **Asking costs as much as a wrong answer**, in the grade the aid helps with: counts for the first three, bets, or plays.
- **"Always, then request"** means always for the first 20 hands of a try, and for the first 12 at levels 7 and 8, which grade as much in fewer hands.
- **An aid that comes back** is there like that too: always for 20 hands, or 12 at levels 7 and 8, then on request, until the level is passed. A failed count brings back the running count, a failed line for the true count or the decks left the true count, bets or raising the bet advice, and plays of any kind the play advice.

| Level | Card values | Running count | True count | Bet advice | Play advice |
|---|---|---|---|---|---|
| 1 | Not yet | Not yet | Not yet | Not yet | Always, then request |
| 2 | Always | Always | Not yet | Not yet | Request |
| 3 | Always | Always, then request | Not yet | Not yet | Request |
| 4 | Request | Request | Not yet | Not yet | Gone |
| 5 | Gone | Request | Not yet | Always | Gone |
| 6 | Gone | Gone | Always, with the decks left | Always, with the new table | Gone |
| 7 | Gone | Gone | Request | Request | Gone |
| 8 | Gone | Gone | Gone | Gone | Always for the five count-based plays, then request |
| 9 and 10 | Gone | Gone | Gone | Gone | Gone |

This table is a draft built from the agreed three-step rule.

**The decks left at level 6:** the lesson before it teaches dividing by them, and judging them comes at level 7. So for that one level the table says how many there are, under the true count: "1½ decks left". They go away with it whenever a count is asked for.

## Count checks

- **How often (start):** after every hand in levels 2 to 4; every other hand in level 5; about 1 hand in 3 in level 6, 1 in 4 in level 7, every other one in level 8, and 1 in 5 from level 9. There's always one at the shuffle from level 4 on.
- **What's asked:** the running count. From level 6, sometimes the true count, and only when dividing by the decks left changes the answer. In levels 6 and 7 that's rare, so it's asked after every hand where it does, on top of the others. From level 8, about one check in three asks for the decks left instead. Level 7 teaches that, so there it's asked on top of the others, after three in five of the hands early or late in the shoe. In between, one deck and one and a half are both right, so the same answer every time would do.
- **Why level 8 asks so often:** its mark is 95%, and of fewer than 20 counts that would be every one of them. It asks about 25 times, as often as level 7 does with the decks left on top, and it doesn't end before there have been 20. So one wrong count never fails level 8 by itself, and two do.
- **When:** between hands, never in the middle of a decision.
- **Input:** a number strip to flick or tap on the phone, typed digits on desktop. It always starts at 0 and all aids are hidden while it's open.
- **Wrong answers:** the cards since the player last had the count right replay one at a time with the count beside each, so they see where it slipped.
- **A streak:** from the second right count in a row on, the game says how many it's been, with a chip that grows, and a chip can be heard too. When it ends, nothing is said about it.

## Grades and passing

| Levels | Count checks right | Bets right | Plays right |
|---|---|---|---|
| 1 | Not graded | Not graded | 90% |
| 2 and 3 | 80% | Not graded | 90% |
| 4 | 90% | Not graded | 95% |
| 5 and 6 | 90% | 85% | 95% |
| 7 | 92% | 92% | 95% |
| 8 to 10 | 95% | 95% | 98% |

- **Level 7 asks for 92%** of its counts and of its bets, where level 6 asks for 90 and 85 (draft). It has fewer hands than it had at first, so chance decides more. With 90% a player who misses one card in a hundred would have passed more often than before, and with 85% so would one who raises the bet through one whole shoe and hopes that the count was good.
- **A count check that doesn't follow a bet,** after sitting out or on walking away, can only cost: a wrong answer counts, and a right one doesn't. Otherwise somebody could sit out a hand at one table after another and collect right answers.
- **A right count** is exact for the running count. A true count within 1 is right through level 7, and exact by the game's rounding after that (draft).
- **A right bet** at a bad count is the smallest bet. At a good count it's at least twice the smallest bet, with no upper limit. In level 5, a good count is a running count of +1 or more. From level 6, it's a true count of +2 or more. With less than twice the smallest bet left, a bet isn't graded: there's nothing to choose.
- **A right play** follows the chart. From level 8 it follows the five count-based plays where they apply. Where a town's rules or the number of decks change the best play, either answer is right.
- **Insurance** is graded as a play.
- **The report card** shows the three grades, the skill lines, the hands that went wrong, and the chance of going broke betting that way: with the money the player sat down with, over the least number of hands the level has.

**Skill lines** come on top of the three grades, so that nobody passes without what the level teaches:

| Skill line | Levels | What counts |
|---|---|---|
| Raising the bet at a good count | From 5 | Bets where only a raise was right |
| The true count | From 6 | Count checks that ask for it, which is only where dividing matters |
| The decks left, early in the shoe | 7 | Where one deck would be wrong |
| The decks left, late in the shoe | 7 | Where one and a half would be wrong |
| Plays where the count overrules the chart | From 8 | Count-based plays and insurance where the chart is wrong |
| Count-based plays other than standing on 16 against a 10 | From 8 | The same without that one, and hitting 16 against a 10 below a true count of 0 |

At least one has to have come up, and at least half of them have to be right. One that hasn't come up in 240 hands isn't needed any more. One the player asked for help with counts as not right. While an aid is there that goes away later in the level, its answers don't count either way. By the three grades alone, a player who never divides passes level 6 more than half the time. With these it's never, in 20,000 tries. Guessing sometimes works: about 1 try in 25 at level 7, 1 in 10 at level 8, and 1 in 8 at level 9. The last two are there because one habit could pass for the skill: saying the same number of decks every time, or always standing on 16. The finale has none.

## The math the lessons teach

Sources and simulations are in [counting-math.md](research/counting-math.md).

**Card values:** 2 to 6 are +1, 7 to 9 are 0, and tens, face cards and aces are −1.

**True count:** running count divided by decks left, rounded down to a whole number. Whole decks are accepted when judging decks is first taught, half decks later, and never anything finer.

**Decks left:** the cards still in the shoe, read to the nearest half deck and never as less than half. The face-down card has been dealt, so it isn't left, and it isn't counted until it's turned over. When the discard tray could fairly be read two ways, both answers are right, and so is any bet or play that follows from either. What counts as fair is in [decisions-log.md](decisions-log.md).

**One basic strategy chart:** the one for four to eight decks where the dealer hits soft 17.

**Bets at level 5**, by running count:

| Running count | Bet |
|---|---|
| 0 or lower | $5 |
| +1 | $10 |
| +2 | $15 |
| +3 or higher | $20 |

**Bets from level 6**, by true count. This table is the bet advice in levels 6 and 7, and then it's gone:

| True count | Bet, in smallest bets |
|---|---|
| +1 or lower | 1 |
| +2 | 2 |
| +3 | 4 |
| +4 or higher | 8 |

**Plays that change with the count**, at level 8:

| Play | True count |
|---|---|
| Take insurance | +3 or higher |
| Stand on 16 against a 10 | 0 or higher |
| Stand on 15 against a 10 | +4 or higher |
| Stand on 12 against a 3 | +2 or higher |
| Stand on 12 against a 2 | +3 or higher |

They're for hard hands of any number of cards, and they use the count at that moment, with the player's own cards in it. A pair of 8s against a 10 is still split.

## Table rules by town

Same everywhere: blackjack pays 3 to 2, insurance is offered, no surrender, pairs split to at most four hands, aces split once and get one card each, and there is no largest bet.

| Town | Decks | Dealt before the shuffle | Dealer on soft 17 | Doubling | Double after a split (draft) |
|---|---|---|---|---|---|
| Hot Springs | 1 | A bit over half | Hits | Any first two cards | Yes |
| Reno | 2 | About 65% | Hits | 10 or 11 only | No |
| Las Vegas | 4 | About 75% | Stands | Any first two cards | Yes |

**On arriving in each town**, the player gets a **rule card**: what changed since the last town, the rules in plain words, why each matters, and one quick hand to try it. It's one rule at a time, each with two short sentences at the most, and it comes only once. From the second town on it has only the rules that are different from the last one's, and one page that says that the rest is the same. The rules stay a tap away at the table, on top behind the settings button.

**Hot Springs plays by the same rules as Earl's kitchen**, and the card says so. What's new there is real money, somebody else at the table, and cards that don't wait for a tap.

**Reno takes something back that level 1 taught.** A 9 and a hand with an ace can't be doubled there. The card says so outright, and what to do instead: take a card, and stand with an ace and a 7. The two hands to try are a 9 against a 5, and an ace and a 7 against a 6.

Cards are dealt face up, with a discard tray tipped toward the player.

## Lessons

Every lesson follows **why, show, try**, for people with very short attention spans:

- One idea at a time, each under 45 seconds, with something to touch within 10 seconds.
- No screen of text longer than two short sentences.
- 2 to 3 minutes in total, skippable on a replay.
- Splitting, doubling and insurance each get their own short lesson, including when to use them. Insurance is "never" until level 8 explains when it becomes right.
- Level 1 opens with a quick test. Passing it skips to level 2.
- Every lesson of the levels so far can be taken again at any time, from the title. That goes for the ones that were skipped too, and nothing in the Story changes by it.
- Earl teaches at his kitchen table, and Lorraine in her motel room in Reno. She's cold about it, and just as clear.

**The true count, before level 6,** is four lessons, just under three minutes together: why to divide, rounding down, the new bets, and both counts at once. The decks left are shown as a picture. Counts that come up in Reno are what's practiced, with half decks too: double both numbers, and 5 over 1½ is 10 over 3. That +9 can mean two different bets is shown with four decks and with two, because in Reno it always gets the biggest.

**Judging the decks left, before level 7,** is two lessons: whole decks first, and then half decks, which is as fine as it ever gets. The tray on the table is the real one, and marks beside it show how high a deck is, until it's asked for. Lorraine has borrowed a tray from a casino. How thick a deck looks is measured, in [counting-math.md](research/counting-math.md#how-thick-a-deck-looks).

**The pit boss, before level 7,** is two lessons at the level's own table, by his own rules: what makes him look up, and then each of the four levers once, while he's on the phone. They say that doubling the last bet is always safe and still right at a good count, so nobody has to follow the bet advice when it jumps. They come last, and aren't there for somebody who has switched him off.

**The plays that go by the count, before level 8,** are four lessons. Each of the five plays gets a hand where the count changes the answer and one where it doesn't. Earl teaches insurance, because he promised at level 1 to say when "never take it" changes. The last lesson has an exact true count, a bet without advice, and a hand where the player works out everything alone. The help there is at the table for the first 20 hands is on the page before the level.

## Beginning in Reno

Safari clears a saved game after a week without a visit, and so does every other browser on an iPhone. Whoever has no saved game can take a test from the title, and begins at level 6 if they pass:

- **Twelve hands by the chart,** the ones before level 1. Ten have to be right, as there.
- **Three decks to count down,** three hands each, with somebody else at the table. Before every hand comes a bet, and after it the count. One of the nine counts may be wrong, and one of the bets. The cards are cleared away before it's asked for. After a wrong count the right one is said, as at a table.
- **No help at all,** and other decks every time, though the twelve hands stay the same. It takes about four minutes, and can be tried as often as anybody likes.

They bring $200, as everybody does at the beginning, and borrow the other $1,800 from Earl, by the rule for starting a level again. It's only offered where there's no saved game that a new one would replace, and that's looked at once more before the game begins.

## Money

| Level | Smallest bet | Minimum cash to enter | Montage pays for a bare pass | Montage pays for top grades |
|---|---|---|---|---|
| 1 and 2 | Matchsticks | None | | |
| 3 | $5 | $200 | $300 | $600 |
| 4 | $5 | $500 | $500 | $1,000 |
| 5 | $5 | $1,000 | $1,000 | $2,000 |
| 6 | $25 | $2,000 | $3,000 | $6,000 |
| 7 | $25 | $5,000 | $5,000 | $10,000 |
| 8 | $25 | $10,000 | $10,000 | $20,000 |
| 9 | $50 | $20,000 | $180,000 | $360,000 |
| 10 | $10,000 | $200,000 | | |

- **At the table**, wins and losses are real and stay with the player.
- **After a pass**, a montage covers weeks of play, and the grades set what it pays. In Hot Springs it's one week, because levels 3, 4 and 5 are on three Saturdays in a row: March 14, 21 and 28. After the last one every table in town is shut, so there it's money that Earl has put by. After level 8 the player has just been shown out of Reno, so those weeks are played up at the lake. A bare pass, with every grade exactly on its line, earns the step from this level's minimum cash to the next one's. Top grades, all at 100%, earn twice that. In between, it goes by how far each grade is from its pass mark to 100%, averaged over the grades that count at that level.
- **A pass always reaches the next minimum.** If a bad night at the table leaves the player short of it, the montage makes up the difference.
- **The player starts with $200 of their own**, which stays in their pocket until level 3.
- **Going broke** means having less than the smallest bet. It brings a short scene and a small stake from Earl, 40 smallest bets, added to what the player owes him. The level goes on from there, at the same table with the same shoe and the same count. The second time in one try it's two lines, the third time one, and so on in turn. In Reno he may be in the casino, as long as he doesn't touch a card, and nobody may see that he knows the player: so the money lies in a newspaper. In Las Vegas it's out on the street, because no casino there lets him in. The player settles up with Earl at the end.
- **Restarting** a level, or trying again after failing it, gives the player its minimum cash. Whatever they were short of is a loan from Earl too, so starting again never undoes a loss. Whoever has more keeps it.
- **Matchsticks** aren't money. Everyone sits down with 200, a blackjack pays three on two, and a box that runs out is filled up for nothing.
- **The Finale** opens with a montage that takes the player from $200,000 to $750,000. Everyone sits down with exactly $750,000, and anything they had above $200,000 is added to what they leave with. The last night is played live for the final $250,000. It can be retried freely, and needs the money and passing grades. It ends as soon as the money's there, and is graded on whatever was played, with no minimum (draft).
- **How to bet on the last night** (draft): Earl tells the player not to stop at 8. At a true count of +5 or higher, bet 16 times the smallest bet. It's advice in a scene, not an aid, and any right bet still counts as right.

**The last night, played out** with the real engine, 40,000 times each. More is in [simulation-results.md](research/simulation-results.md):

| How the player bets | Reaches the money | And passes the grades | Hands it takes, in the middle try |
|---|---|---|---|
| Earl's advice: 2, 4, 8, then 16 at +5 | 73% | 73% | 90 |
| The bet table: 2, 4, then 8 | 76% | 76% | 159 |
| Only ever 2 at a good count | 75% | 75% | 591 |
| Everything they have at a good count | 48% | 48% | 9 |
| The smallest bet always | 71% | 0.2% | 969 |
| 8 at every count, ignoring it | 69% | Never | 20 |

It starts three quarters of the way there, so even ignoring the count works nearly as often. That's why the grades count too.

## Heat

How suspicious the casino is. It starts in level 7, and can be turned off in the settings. Free Play has it at every table, also with one deck. The bets go by the running count there, and they jump often enough to get somebody thrown out sooner or later, so that's said before anybody sits down.

- **It never touches the grades**, and it knows nothing about the count. It sees what anybody in the room could: the bets, the chips, the hands sat out, the shuffles.
- **How it shows:** the pit boss glances over, walks closer, stands at the table, then picks up the phone. They're in a picture of their own beside the table, with a line of words that says the same. There's no number or meter.
- **What it does:** from the third stage the dealer shuffles early, after half as many cards as usual. On the phone the pit boss needs three hands to say it all, or two the second time. After that the player is thrown out for the session and keeps their cash. When they come back, they're remembered, but half of the times they left in a hurry are forgiven.
- **They take one step in a hand at the most**, so every stage can be seen, and there's always a moment to do something.

| What raises it | How much |
|---|---|
| A bet that jumps: more than twice the last one. No step of the bet tables is more than a doubling, so this is more than one step at once | The more the further it jumps, and the more often. It's compared with the last real bet, so a hand sat out in between hides nothing |
| Winning for a long time at one table: 15 bets ahead, after 15 hands | It brings the pit boss closer, and never further than that |
| Always leaving in a hurry: right after a shuffle, or before ten hands | From the second time in a row, at the next table |

**Doubling the bet and no more is always safe**, and still a right bet. A quiet hand cools things a little.

| Lever | What it does | What it costs |
|---|---|---|
| Walk away | Ends the session safely. The next table knows half of it | A hot deck |
| Sit out a hand | Cools things a little, and holds up a phone call. After two, the dealer wants to see three bets for each | The count still moves, and has to be kept |
| Tip the dealer | Cools things at once | One smallest bet, and less effect each time |
| Order a drink | Makes the player look like a tourist: a little at once, and a little for each of the next four hands | A stranger talks through those hands, mostly about numbers |

Each of them gets the pit boss off the phone the first time, and every one but walking away wears off with use. The last warning names those that still help. The numbers behind this were settled by playing visits out, in [simulation-results.md](research/simulation-results.md#heat).

Heat stays only if it's fun. What to try and what to watch for is in [heat-notes.md](heat-notes.md). Ejections in the Story happen whether it's on or off. Nothing about the pit boss can be heard, a tip included, because a chip says that a count was right.

## Story

Gritty, dry and about PG-13. Second person. The player types a name, is never shown and is never given a gender, so nobody says "sir", "miss" or "son". Every person and club is invented.

| Character | Who they are |
|---|---|
| **Earl Tackett** | Mentor. Dealt cards for decades. Calloway fired and blacklisted him for refusing to cheat a customer (draft) |
| **Lorraine Voss** | Partner, and an old flame. Quick, proud and funny. The best counter Earl knows |
| **Royce Calloway** | Owns the casino in Las Vegas. Charming until he's losing |
| **Dub Hensley** (draft) | Pit boss, Hot Springs. Friendly in a way that isn't |
| **Virgil Toomey** (draft) | Dealer, Hot Springs. Friendly in a way that is, and never quiet |
| **Gus Lindqvist** (draft) | Pit boss, Reno. Has seen everything, and is polite about it. Has known Earl for decades |
| **Mr. Pruitt** (draft) | Pit boss, Las Vegas. Calloway's man, who set up you and Lorraine |

| Level | Beat |
|---|---|
| 1 | Early March 1964. Earl wants to see if you can play before he wastes his time |
| 2 | He explains the count, which he picked up from an engineer's talk in Las Vegas in November 1963 |
| 3 | March 14. Your first night in a real club. Nobody notices you, which is the point |
| 4 | March 21. Earl counts down a whole deck and knows what the last card is. Then you get one, against his watch. Whatever comes of it, he starts to believe in you |
| 5 | March 28, the last night before the town shuts. You bet too steadily, whatever you win, and get beaten up behind the club. Nobody takes your money. Four days later, Las Vegas announces tougher rules, and Earl laughs for the first time |
| 6 | Reno, in the second week of April. Gus lets Earl stand around, so you've never met him. In a motel he introduces the best counter he knows. It's Lorraine, and neither of you is pleased. Four years ago you had a card game together in St. Louis, until the police had it. Each of you says that it was the other one who talked, and Earl has no idea |
| 7 | The middle of May. One week has become five. She's still there, because the last time she took her eyes off you, the police had her card room. She trains you, coldly. You learn to watch the pit boss, and each other |
| 8 | The Fourth of July, and a truce: not a word about St. Louis until you're through with Nevada. Each of you still says that it was the other one. Then the second ejection. Gus is polite about it, but somebody from upstairs wants to know who taught you. Nobody in there knows Lorraine. She could have left you there, and didn't |
| 9 | The Strip. You work as a pair: she counts, signals, and you sit down. The two of you learn who really talked |
| 10 | 1967. Calloway has brought in four-deck games to stop people like you. You break him anyway. Your photo goes in every casino's book, and you and Lorraine drive out of town together |

Some replies can be chosen. They change the banter, never the outcome.

**Why "The Long Count":** Earl remembers the 1927 Dempsey and Tunney fight that made the phrase famous. He uses it for what the long run does for a patient player.

**The dealer in Hot Springs talks,** in about six hands of ten, in the place where the pit boss is at later tables. It's never about the game, it's never waited for, and it's the same whatever the count is. There are no numbers in it at level 3, and more from level 4 on, because counting through it is part of what these levels practice.

## Free Play

Open from the title on the first visit, with nothing locked. One screen with a good table already picked, and three groups of choices: the table, the rules and the help. A phone shows one group at a time, and a desktop all three.

| Choice | What there is | To begin with |
|---|---|---|
| Decks | 1, 2, 4 or 6 | 4 |
| Other players | 0 to 4 | 2 |
| Smallest bet | $5, $25 or $100. The player sits down with 100 of them, and there's no largest bet | $25 |
| House rules | One of the three towns', or the player's own: soft 17, doubling, doubling after a split, and what a blackjack pays | Las Vegas |
| Each aid | Always, on request or off | Card values and running count always, the others on request |
| How often the count is asked for | Never, every hand, every other hand, or by surprise | Never |
| Dealing speed, and the pit boss | Settings, and the same ones as everywhere else | Medium, and watching |

- **It remembers** the last table, and that table is there again after closing the page: the same cards to come, the same count, in the middle of a hand too.
- **6 to 5 comes with a plain warning** of what it costs in dollars at the smallest bet that's picked. It isn't forbidden.
- **Out of chips** means taking 100 smallest bets more. Nobody lends them.
- **Leaving in the middle of a hand** for another table leaves the bet there. The player is asked first. If only the last cards were missing, the hand counts the way it ends.
- **It never changes the Story,** and the Story never changes it.

**What's right there** is judged as in the Story from level 8 on, with the bets and plays that fit the table:

| | One deck | Two, four and six decks |
|---|---|---|
| Bets | By the running count, as in Hot Springs: 2, 3 and 4 smallest bets from +1, +2 and +3 | By the true count, as from level 6: 2, 4 and 8 from +2, +3 and +4 |
| The same at 6 to 5 | From +3, +4 and +5 | From +5, +6 and +7 |
| Asked for | The running count | The running count, the true count and the decks left |
| Count-based plays | The same five. Insurance is right from +2 too. Standing on 16 against a 10 may wait until +1, 12 against a 3 until +3, and 12 against a 2 until +5 | The same five. With two decks and a dealer who stands on soft 17, 12 against a 2 may wait until +5 |
| The chart | The one that's taught, and the published one for exactly these rules | The same |

**The results:** hands, money won or lost, and how often the counts, bets and plays were right, for this visit and altogether. They say how many answers that's from. An answer that had help on the table is counted apart, so that it never looks like skill. They can be cleared.

## Settings

One place, behind the same button on the title, at every table and in Free Play. A setting that's changed anywhere is the same everywhere, in every tab, and still is after the page was closed.

| Setting | To begin with |
|---|---|
| The pit boss: watching or off, wherever a table has one | Watching |
| Virgil: talks or quiet. The cards, the grades and the count checks are the same without him | Talks |
| Reduce motion: like the device, on or off | Like the device |
| The dealing speed in Free Play | Medium |
| The dealer in the Story: speeds up with right counts, or stays at the level's own speed | Speeds up |
| Mute, and the volume of cards and chips, the room and the music | On, and 7 of 10 |

## Look and sound

- **Table:** wide, five seats, player in the middle, realistic felt, wood, chips and cards under low light. The starting point is [table-mockup.html](design/table-mockup.html).
- **Scenes:** high-contrast noir silhouettes in short panels or simple animation. People dress for the place: suits on the Strip, resort clothes in Hot Springs, tourists everywhere.
- **Everything visual is original and drawn in code.** No pixel art.
- **Sound:** real recordings only, public domain or free to share with credit. Cards, chips, room noise and sparse jazz. No chiptune, no voice acting.

## Controls

| | Phone, held sideways (primary) | Desktop |
|---|---|---|
| Plays | Large buttons under the right thumb | Buttons, plus H, S, D and P |
| Heat levers | Smaller buttons under the left thumb | Buttons, plus W, O, T and K |
| Bets | Tap chips | Click chips, or number keys |
| Count | Number strip | Type it |
| Details | Tap and hold | Hover |

These are two layouts over one table. Neither is a resized copy of the other. Holding a phone upright shows a prompt to turn it.

## Always true

- English only. No ads, tracking, accounts, server or real money. Progress saves in the browser, after everything that happens, and the player's name never leaves it.
- Color is never the only signal, and there's a reduce-motion setting.
- Works with a keyboard alone on desktop.
- The About page says what the game is, that there's no real money in it, how often even a perfect counter is behind, where to get help with gambling, and who made the sounds, the typefaces and the code. It's one press away on the title and behind every settings button.
- While the story isn't finished, whoever has passed its last finished level comes to a page that says what's next and leads to Free Play. Their game waits there, and goes on by itself once there's more. Nobody ever comes to a level that has no lessons yet.
- Without a connection, whatever can't be fetched says so and can be tried again.
- In a browser that clears a saved game after a week, the game says so, and what to do then. On an iPhone it also says that a game opened from the Home Screen is never cleared, and that it's a new one.
