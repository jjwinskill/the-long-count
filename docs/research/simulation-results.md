# Simulation results

What the game's own rules, chart, count and bets come to when they're played out. Made in December 2026 with the simulator in `tools/simulator/`, which plays the same engine that the game does.

**How to read the numbers**

- **±** is the margin of error. The truth is inside it 19 times out of 20.
- **Bets** are smallest bets, unless there's a dollar sign.
- Every table was put here by the command above it, and the same command gives the same table again on any computer. The seeds were fixed before the first run.

## What it settles

| Question | Answer |
|---|---|
| Does the engine play like the published games? | Yes. Every house edge measured is within 0.03 points of the published one, for one deck too |
| Do the bet tables work? | Yes. They win $6.70 more per 100 hands than flat bets at level 5, and $38.60 more at level 6 |
| Is the four-step bet table the right one? | It stays, narrowly. Most tables that win more also go broke more often. A gentler climb does about as well or slightly better |
| Do other players at the table change anything? | Not by much. They cost the player rounds from each shoe, but no answer on this page changes |
| Does a pass always reach the next level's money? | Yes, by rule. Top grades arrive with 1.6 to 2 times what's needed |
| Does heat punish right play? | No. One step at a time is never even reported. Followed to the letter, the bet table gets a player thrown out of Reno in 2 to 4 visits of 100, and never with a lever now and then |
| Can anybody pass without a level's skill? | No. Never raising, never dividing and the chart alone passed 0 of 20,000 tries each, and somebody who gets everything right always passes |
| Are the bet tables and the count-based plays right at every table in Free Play? | Yes, with two exceptions that Free Play knows about: at 6 to 5 a raise has to wait for a higher count, and with one or two decks some of the plays do too, where insurance with one deck comes sooner |
| What does 6 to 5 cost? | About $34 in 100 hands at $25 each |
| Is the chance of going broke on the report card right? | Within 2 points of playing it out, on average. A single evening's card is within 6 on 9 evenings of 10 |
| Can the last night be won? | Yes, about three times in four, but mostly because it starts three quarters of the way there. The grades are what tell a counter from a gambler |

## House edge

One player, a full shuffle before every hand, and the published chart for exactly those rules. The published figures are in [section 1 of counting-math.md](counting-math.md#1-house-edge-with-basic-strategy). H17 and S17 mean the dealer hits, or stands on, a soft 17. DAS means a split hand can be doubled. "Yes" means the difference is within 0.03 even at the far end of its margin.

`npm run simulate house-edge -- --write`

<!-- house-edge -->

| Game | Million hands | Published | Measured | Difference | Within 0.03 |
| --- | --- | --- | --- | --- | --- |
| 1 deck, H17, DAS | 1,000 | 0.04% | 0.045 ± 0.007% | +0.005 ± 0.007 | Yes |
| 2 decks, H17, DAS | 400 | 0.39% | 0.391 ± 0.012% | +0.001 ± 0.012 | Yes |
| 2 decks, H17, no DAS, double 10 or 11 only | 400 | 0.75% | 0.751 ± 0.011% | +0.001 ± 0.011 | Yes |
| 4 decks, S17, DAS | 400 | 0.35% | 0.357 ± 0.012% | +0.007 ± 0.012 | Yes |
| 6 decks, S17, DAS | 400 | 0.41% | 0.406 ± 0.011% | -0.004 ± 0.011 | Yes |

<!-- end of house-edge -->

**One deck was the worry.** Quick runs in earlier sessions had it at 0.06% and 0.11%, give or take 0.03. Over a billion hands it's 0.045%, and the exact published figure is 0.0438% ([Wizard of Odds, Appendix 15](https://wizardofodds.com/games/blackjack/appendix/15/)). The earlier difference was most likely luck. That page also has a lower figure for one deck, 0.0077%, for a player who looks at the exact cards and not only the total. Nobody in this game does, so it isn't the one to compare with.

The other rule sets, for Free Play:

`npm run simulate house-edge-rest -- --write`

<!-- house-edge-rest -->

| Game | Million hands | Published | Measured | Difference | Within 0.03 |
| --- | --- | --- | --- | --- | --- |
| 1 deck, H17, no DAS | 200 | 0.19% | 0.196 ± 0.017% | +0.006 ± 0.017 | Yes |
| 1 deck, S17, no DAS | 200 | -0.003% | 0.004 ± 0.017% | +0.007 ± 0.017 | Yes |
| 1 deck, S17, DAS | 200 | -0.14% | -0.137 ± 0.017% | +0.003 ± 0.017 | Yes |
| 2 decks, H17, no DAS | 200 | 0.54% | 0.541 ± 0.017% | +0.001 ± 0.017 | Yes |
| 2 decks, S17, no DAS | 200 | 0.34% | 0.339 ± 0.016% | -0.001 ± 0.016 | Yes |
| 2 decks, S17, DAS | 200 | 0.19% | 0.198 ± 0.016% | +0.008 ± 0.016 | Yes |
| 4 decks, H17, no DAS | 200 | 0.71% | 0.700 ± 0.015% | -0.010 ± 0.015 | Yes |
| 4 decks, H17, DAS | 200 | 0.56% | 0.557 ± 0.016% | -0.003 ± 0.016 | Yes |
| 4 decks, S17, no DAS | 200 | 0.5% | 0.488 ± 0.015% | -0.012 ± 0.015 | Yes |
| 6 decks, H17, no DAS | 200 | 0.76% | 0.766 ± 0.017% | +0.006 ± 0.017 | Yes |
| 6 decks, H17, DAS | 200 | 0.62% | 0.621 ± 0.017% | +0.001 ± 0.017 | Yes |
| 6 decks, S17, no DAS | 200 | 0.55% | 0.551 ± 0.017% | +0.001 ± 0.017 | Yes |

<!-- end of house-edge-rest -->

What it costs to learn one chart for all three towns, with both charts dealt the same cards:

`npm run simulate one-chart -- --write`

<!-- one-chart -->

| Town | What the one chart costs, of each bet |
| --- | --- |
| Hot Springs | 0.018 ± 0.003% |
| Reno | 0.000 ± 0.001% |
| Las Vegas | 0.006 ± 0.002% |

<!-- end of one-chart -->

## What each town is worth

Wins are in smallest bets. Dealt as in the game, to the cut card, with the chart the game teaches. The bet table is the one for that town: by the running count in Hot Springs, and by the true count after that.

`npm run simulate towns -- --write`

<!-- towns -->

| Town | Other players | Rounds from a shoe | Player's edge, chart alone | Wins per 100 hands: chart alone | With the bet table | With the count-based plays too |
| --- | --- | --- | --- | --- | --- | --- |
| Hot Springs | 0 | 5.5 | -0.22 ± 0.05% | -0.22 ± 0.05 | 1.15 ± 0.10 | 1.60 ± 0.10 |
| Hot Springs | 2 | 3.0 | -0.13 ± 0.05% | -0.13 ± 0.05 | 1.19 ± 0.08 | 1.71 ± 0.09 |
| Hot Springs | 4 | 2.0 | -0.08 ± 0.05% | -0.08 ± 0.05 | 0.94 ± 0.09 | 1.42 ± 0.09 |
| Reno | 0 | 12.6 | -0.81 ± 0.05% | -0.81 ± 0.05 | 0.71 ± 0.14 | 1.30 ± 0.14 |
| Reno | 2 | 6.5 | -0.83 ± 0.05% | -0.83 ± 0.05 | 0.61 ± 0.13 | 1.24 ± 0.13 |
| Reno | 4 | 4.6 | -0.83 ± 0.05% | -0.83 ± 0.05 | 0.65 ± 0.14 | 1.24 ± 0.13 |
| Las Vegas | 0 | 28.7 | -0.42 ± 0.06% | -0.42 ± 0.06 | 1.06 ± 0.14 | 1.47 ± 0.14 |
| Las Vegas | 2 | 14.5 | -0.39 ± 0.05% | -0.39 ± 0.05 | 1.15 ± 0.13 | 1.57 ± 0.13 |
| Las Vegas | 4 | 9.9 | -0.37 ± 0.05% | -0.37 ± 0.05 | 1.11 ± 0.13 | 1.51 ± 0.13 |

<!-- end of towns -->

- **With the chart alone nobody wins** in any town. The bet table is what turns it around, and the count-based plays add another 0.4 to 0.6 bets per 100 hands.
- **Other players** take rounds away from each shoe, but what a player wins per 100 hands stays about the same. The exception is one deck with four others, which no level has. There it's a little less, because only two rounds come out of a deck.
- **The house does better here than after a full shuffle**, most of all for a player alone at one deck: 0.22% instead of about 0.06% with the same chart. In Reno it's 0.81% to 0.83%, where a full shuffle gives 0.75%. Dealing to a cut card favors the house a little, and the published figures for that are 0.17% at one deck, and about 0.06 more than usual at two.

## What each count is worth

One player at the table, the chart alone, and the same bet every hand. The count is the one before the cards are dealt, as the game reads it. This is what a lesson can quote when it says why a higher count is worth a bigger bet.

`npm run simulate counts -- --write`

<!-- counts -->

**Hot Springs**

| Running count | Share of hands | Player's edge |
| --- | --- | --- |
| -8 or lower | 0.4% | -10.32 ± 0.28% |
| -7 | 0.6% | -7.22 ± 0.22% |
| -6 | 1.3% | -5.82 ± 0.15% |
| -5 | 2.4% | -4.57 ± 0.11% |
| -4 | 4.3% | -3.25 ± 0.08% |
| -3 | 7.1% | -2.20 ± 0.07% |
| -2 | 10.1% | -1.36 ± 0.05% |
| -1 | 11.7% | -0.55 ± 0.05% |
| 0 | 30.4% | 0.04 ± 0.03% |
| +1 | 10.7% | 0.84 ± 0.05% |
| +2 | 8.3% | 1.53 ± 0.06% |
| +3 | 5.6% | 2.17 ± 0.07% |
| +4 | 3.5% | 2.76 ± 0.08% |
| +5 | 1.9% | 3.41 ± 0.12% |
| +6 | 1.0% | 3.95 ± 0.16% |
| +7 | 0.4% | 4.29 ± 0.23% |
| +8 or higher | 0.3% | 5.06 ± 0.29% |

**Reno**

| True count | Share of hands | Player's edge |
| --- | --- | --- |
| -8 or lower | 2.6% | -5.97 ± 0.10% |
| -7 | 1.2% | -4.59 ± 0.15% |
| -6 | 2.4% | -3.69 ± 0.11% |
| -5 | 2.6% | -3.21 ± 0.10% |
| -4 | 5.6% | -2.59 ± 0.07% |
| -3 | 5.4% | -2.08 ± 0.06% |
| -2 | 11.7% | -1.48 ± 0.05% |
| -1 | 11.5% | -1.03 ± 0.05% |
| 0 | 23.8% | -0.59 ± 0.04% |
| +1 | 8.9% | -0.11 ± 0.05% |
| +2 | 8.7% | 0.36 ± 0.05% |
| +3 | 4.2% | 0.78 ± 0.07% |
| +4 | 4.1% | 1.19 ± 0.07% |
| +5 | 2.1% | 1.65 ± 0.10% |
| +6 | 1.9% | 1.93 ± 0.11% |
| +7 | 1.0% | 2.29 ± 0.16% |
| +8 or higher | 2.2% | 2.87 ± 0.10% |

**Las Vegas**

| True count | Share of hands | Player's edge |
| --- | --- | --- |
| -8 or lower | 1.7% | -5.62 ± 0.13% |
| -7 | 0.8% | -4.16 ± 0.18% |
| -6 | 1.9% | -3.54 ± 0.12% |
| -5 | 2.2% | -2.79 ± 0.11% |
| -4 | 4.7% | -2.20 ± 0.07% |
| -3 | 5.9% | -1.72 ± 0.07% |
| -2 | 12.4% | -1.09 ± 0.04% |
| -1 | 16.2% | -0.60 ± 0.04% |
| 0 | 23.6% | -0.15 ± 0.04% |
| +1 | 10.4% | 0.36 ± 0.05% |
| +2 | 8.1% | 0.82 ± 0.06% |
| +3 | 3.9% | 1.32 ± 0.08% |
| +4 | 3.3% | 1.70 ± 0.09% |
| +5 | 1.6% | 2.17 ± 0.12% |
| +6 | 1.3% | 2.44 ± 0.13% |
| +7 | 0.6% | 2.69 ± 0.21% |
| +8 or higher | 1.3% | 3.64 ± 0.13% |

<!-- end of counts -->

## The bet tables against flat bets

Levels 5 and 6 as they're played: that town's rules, two other players, and the chart alone. Wins are per 100 hands, in smallest bets. Both ways of betting were dealt the same cards.

`npm run simulate against-flat -- --write`

<!-- against-flat -->

| Level | Flat bets | With the bet table | Difference | Difference in dollars |
| --- | --- | --- | --- | --- |
| Level 5 | -0.08 ± 0.02 | 1.26 ± 0.04 | +1.34 ± 0.02 | +$6.70 ± 0.12 |
| Level 6 | -0.81 ± 0.02 | 0.74 ± 0.07 | +1.54 ± 0.06 | +$38.61 ± 1.40 |

<!-- end of against-flat -->

## The four steps against other bet tables

Four decks and a full table, as at level 9, with all the skills. **How the winner is picked was written down before the first run:** the owner's four steps stay, unless another table does all three of these.

1. It needs at least 10% fewer hands until skill beats luck. That's when the average win is as big as the usual swing, and by then a player is ahead about five times in six.
2. It goes broke no more often, starting from level 9's $20,000.
3. There's no more to remember.

`npm run simulate bet-tables -- --write`

<!-- bet-tables -->

| Bet table, in smallest bets | Facts to remember | Average bet | Wins per 100 hands | Against four steps | Usual swing over 100 hands | Thousand hands until skill beats luck | Against four steps | Goes broke in 10,000 hands, starting with $20,000 | Against four steps |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Four steps: 1, then 2, 4, 8 from +2 | 3: start at +2, double each time, stop at 8 | 1.75 | 1.51 ± 0.09 |  | 30 | 38.3 ± 4.7 |  | 8.5 ± 0.9% |  |
| Bet the count: 2 at +2, 3 at +3, up to 8 | 2: bet the count, stop at 8 | 1.51 | 0.96 ± 0.07 | -0.55 ± 0.03 | 23 | 54.7 ± 8.1 | +43 ± 6% | 3.5 ± 0.6% | -5.0 ± 0.7 |
| Slow climb: 2, 4, 6, 8, 10, 12 from +2 | 3: start at +2, add 2 each time, stop at 12 | 1.79 | 1.77 ± 0.10 | +0.26 ± 0.02 | 32 | 32.2 ± 3.7 | -16 ± 2% | 9.6 ± 0.9% | +1.1 ± 0.6 |
| One jump: 8 from +2 | 2: from +2, bet 8 | 2.38 | 2.18 ± 0.12 | +0.67 ± 0.06 | 42 | 36.5 ± 4.2 | -5 ± 6% | 18.7 ± 1.2% | +10.2 ± 1.1 |
| A step sooner: 2, 4, 8 from +1 | 3: start at +1, double each time, stop at 8 | 2.16 | 1.93 ± 0.11 | +0.42 ± 0.03 | 36 | 34.3 ± 3.9 | -10 ± 3% | 13.2 ± 1.1% | +4.7 ± 0.8 |
| A step further: 2, 4, 8, 16 from +2 | 3: start at +2, double each time, stop at 16 | 2.13 | 2.77 ± 0.14 | +1.26 ± 0.06 | 45 | 26.3 ± 2.7 | -31 ± 3% | 19.7 ± 1.3% | +11.2 ± 1.0 |
| Gentler climb: 2, 4, 6, 8, 10 from +2 | 3: start at +2, add 2 each time, stop at 10 | 1.75 | 1.61 ± 0.10 | +0.10 ± 0.02 | 30 | 34.9 ± 4.1 | -9 ± 2% | 8.6 ± 0.9% | +0.1 ± 0.5 |

<!-- end of bet-tables -->

**The four steps stay, narrowly.** The rule leans toward them on purpose, because they're the owner's decision and a change has to earn its place. Where a difference is within its margin, it's taken as none. Against each of the others:

- **Bet the count** is the easiest to remember and the safest. It wins over a third less, and luck takes over 40% longer to fade.
- **The slow climb** wins 17% more and needs 16% fewer hands, but it goes broke a little more often, and that's more than chance.
- **The gentler climb** comes closest. It was added after the first run, because a reviewer asked for it. It wins 7% more, goes broke just as often, and needs 9% ± 2 fewer hands. So it's slightly better, and just misses the rule's 10%. At level 9 it's worth $5 per 100 hands. It also takes a count of +6 to reach its top bet, where the four steps take +4.
- **One jump** and **a step sooner** win more and go broke far more often. For the same risk, one jump is no better, and a step sooner is a little better.
- **A step further** wins the most for its risk by a wide margin, but one player in five goes broke. That makes it wrong for level 9 and right for the last night, where the player can try again for free.

Whether it's different elsewhere:

`npm run simulate bet-tables-elsewhere -- --write`

<!-- bet-tables-elsewhere -->

**Four decks, alone at the table**

| Bet table, in smallest bets | Wins per 100 hands | Against four steps | Thousand hands until skill beats luck | Against four steps | Goes broke in 10,000 hands, starting with $20,000 | Against four steps |
| --- | --- | --- | --- | --- | --- | --- |
| Four steps: 1, then 2, 4, 8 from +2 | 1.57 ± 0.10 |  | 36.4 ± 4.8 |  | 9.8 ± 0.9% |  |
| Bet the count: 2 at +2, 3 at +3, up to 8 | 1.02 ± 0.08 | -0.55 ± 0.03 | 50.1 ± 7.8 | +38 ± 6% | 4.1 ± 0.6% | -5.7 ± 0.7 |
| Slow climb: 2, 4, 6, 8, 10, 12 from +2 | 1.87 ± 0.11 | +0.30 ± 0.03 | 29.6 ± 3.5 | -19 ± 3% | 10.7 ± 1.0% | +1.0 ± 0.6 |
| One jump: 8 from +2 | 2.23 ± 0.14 | +0.66 ± 0.07 | 35.9 ± 4.6 | -1 ± 6% | 20.4 ± 1.3% | +10.7 ± 1.1 |
| A step sooner: 2, 4, 8 from +1 | 2.01 ± 0.13 | +0.44 ± 0.04 | 32.6 ± 4.1 | -10 ± 3% | 14.8 ± 1.1% | +5.1 ± 0.8 |
| A step further: 2, 4, 8, 16 from +2 | 2.93 ± 0.16 | +1.36 ± 0.07 | 24.0 ± 2.6 | -34 ± 3% | 21.6 ± 1.3% | +11.9 ± 1.0 |
| Gentler climb: 2, 4, 6, 8, 10 from +2 | 1.70 ± 0.11 | +0.13 ± 0.02 | 32.0 ± 4.0 | -12 ± 2% | 9.6 ± 0.9% | -0.1 ± 0.5 |

**Two decks, as in level 6**

| Bet table, in smallest bets | Wins per 100 hands | Against four steps | Thousand hands until skill beats luck | Against four steps | Goes broke in 10,000 hands, starting with $2,000 | Against four steps |
| --- | --- | --- | --- | --- | --- | --- |
| Four steps: 1, then 2, 4, 8 from +2 | 0.78 ± 0.10 |  | 176.9 ± 46.9 |  | 77.5 ± 1.3% |  |
| Bet the count: 2 at +2, 3 at +3, up to 8 | 0.34 ± 0.08 | -0.43 ± 0.03 | 532.5 ± 247.0 | +201 ± 65% | 73.2 ± 1.4% | -4.3 ± 0.9 |
| Slow climb: 2, 4, 6, 8, 10, 12 from +2 | 1.10 ± 0.12 | +0.32 ± 0.03 | 111.9 ± 23.9 | -37 ± 5% | 78.6 ± 1.3% | +1.2 ± 0.9 |
| One jump: 8 from +2 | 1.07 ± 0.14 | +0.29 ± 0.06 | 160.6 ± 41.6 | -9 ± 10% | 81.5 ± 1.2% | +4.0 ± 1.1 |
| A step sooner: 2, 4, 8 from +1 | 0.97 ± 0.12 | +0.20 ± 0.04 | 154.9 ± 39.5 | -12 ± 6% | 80.1 ± 1.3% | +2.6 ± 0.9 |
| A step further: 2, 4, 8, 16 from +2 | 2.04 ± 0.17 | +1.26 ± 0.08 | 68.2 ± 11.3 | -61 ± 4% | 83.8 ± 1.2% | +6.3 ± 1.0 |
| Gentler climb: 2, 4, 6, 8, 10 from +2 | 0.93 ± 0.11 | +0.15 ± 0.02 | 137.3 ± 32.6 | -22 ± 4% | 77.4 ± 1.3% | -0.1 ± 0.8 |

<!-- end of bet-tables-elsewhere -->

**Mostly not, with one exception.** The same tables win more and less for their risk. But the gentler climb does better here than at a full table: 12% ± 2 fewer hands alone at four decks, and 22% ± 4 in Reno, where the bet table is taught, and it goes broke no more often. By the rule's numbers it would win in both. The rule was for four decks and a full table, and at level 6 the difference is worth $4 per 100 hands, so the four steps stay and the choice is in the decisions log for the owner.

With level 6's $2,000, about three players in four go broke if they keep going for 10,000 hands, however they bet. The montage is what gets them to Las Vegas, not the table.

## Going broke at a level

One visit to each level with its minimum cash, played with what's been taught by then. "A bad night" is worse than 19 in 20, and "a good one" is better than 19 in 20.

`npm run simulate levels -- --write`

<!-- levels -->

| Level | Enters with | Hands | Leaves the table with: a bad night, a middling one, a good one | Leaves ahead | Goes broke | Goes broke betting 8 at every count |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | $200 | 40 | $140, $200, $260 | 48.2 ± 0.3% | 0 in 100,000 | 49.40 ± 0.32% |
| 4 | $500 | 40 | $440, $500, $560 | 48.2 ± 0.3% | 0 in 100,000 | 8.34 ± 0.17% |
| 5 | $1,000 | 40 | $893, $1,003, $1,113 | 50.4 ± 0.3% | 0 in 100,000 | 0.04 ± 0.01% |
| 6 | $2,000 | 60 | $988, $2,013, $3,038 | 50.1 ± 0.3% | 0.28 ± 0.03% | 25.63 ± 0.28% |
| 7 | $5,000 | 40 | $4,150, $5,000, $5,863 | 49.5 ± 0.3% | 0 in 100,000 | 0.01 ± 0.01% |
| 8 | $10,000 | 40 | $9,188, $10,013, $10,838 | 50.2 ± 0.3% | 0 in 100,000 | 0 in 100,000 |
| 9 | $20,000 | 60 | $18,200, $20,025, $21,950 | 50.8 ± 0.3% | 0 in 100,000 | 0 in 100,000 |

<!-- end of levels -->

The minimum cash is enough at every level. Only level 6 ever sends a careful player broke, about once in 360 visits. A player who bets 8 at every count goes broke half the time at level 3 and a quarter of the time at level 6.

## What a montage pays

A bare pass has every grade exactly on its line, and earns the step to the next minimum. Top grades are 100% all round, and earn twice that. The last two columns ask whether "weeks of play" is a fair description, by what someone who bets with the count really wins at that table. (Levels 3 and 4 haven't taught that yet. Without it nobody wins there in the long run.)

`npm run simulate montages -- --write`

<!-- montages -->

| After level | A bare pass earns | Top grades earn | Next minimum | What a counter really wins there per 100 hands | Hands the bare pass stands for |
| --- | --- | --- | --- | --- | --- |
| 3 | $300 | $600 | $500 | $6.27 ± 0.43 | 4,800 |
| 4 | $500 | $1,000 | $1,000 | $6.08 ± 0.49 | 8,200 |
| 5 | $1,000 | $2,000 | $2,000 | $6.08 ± 0.49 | 16,400 |
| 6 | $3,000 | $6,000 | $5,000 | $19.37 ± 3.78 | 15,500 |
| 7 | $5,000 | $10,000 | $10,000 | $16.09 ± 3.52 | 31,100 |
| 8 | $10,000 | $20,000 | $20,000 | $30.46 ± 3.59 | 32,800 |
| 9 | $180,000 | $360,000 | $200,000 | $80.57 ± 6.68 | 223,400 |

<!-- end of montages -->

With one to four others at the table, a player gets about 140 down to 70 hands an hour ([section 8 of counting-math.md](counting-math.md#table-speed)). So that's about a week of full days after level 3, and about two months after level 8. After level 9 it's about a year and a half, which leaves room for the Story: Calloway's is in 1967.

## The climb

The whole way from level 3 to Calloway's, 20,000 times each, with real luck at every table and the montage after it. "A lucky one" does better than 19 in 20.

`npm run simulate climb -- --write`

<!-- climb -->

| Report card | Arrives at level | Has to have | Least | Middle | A lucky one | Has enough |
| --- | --- | --- | --- | --- | --- | --- |
| A bare pass every time | 4 | $500 | $500 | $500 | $560 | 20,000 in 20,000 |
| A bare pass every time | 5 | $1,000 | $1,000 | $1,013 | $1,088 | 20,000 in 20,000 |
| A bare pass every time | 6 | $2,000 | $2,000 | $2,025 | $2,150 | 20,000 in 20,000 |
| A bare pass every time | 7 | $5,000 | $5,000 | $5,050 | $6,093 | 20,000 in 20,000 |
| A bare pass every time | 8 | $10,000 | $10,000 | $10,238 | $11,425 | 20,000 in 20,000 |
| A bare pass every time | 9 | $20,000 | $20,000 | $20,358 | $21,690 | 20,000 in 20,000 |
| A bare pass every time | 10, Calloway’s | $200,000 | $200,000 | $200,538 | $202,705 | 20,000 in 20,000 |
| A bare pass every time | Went broke on the way |  |  |  |  | 0.2 ± 0.1% |
| Top grades every time | 4 | $500 | $670 | $800 | $860 | 20,000 in 20,000 |
| Top grades every time | 5 | $1,000 | $1,613 | $1,800 | $1,885 | 20,000 in 20,000 |
| Top grades every time | 6 | $2,000 | $3,443 | $3,800 | $3,943 | 20,000 in 20,000 |
| Top grades every time | 7 | $5,000 | $6,885 | $9,810 | $10,858 | 20,000 in 20,000 |
| Top grades every time | 8 | $10,000 | $16,430 | $19,825 | $21,170 | 20,000 in 20,000 |
| Top grades every time | 9 | $20,000 | $36,133 | $39,835 | $41,413 | 20,000 in 20,000 |
| Top grades every time | 10, Calloway’s | $200,000 | $392,573 | $399,900 | $402,313 | 20,000 in 20,000 |
| Top grades every time | Went broke on the way |  |  |  |  | 0 in 20,000 |

<!-- end of climb -->

## The opening montage

The montage that opens the Finale isn't played, so its amounts can't go wrong. This is what it would take, with perfect play and nobody else at the table, for a scene that rings true.

`npm run simulate opening-montage -- --write`

<!-- opening-montage -->

| Smallest bet | Gets from $200,000 to $750,000 | Hands it takes, the middle one |
| --- | --- | --- |
| $500 | 75.1 ± 1.4% | 47,740 |
| $1,000 | 52.8 ± 1.6% | 14,656 |
| $2,000 | 39.8 ± 1.5% | 3,916 |
| $5,000 | 30.8 ± 1.5% | 698 |
| $10,000 | 26.8 ± 1.4% | 200 |

<!-- end of opening-montage -->

Alone at a table a player gets about 209 hands an hour. So it's about six weeks of full days with a smallest bet of $500, or one lucky hour with $10,000.

## The last night

$750,000 at Calloway's, playing for $1,000,000 with a smallest bet of $10,000. Four decks, four other players, and all the skills unless it says otherwise. A night ends when the money's there, or when the player can't make the smallest bet. It's graded with the Finale's pass marks, however short it is.

`npm run simulate last-night -- --write`

<!-- last-night -->

| Player | Reaches the money | And passes the grades | Hands, the middle try | Hands, half of all tries | Hands, average | Under 30 hands | Over 200 hands |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Four steps: 1, then 2, 4, 8 from +2 | 75.9 ± 0.4% | 75.9 ± 0.4% | 159 | 69 to 332 | 242 | 8.7 ± 0.3% | 42.0 ± 0.5% |
| Bet the count: 2 at +2, 3 at +3, up to 8 | 77.3 ± 0.4% | 77.3 ± 0.4% | 254 | 107 to 541 | 392 | 3.7 ± 0.2% | 57.1 ± 0.5% |
| Slow climb: 2, 4, 6, 8, 10, 12 from +2 | 75.6 ± 0.4% | 75.6 ± 0.4% | 146 | 66 to 302 | 220 | 9.6 ± 0.3% | 38.9 ± 0.5% |
| One jump: 8 from +2 | 74.7 ± 0.4% | 74.7 ± 0.4% | 87 | 38 to 176 | 128 | 19.6 ± 0.4% | 20.7 ± 0.4% |
| A step sooner: 2, 4, 8 from +1 | 75.4 ± 0.4% | 11.2 ± 0.3% | 113 | 49 to 233 | 169 | 14.0 ± 0.3% | 29.9 ± 0.5% |
| A step further: 2, 4, 8, 16 from +2 | 73.1 ± 0.4% | 73.1 ± 0.4% | 90 | 41 to 180 | 133 | 17.5 ± 0.4% | 21.4 ± 0.4% |
| Gentler climb: 2, 4, 6, 8, 10 from +2 | 75.9 ± 0.4% | 75.9 ± 0.4% | 157 | 69 to 328 | 238 | 8.8 ± 0.3% | 41.5 ± 0.5% |
| Only ever 2 at a good count | 75.3 ± 0.4% | 75.3 ± 0.4% | 591 | 234 to 1,248 | 903 | 0.2 ± 0.0% | 78.5 ± 0.4% |
| Waits for +3, then bets 8 | 75.2 ± 0.4% | 28.8 ± 0.5% | 135 | 58 to 279 | 202 | 11.3 ± 0.3% | 36.1 ± 0.5% |
| Waits for +3, then bets 20 | 68.6 ± 0.5% | 32.0 ± 0.5% | 41 | 19 to 79 | 59 | 38.0 ± 0.5% | 2.7 ± 0.2% |
| Everything at a good count | 48.1 ± 0.5% | 48.1 ± 0.5% | 9 | 5 to 18 | 14 | 90.4 ± 0.3% | 0 in 40,000 |
| The smallest bet always | 70.6 ± 0.5% | 0.2 ± 0.0% | 969 | 386 to 2,015 | 1,454 | 1 in 40,000 | 88.6 ± 0.3% |
| 8 at every count | 69.3 ± 0.5% | 0 in 40,000 | 20 | 9 to 39 | 28 | 64.5 ± 0.5% | 0.1 ± 0.0% |
| Four steps, but the chart alone | 75.1 ± 0.4% | 39.7 ± 0.5% | 163 | 69 to 336 | 245 | 8.7 ± 0.3% | 42.6 ± 0.5% |
| Four steps, but misses 1 card in 100 | 75.8 ± 0.4% | 2.6 ± 0.2% | 159 | 69 to 334 | 243 | 8.8 ± 0.3% | 42.3 ± 0.5% |
| Four steps, but never divides | 73.9 ± 0.4% | 1.4 ± 0.1% | 72 | 32 to 145 | 107 | 23.7 ± 0.4% | 15.2 ± 0.4% |

**Four steps, with other numbers of players at the table**

| Other players | Reaches the money | And passes the grades | Hands, the middle try | Hands, half of all tries | Hands, average | Under 30 hands | Over 200 hands |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 75.3 ± 0.4% | 75.3 ± 0.4% | 173 | 82 to 355 | 262 | 8.3 ± 0.3% | 45.0 ± 0.5% |
| 1 | 75.3 ± 0.4% | 75.3 ± 0.4% | 168 | 75 to 341 | 250 | 6.8 ± 0.3% | 43.9 ± 0.5% |
| 2 | 75.6 ± 0.4% | 75.6 ± 0.4% | 163 | 71 to 335 | 245 | 9.1 ± 0.3% | 43.3 ± 0.5% |
| 3 | 76.0 ± 0.4% | 76.0 ± 0.4% | 162 | 70 to 337 | 244 | 7.9 ± 0.3% | 42.6 ± 0.5% |
| 4 | 75.9 ± 0.4% | 75.9 ± 0.4% | 159 | 69 to 332 | 242 | 8.7 ± 0.3% | 42.0 ± 0.5% |

<!-- end of last-night -->

- **The head start does most of the work.** $750,000 is three quarters of the way, so a fair coin would get there 75% of the time too. Every way of betting right does so at least two times in three, except betting everything.
- **By the bet table** the middle try takes 159 hands, but the average is 242, and four tries in ten run past 200. **A step further**, with 16 at +5, brings the middle try to 90 and the average to 133, and still gets there 73% of the time. The design makes that Earl's advice for the night.
- **In minutes:** at the design's pace, 60 hands in 15 to 20 minutes, 159 hands is 40 to 53 minutes, and 90 hands is 23 to 30.
- **Three ways of betting that count as right don't fit the box.** Only ever 2 takes about 600 hands, and betting the count about 250. Betting everything at a good count gets there less than half the time.
- **The grades do their job.** Someone who bets 8 at every count reaches the money 69% of the time, and never passed in 40,000 nights. Always betting the smallest passes 1 night in 500. Playing the chart alone still passes 4 in 10, the same gap that session 8 has a box for at levels 8 and 9.
- **Short nights:** between 1 in 11 and 1 in 6 is over in fewer than 30 hands. A level needs at least 30 graded bets, and if the last night did too, a perfect player could win the money, have to go on, and lose it again. So the last night has no such minimum.

## Players who are missing a skill

20,000 tries at each level, asked and graded by the game's own count checks and report card. Every try lasts as long as the level does: at least 40 or 60 hands, until enough has been graded, and then to the next shuffle. Counts are asked for at the level's own pace, at random moments from level 6, and always before a shuffle from level 4. In levels 6 and 7 the true count is also asked for after every hand where dividing changes the answer, and from level 8 a third of the checks ask for the decks left. Level 7 asks for them on top of the others, after three in five of the hands early or late in the shoe, where one deck or one and a half is wrong. After a wrong count the player has seen the cards again, and carries on from the right one. An insurance answer counts as a play. None of these players ever asks for an aid, or looks at one. At levels 7 and 8 the dealer gets a picked shoe near the end, if something hasn't come up yet: [below](#a-shoe-thats-picked).

From level 5 on, the three grades aren't enough. The report card also has a line for what the level teaches: raising the bet at a good count from level 5, the true count from level 6, the decks left at level 7, and the plays that depend on the count from level 8. Two of those have a second line, because one habit could pass for the skill: the decks left early and late in the shoe, and the count-based plays other than standing on 16 against a 10. At least one of each has to have come up, and at least half of them have to be right. A level goes on until each has come up, or until hand 240.

`npm run simulate missing-skills -- --write`

<!-- missing-skills -->

| Player | Level | Running counts right | True counts right | Decks left right | Bets right | Plays right, insurance included | Would pass on the three grades alone | Passes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Everything right | 3 | 100.0% |  |  |  | 100.0% | 20,000 in 20,000 | 20,000 in 20,000 |
| Everything right | 4 | 100.0% |  |  |  | 100.0% | 20,000 in 20,000 | 20,000 in 20,000 |
| Everything right | 5 | 100.0% |  |  | 100.0% | 100.0% | 20,000 in 20,000 | 20,000 in 20,000 |
| Everything right | 6 | 100.0% | 100.0% |  | 100.0% | 100.0% | 20,000 in 20,000 | 20,000 in 20,000 |
| Everything right | 7 | 100.0% | 100.0% | 100.0% | 100.0% | 100.0% | 20,000 in 20,000 | 20,000 in 20,000 |
| Everything right | 8 | 100.0% | 100.0% | 100.0% | 100.0% | 100.0% | 20,000 in 20,000 | 20,000 in 20,000 |
| Everything right | 9 | 100.0% | 100.0% | 100.0% | 100.0% | 100.0% | 20,000 in 20,000 | 20,000 in 20,000 |
| Misses 1 card in 100 | 3 | 93.9% |  |  |  | 100.0% | 99.9 ± 0.0% | 99.9 ± 0.0% |
| Misses 1 card in 100 | 4 | 92.1% |  |  |  | 100.0% | 76.8 ± 0.6% | 76.8 ± 0.6% |
| Misses 1 card in 100 | 5 | 88.5% |  |  | 99.6% | 100.0% | 36.6 ± 0.7% | 36.6 ± 0.7% |
| Misses 1 card in 100 | 6 | 83.1% | 99.4% |  | 99.6% | 100.0% | 21.2 ± 0.6% | 21.2 ± 0.6% |
| Misses 1 card in 100 | 7 | 74.5% | 98.9% | 100.0% | 99.3% | 100.0% | 23.2 ± 0.6% | 23.2 ± 0.6% |
| Misses 1 card in 100 | 8 | 80.5% | 86.0% | 100.0% | 99.5% | 99.9% | 9.4 ± 0.4% | 9.4 ± 0.4% |
| Misses 1 card in 100 | 9 | 61.1% | 87.1% | 100.0% | 99.0% | 99.9% | 0.3 ± 0.1% | 0.3 ± 0.1% |
| Never raises the bet | 5 | 100.0% |  |  | 72.6% | 100.0% | 5.3 ± 0.3% | 0 in 20,000 |
| Never raises the bet | 6 | 100.0% | 100.0% |  | 80.1% | 100.0% | 28.4 ± 0.6% | 0 in 20,000 |
| Never raises the bet | 7 | 100.0% | 100.0% | 100.0% | 80.1% | 100.0% | 7.3 ± 0.4% | 0 in 20,000 |
| Never raises the bet | 8 | 100.0% | 100.0% | 100.0% | 79.5% | 100.0% | 3.0 ± 0.2% | 0 in 20,000 |
| Never raises the bet | 9 | 100.0% | 100.0% | 100.0% | 82.2% | 100.0% | 4.0 ± 0.3% | 0 in 20,000 |
| Never divides | 6 | 100.0% | 0.0% |  | 98.4% | 100.0% | 61.1 ± 0.7% | 0 in 20,000 |
| Never divides | 7 | 100.0% | 0.0% | 100.0% | 98.2% | 100.0% | 66.4 ± 0.7% | 0 in 20,000 |
| Never divides | 8 | 100.0% | 0.0% | 100.0% | 96.6% | 99.6% | 4.0 ± 0.3% | 0 in 20,000 |
| Never divides | 9 | 100.0% | 0.0% | 100.0% | 86.7% | 98.7% | 0.1 ± 0.0% | 0 in 20,000 |
| Takes every shoe for one deck | 7 | 100.0% | 0.0% | 65.5% | 98.2% | 100.0% | 0.1 ± 0.0% | 0 in 20,000 |
| Takes every shoe for one deck | 8 | 100.0% | 0.0% | 56.3% | 96.6% | 99.6% | 0.2 ± 0.1% | 0 in 20,000 |
| Takes every shoe for one deck | 9 | 100.0% | 0.0% | 13.4% | 86.7% | 98.7% | 0 in 20,000 | 0 in 20,000 |
| Never looks at the tray, and divides by one and a half | 7 | 100.0% | 100.0% | 65.5% | 98.2% | 100.0% | 11.2 ± 0.4% | 0 in 20,000 |
| Never looks at the tray, and divides by one and a half | 8 | 100.0% | 45.3% | 56.3% | 98.2% | 99.5% | 3.4 ± 0.3% | 2.9 ± 0.2% |
| Never looks at the tray, and divides by one and a half | 9 | 100.0% | 33.7% | 13.4% | 92.0% | 99.4% | 0.1 ± 0.0% | 0.1 ± 0.0% |
| The same, but guesses when asked how many decks are left | 7 | 100.0% | 100.0% | 50.2% | 98.2% | 100.0% | 4.0 ± 0.3% | 3.9 ± 0.3% |
| The same, but guesses when asked how many decks are left | 8 | 100.0% | 45.3% | 61.2% | 98.2% | 99.5% | 5.1 ± 0.3% | 4.2 ± 0.3% |
| The same, but guesses when asked how many decks are left | 9 | 100.0% | 33.7% | 20.7% | 92.0% | 99.4% | 0.1 ± 0.0% | 0.1 ± 0.0% |
| Plays the chart alone | 8 | 100.0% | 100.0% | 100.0% | 100.0% | 96.8% | 40.4 ± 0.7% | 0 in 20,000 |
| Plays the chart alone | 9 | 100.0% | 100.0% | 100.0% | 100.0% | 97.8% | 47.7 ± 0.7% | 0.1 ± 0.1% |
| The same, but always stands on 16 against a 10 | 8 | 100.0% | 100.0% | 100.0% | 100.0% | 96.6% | 35.1 ± 0.7% | 0 in 20,000 |
| The same, but always stands on 16 against a 10 | 9 | 100.0% | 100.0% | 100.0% | 100.0% | 97.8% | 47.0 ± 0.7% | 0.1 ± 0.0% |
| The same, but guesses on 16 against a 10 | 8 | 100.0% | 100.0% | 100.0% | 100.0% | 96.7% | 36.4 ± 0.7% | 9.8 ± 0.4% |
| The same, but guesses on 16 against a 10 | 9 | 100.0% | 100.0% | 100.0% | 100.0% | 97.8% | 45.4 ± 0.7% | 13.0 ± 0.5% |

**How many hands a level takes, for somebody who gets everything right**

| Level | At least | The middle try | 9 in 10 take no more than | 19 in 20 | 99 in 100 | The longest |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 40 | 42 | 43 | 43 | 43 | 44 |
| 4 | 40 | 42 | 42 | 42 | 42 | 45 |
| 5 | 40 | 42 | 42 | 42 | 42 | 45 |
| 6 | 60 | 64 | 66 | 67 | 104 | 239 |
| 7 | 40 | 42 | 44 | 44 | 45 | 46 |
| 8 | 40 | 42 | 44 | 44 | 45 | 50 |
| 9 | 60 | 69 | 110 | 136 | 196 | 249 |

<!-- end of missing-skills -->

- **Nobody passes without the level's skill.** By the three grades alone, never raising the bet passes level 6 three times in ten and level 7 one time in fourteen, never dividing six or seven times in ten, and the chart alone three or four times in ten at level 8 and five at level 9. With the lines it's never, or for the chart at level 9 about once in 1,000 tries, when no such play had come up in 240 hands.
- **Two habits needed a line of their own.** A reviewer found that saying one and a half decks every time passed level 7 nearly always, and that always standing on 16 against a 10 passed levels 8 and 9 four times in ten, without counting anything. Now it's never, and once in 1,000 at level 9.
- **Guessing still gets through now and then:** 4 times in 100 for the decks left at level 7, and 10 and 13 in 100 for 16 against a 10 at levels 8 and 9. There are only a few such answers in a level. More than half right instead of at least half would make it about half as often, but then a good player who slips once fails more often too. Dividing by one and a half every time passes level 8 about once in 35 tries.
- **Somebody who gets everything right always passes.** The lines cost them nothing but time.
- **Taking every shoe for one deck** is the same as never dividing. Two answers in three about the decks left are right that way at level 7, and there are about 11 of them, so its count grade fails too.
- **Counting has to be close to perfect.** Missing one card in 100 passes level 4 three times in four, levels 6 and 7 about one time in five, level 8 one time in ten, and level 9 one time in 300.
- **At level 9 a try can take a while:** one in 20 goes on for about 135 hands, twice as long as usual, until everything that has a line has come up. Without waiting for it, somebody without the skill could pass whenever it didn't. After 240 hands it's enough: about 1 try in 500 gets there.

### A shoe that's picked

Levels 7 and 8 had 60 hands at first, and were as level 9 still is: one try in ten took 112 hands at level 8, and the longest 245. Measured on the real page, at its real speed, somebody who gets everything right needed 28 and 30 minutes for level 7, and 27 and 33 for level 8. These brought them to between 19 and 20 and a half:

- **At least 40 hands,** as at levels 1 to 5.
- **When something hasn't come up after 12 hands,** one of the shoes after that is shuffled until it does in it. One shoe in six has a count-based play that the chart gets wrong. A question about the decks left that's still missing by then is asked at the first chance, and one about the true count at every other.
- **Nobody waits for a skill once a grade isn't good enough.** Somebody who upsets the pit boss with every other bet never saw the end of a shoe, and went on for up to 459 hands.
- **Level 7 asks for 92% of the counts and of the bets,** and for the decks left a little more often.
- **Level 8 asks for the count after every other hand,** where it was one in four, and never ends before it has asked 20 times. Its mark is 95%. In 40 hands it would have asked about 16 times, and 95% of those is all of them: of 548 tries with one wrong count, 35 passed. Now one wrong count never fails it by itself. It comes to 24 seconds more.
- **Help that comes back, or is there at first, is there for 12 hands,** and not for 20 as at the other levels. Otherwise half of a level would be helped.

Who passes now, and who passed with 60 hands. The first rows are from 4,000 tries, and the last four from 20,000:

| Player | Level 7 before | Level 7 now | Level 8 before | Level 8 now |
|---|---|---|---|---|
| Everything right | Always | Always | Always | Always |
| Misses 1 card in 400 | 95% | 87% | 50% | 72% |
| Misses 1 card in 200 | 71% | 60% | 17% | 41% |
| Gets 1 answer in 100 wrong | 99% | 98% | 79% | 85% |
| Gets 3 answers in 100 wrong | 84% | 74% | 21% | 34% |
| Misses 1 card in 100 | 23.0% | 23.2% | 1.7% | 9.4% |
| Guesses the decks left | 7.4% | 3.9% | 1.6% | 4.2% |
| Guesses on 16 against a 10 | | | 8.7% | 9.8% |
| Never raises, never divides, or plays the chart alone | Never | Never | Never, or 1 in 1,000 | Never |

At level 7 a try is a little harder for a good counter, and a third shorter. Level 8 has become easier for everybody who slips now and then. One wrong count was let through before as well, but there were half as many cards again to miss. Somebody who misses one card in 100 still gets only four counts in five right there. With the running count back after the first try they need about five tries, where it was about 17.

**A second try, with the running count back,** played through the page's own code, by 500 to 900 players each who had failed the first one:

| Player | With 60 hands, 20 helped | With 40 hands, 20 helped | Now, 12 helped |
|---|---|---|---|
| Level 7, misses 1 card in 50 | 14.3% | 32.6% | 12.8% |
| Level 8, misses 1 card in 100 | 6% | 14% | 21%, and 7% with fewer count checks |
| Level 8, misses 1 card in 200 | 30% | | 54% |

**Which shoe is picked has to stay a secret.** In the first version it was always the last one. A reviewer played by the chart until then, and stood on everything in that one: it passed level 8 in 42 tries of 100. The same with the bets, on a second try at level 7, passed 29 of 100. Now it's any of the shoes that are left, by chance, and one that's picked for a count-based play has two hands in it where standing, or insuring, is wrong. The same tricks, each in whichever shoe suits it best:

| Trick | With 60 hands | With the last shoe picked | Now |
|---|---|---|---|
| Level 8: the chart, and in one shoe stands on everything and insures | 5% | 42% | 6% |
| Level 8: the same from hand 21 on | 2% | 15% | 3% |
| Level 8: the chart, and in the last shoe stands on 16 and 15 against a 10 | 7% | | 5% |
| Level 8: the chart, and insures whenever it's offered from hand 21 on | 3% | | 5% |
| Level 8: uses the help, then always stands on 12 against a 2 and a 3 | 12% | | 16% |
| Level 8: uses the help, then goes by whether more low or high cards are on the table for the five plays | 22% | | 28% |
| Level 8: the same, but counts the cards on the table and divides that by the decks left | 37% | | 46% |
| Level 7, second try: the smallest bet, and twice that all through one shoe | 6% | 29% | 9% |

Whoever does the three with 16%, 28% and 46% gets every count and every bet right, and knows all five hands. What's missing is the number for two of them, or taking the count they have in their head. Those are closer to the skill than to guessing. More count checks change nothing about any of these tricks, because all of them get the counts right.

**What a picked shoe costs:** about $40 a try at level 8, and nothing at level 7. Somebody who does everything right wins half a smallest bet in a try there with ordinary shoes, and loses one with these (15,000 tries of each). That isn't the dealer's doing: what the shoe is picked for is a 16 against a 10 or something like it, and nobody does well with those. A night at that level swings by $800 either way, and the weeks after it bring in at least $10,000, so nobody misses it. But it's no gift.

## Asking for the true count

The true count is only asked for when a player who gives the running count instead would be wrong. In Reno that's rare, because about one deck is left most of the time, and then both counts are the same. So in levels 6 and 7 it's asked for after every such hand, on top of the level's other checks. From level 8 a true count has to be exact and by half decks, so dividing matters far more often, and only the ordinary checks ask. Where it matters, half of them ask for the true count and half for the running count. If it were all of them, being asked for the running count would mean that it's close to 0.

20,000 tries for each row.

`npm run simulate true-counts -- --write`

<!-- true-counts -->

| Player | Level | True counts asked for, in a visit | Visits with only one | Of those, right | Would pass on the three grades alone | Passes |
| --- | --- | --- | --- | --- | --- | --- |
| Everything right | 6 | 2.6 | 23.7 ± 0.6% | 100.0% | 20,000 in 20,000 | 20,000 in 20,000 |
| Everything right | 7 | 1.9 | 41.0 ± 0.7% | 100.0% | 20,000 in 20,000 | 20,000 in 20,000 |
| Everything right | 8 | 3.9 | 4.8 ± 0.3% | 100.0% | 20,000 in 20,000 | 20,000 in 20,000 |
| Everything right | 9 | 3.3 | 16.5 ± 0.5% | 100.0% | 20,000 in 20,000 | 20,000 in 20,000 |
| Gives the running count | 6 | 2.6 | 23.7 ± 0.6% | 0.0% | 62.0 ± 0.7% | 0 in 20,000 |
| Gives the running count | 7 | 1.9 | 41.0 ± 0.7% | 0.0% | 66.2 ± 0.7% | 0 in 20,000 |
| Gives the running count | 8 | 3.9 | 4.8 ± 0.3% | 0.0% | 4.0 ± 0.3% | 0 in 20,000 |
| Gives the running count | 9 | 3.3 | 16.4 ± 0.5% | 0.0% | 0.2 ± 0.1% | 0 in 20,000 |
| Gives the running count, and misses 1 card in 100 | 6 | 2.6 | 23.7 ± 0.6% | 5.0% | 2.4 ± 0.2% | 0.2 ± 0.1% |
| Gives the running count, and misses 1 card in 100 | 7 | 1.9 | 40.9 ± 0.7% | 6.0% | 3.9 ± 0.3% | 0.4 ± 0.1% |
| Gives the running count, and misses 1 card in 100 | 8 | 3.9 | 4.8 ± 0.3% | 3.7% | 0.1 ± 0.0% | 6 in 20,000 |
| Gives the running count, and misses 1 card in 100 | 9 | 3.3 | 16.4 ± 0.5% | 4.8% | 0 in 20,000 | 0 in 20,000 |
| Misses 1 card in 100 | 6 | 2.6 | 23.7 ± 0.6% | 99.4% | 21.2 ± 0.6% | 21.2 ± 0.6% |
| Misses 1 card in 100 | 7 | 1.9 | 40.9 ± 0.7% | 98.8% | 23.9 ± 0.6% | 23.9 ± 0.6% |
| Misses 1 card in 100 | 8 | 3.9 | 4.8 ± 0.3% | 86.3% | 9.8 ± 0.4% | 9.8 ± 0.4% |
| Misses 1 card in 100 | 9 | 3.3 | 16.5 ± 0.5% | 87.2% | 0.4 ± 0.1% | 0.4 ± 0.1% |

<!-- end of true-counts -->

- Giving the running count instead is never right on those checks, for somebody who doesn't miss a card. By the three grades alone it passes level 6 more than half the time, and level 7 two times in three.
- Now and then it's right by a second mistake: missing a card brings the running count to what the true count was. That passes level 6 about one time in 500, and level 7 one in 250.
- **One is often all there is.** In levels 6 and 7 that's about one try in four, and then a single wrong answer fails it.

## The chance of going broke

The report card says how likely it is to go broke at this level, betting the way the player did, with the money they sat down with. The game can't play thousands of evenings to find out, so it works it out: it follows every amount the player could have, hand by hand, with how often each count comes, what it's worth, and where the count goes from there. Those numbers were measured once for each town, one small bet after another. They're in `src/progress/count-facts.ts`, and a test compares them with this table.

`npm run simulate count-facts -- --write`

<!-- count-facts -->

**Hot Springs**

| What one bet comes to | Share of hands |
| --- | --- |
| -4.0 | 0.03% |
| -3.0 | 0.15% |
| -2.0 | 4.17% |
| -1.0 | 43.67% |
| 0.0 | 8.44% |
| 1.0 | 32.59% |
| 1.5 | 4.65% |
| 2.0 | 6.06% |
| 3.0 | 0.20% |
| 4.0 | 0.05% |
| 5.0 | 0.01% |

| Count | Share of hands | Player’s edge | Next is 0 or lower | Next is +1 | Next is +2 | Next is +3 | Next is +4 | Next is +5 | Next is +6 or higher |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 or lower | 72.5% | -0.86% | 74.5% | 9.0% | 6.8% | 4.6% | 2.7% | 1.4% | 1.0% |
| +1 | 8.5% | 0.93% | 72.5% | 8.4% | 7.2% | 5.3% | 3.4% | 1.9% | 1.4% |
| +2 | 6.9% | 1.78% | 67.5% | 8.2% | 7.9% | 6.5% | 4.6% | 2.8% | 2.5% |
| +3 | 5.0% | 2.29% | 63.8% | 7.4% | 8.0% | 7.3% | 5.7% | 3.9% | 4.0% |
| +4 | 3.3% | 2.89% | 62.1% | 5.9% | 7.2% | 7.4% | 6.5% | 4.8% | 6.0% |
| +5 | 1.9% | 3.18% | 62.7% | 4.1% | 5.8% | 6.8% | 6.7% | 5.6% | 8.2% |
| +6 or higher | 1.8% | 4.14% | 67.9% | 1.8% | 3.2% | 4.5% | 5.4% | 5.4% | 11.8% |

**Reno**

| What one bet comes to | Share of hands |
| --- | --- |
| -3.0 | 0.04% |
| -2.0 | 3.15% |
| -1.0 | 44.78% |
| 0.0 | 8.68% |
| 1.0 | 34.05% |
| 1.5 | 4.57% |
| 2.0 | 4.68% |
| 3.0 | 0.05% |
| 4.0 | 0.01% |

| Count | Share of hands | Player’s edge | Next is 0 or lower | Next is +1 | Next is +2 | Next is +3 | Next is +4 | Next is +5 | Next is +6 or higher |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 or lower | 69.6% | -1.54% | 79.8% | 7.0% | 7.1% | 2.6% | 2.1% | 0.7% | 0.8% |
| +1 | 7.1% | -0.04% | 56.0% | 10.2% | 13.0% | 7.0% | 6.3% | 3.0% | 4.4% |
| +2 | 8.3% | 0.43% | 43.5% | 10.0% | 14.6% | 9.0% | 9.3% | 5.0% | 8.6% |
| +3 | 4.1% | 0.97% | 42.8% | 7.7% | 11.8% | 8.9% | 9.9% | 6.1% | 12.8% |
| +4 | 4.0% | 1.10% | 37.6% | 5.6% | 9.9% | 8.6% | 10.8% | 7.5% | 20.0% |
| +5 | 2.1% | 1.48% | 42.1% | 4.3% | 7.0% | 7.2% | 9.2% | 7.3% | 22.9% |
| +6 or higher | 4.8% | 2.43% | 48.8% | 1.6% | 3.1% | 4.0% | 5.8% | 5.9% | 30.9% |

**Las Vegas**

| What one bet comes to | Share of hands |
| --- | --- |
| -5.0 | 0.01% |
| -4.0 | 0.05% |
| -3.0 | 0.20% |
| -2.5 | 0.02% |
| -2.0 | 4.36% |
| -1.5 | 0.31% |
| -1.0 | 42.67% |
| -0.5 | 0.07% |
| 0.0 | 8.85% |
| 0.5 | 0.19% |
| 1.0 | 32.35% |
| 1.5 | 4.53% |
| 2.0 | 6.07% |
| 3.0 | 0.24% |
| 4.0 | 0.07% |
| 5.0 | 0.01% |

| Count | Share of hands | Player’s edge | Next is 0 or lower | Next is +1 | Next is +2 | Next is +3 | Next is +4 | Next is +5 | Next is +6 or higher |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 or lower | 70.4% | -1.01% | 85.9% | 8.3% | 4.0% | 1.0% | 0.5% | 0.2% | 0.2% |
| +1 | 9.9% | 0.48% | 43.6% | 22.5% | 20.1% | 7.6% | 4.1% | 1.1% | 1.0% |
| +2 | 7.9% | 0.99% | 27.8% | 16.4% | 23.9% | 14.1% | 10.2% | 3.7% | 3.9% |
| +3 | 3.8% | 1.50% | 22.5% | 8.7% | 19.3% | 16.0% | 16.8% | 7.5% | 9.1% |
| +4 | 3.2% | 1.97% | 21.9% | 4.4% | 12.1% | 12.7% | 18.2% | 10.9% | 19.8% |
| +5 | 1.5% | 2.37% | 28.9% | 1.7% | 6.0% | 7.7% | 14.9% | 11.2% | 29.7% |
| +6 or higher | 3.2% | 3.66% | 44.2% | 0.4% | 1.7% | 2.4% | 6.3% | 5.8% | 39.2% |

<!-- end of count-facts -->

And this is how close that gets. Each way of betting was played out 40,000 times, with the level's minimum cash and its number of hands. Then 100 other evenings of the same player got a report card each, and these are the chances on them. "A good count" is one that's good enough to raise the bet.

`npm run simulate going-broke -- --write`

<!-- going-broke -->

| Level | Bets | Goes broke | The report card says, on average | And on 9 evenings of 10 | Off by, in points |
| --- | --- | --- | --- | --- | --- |
| 3 | As taught | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 3 | 4 at every count | 16.5 ± 0.4% | 16.4% | 16.4% to 16.4% | -0.1 |
| 3 | 8 at every count | 49.4 ± 0.5% | 48.5% | 48.5% to 48.5% | -1.0 |
| 3 | 16 at every count | 73.8 ± 0.4% | 72.1% | 72.1% to 72.1% | -1.7 |
| 4 | As taught | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 4 | 4 at every count | 18 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 4 | 8 at every count | 8.1 ± 0.3% | 8.1% | 8.1% to 8.1% | 0.0 |
| 4 | 16 at every count | 38.4 ± 0.5% | 37.8% | 37.8% to 37.8% | -0.5 |
| 5 | As taught | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 5 | 4 at every count | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 5 | 8 at every count | 18 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 5 | 16 at every count | 8.1 ± 0.3% | 8.0% | 8.0% to 8.0% | -0.1 |
| 5 | 8 at a good count | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 5 | 20 at a good count | 0.5 ± 0.1% | 0.6% | 0.6% to 0.6% | 0.1 |
| 5 | 60 at a good count | 30.5 ± 0.5% | 30.5% | 30.7% to 30.9% | 0.0 |
| 6 | As taught | 0.2 ± 0.0% | 0.2% | 0.1% to 0.5% | 0.0 |
| 6 | 4 at every count | 2.1 ± 0.1% | 2.0% | 2.0% to 2.0% | -0.1 |
| 6 | 8 at every count | 25.6 ± 0.4% | 25.3% | 25.3% to 25.3% | -0.2 |
| 6 | 16 at every count | 57.7 ± 0.5% | 57.3% | 57.3% to 57.3% | -0.4 |
| 6 | 8 at a good count | 1.5 ± 0.1% | 1.4% | 0.7% to 2.0% | -0.1 |
| 6 | 20 at a good count | 27.9 ± 0.4% | 27.3% | 21.9% to 31.3% | -0.7 |
| 6 | 60 at a good count | 69.7 ± 0.5% | 68.3% | 64.1% to 71.3% | -1.4 |
| 7 | As taught | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 7 | 4 at every count | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 7 | 8 at every count | 8 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 7 | 16 at every count | 7.5 ± 0.3% | 7.4% | 7.4% to 7.4% | -0.1 |
| 7 | 8 at a good count | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 7 | 20 at a good count | 0.3 ± 0.1% | 0.3% | 0.1% to 0.6% | 0.0 |
| 7 | 60 at a good count | 24.6 ± 0.4% | 24.0% | 16.8% to 29.7% | -0.6 |
| 8 | As taught | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 8 | 4 at every count | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 8 | 8 at every count | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 8 | 16 at every count | 9 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 8 | 8 at a good count | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 8 | 20 at a good count | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 8 | 60 at a good count | 3.3 ± 0.2% | 3.3% | 3.4% to 3.4% | 0.0 |
| 9 | As taught | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 9 | 4 at every count | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 9 | 8 at every count | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 9 | 16 at every count | 0.5 ± 0.1% | 0.5% | 0.5% to 0.5% | 0.0 |
| 9 | 8 at a good count | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 9 | 20 at a good count | 0 in 40,000 | 0.0% | 0.0% to 0.0% | 0.0 |
| 9 | 60 at a good count | 6.7 ± 0.2% | 6.8% | 6.8% to 6.9% | 0.1 |

<!-- end of going-broke -->

- **On average it's within 2 points everywhere**, and within 1 point where it's under 30%. It's a little too low for somebody who bets a large part of what they have on every hand.
- **One evening's card can be off by 6 points**, for somebody who only bets big at good counts in Reno. All it has to go by is what they did, and the counts they met that evening leave gaps.
- It takes for granted that the player plays the chart. Wrong plays cost too, and that isn't in it.

## Heat

Heat is how suspicious the casino is of the player, and the pit boss shows it in four stages: a glance, coming closer, standing at the table, and picking up the phone. After that the player is thrown out.

**What counts as good.** This was written down on 2026-12-28, before the first run. A visit is 60 hands, at the tables of levels 7, 8 and 9: two decks with three other players, and four decks with four.

| | The player | What has to be true |
|---|---|---|
| 1 | Bets by the bet table, but never goes up more than one step at a time. Uses no lever | Never thrown out, and never sees the phone picked up. Not once, in any visit |
| 2 | Bets by the bet table to the letter, so the bet jumps when the count does. Uses no lever | Feels watched: at least half of all visits get a glance, and at least a quarter see the pit boss come closer |
| 3 | The same | Thrown out in no more than 1 visit in 20 |
| 4 | The same, but does something about it with a tip, a drink or a hand sat out. Never walks away | Thrown out in no more than 1 visit in 200, for no more than two tips a visit |
| 5 | The same as in 4 | Still wins more than someone who always bets the smallest |
| 6 | Goes from the smallest bet to eight times it and back, over and over, whatever the count. Uses no lever | Thrown out in at least 19 visits of 20, and half of them by hand 20. Never before hand 5, so that every stage can be seen |
| 7 | The same, with every lever except walking away | Still thrown out in at least 3 visits of 4 |
| 8 | Sits out every hand at a bad count, and bets eight times the smallest at a good one | Thrown out in at least half of all visits. Otherwise sitting out would be a way around everything |

**What came of it.** The first seven are true, at every one of the three levels. The eighth was about a player who can no longer exist: the dealer now wants to see some bets after two hands sat out, so nobody can skip every bad count. What that does instead is under the table. 200,000 visits for each row.

`npm run simulate heat -- --write`

<!-- heat -->

| Player | Level | Glance | Closer | At the table | On the phone | Thrown out | After which hand: middle, soonest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| One step at a time | 7 | 27.0 ± 0.2% | 17.0 ± 0.2% | 0 in 200,000 | 0 in 200,000 | 0 in 200,000 |  |
| One step at a time | 8 | 26.7 ± 0.2% | 16.8 ± 0.2% | 0 in 200,000 | 0 in 200,000 | 0 in 200,000 |  |
| One step at a time | 9 | 26.4 ± 0.2% | 17.0 ± 0.2% | 0 in 200,000 | 0 in 200,000 | 0 in 200,000 |  |
| By the bet table, to the letter | 7 | 99.8 ± 0.0% | 54.1 ± 0.2% | 16.7 ± 0.2% | 4.0 ± 0.1% | 3.5 ± 0.1% | 51, 23 |
| By the bet table, to the letter | 8 | 99.6 ± 0.0% | 50.1 ± 0.2% | 13.6 ± 0.2% | 2.1 ± 0.1% | 1.9 ± 0.1% | 51, 22 |
| By the bet table, to the letter | 9 | 93.8 ± 0.1% | 27.8 ± 0.2% | 1.6 ± 0.1% | 33 in 200,000 | 26 in 200,000 | 53, 35 |
| To the letter, with levers | 7 | 99.8 ± 0.0% | 54.1 ± 0.2% | 7.0 ± 0.1% | 32 in 200,000 | 0 in 200,000 |  |
| To the letter, with levers | 8 | 99.6 ± 0.0% | 50.1 ± 0.2% | 5.5 ± 0.1% | 12 in 200,000 | 0 in 200,000 |  |
| To the letter, with levers | 9 | 93.8 ± 0.1% | 27.8 ± 0.2% | 0.5 ± 0.0% | 0 in 200,000 | 0 in 200,000 |  |
| To the letter, walks when the phone is picked up | 7 | 99.8 ± 0.0% | 54.1 ± 0.2% | 16.7 ± 0.2% | 4.0 ± 0.1% | 0 in 200,000 |  |
| To the letter, walks when the phone is picked up | 8 | 99.6 ± 0.0% | 50.1 ± 0.2% | 13.6 ± 0.2% | 2.1 ± 0.1% | 0 in 200,000 |  |
| To the letter, walks when the phone is picked up | 9 | 93.8 ± 0.1% | 27.8 ± 0.2% | 1.6 ± 0.1% | 33 in 200,000 | 0 in 200,000 |  |
| From smallest to eight times, over and over | 7 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 12, 12 |
| From smallest to eight times, over and over | 8 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 12, 12 |
| From smallest to eight times, over and over | 9 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 12, 12 |
| Over and over, with every lever but walking | 7 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 27, 27 |
| Over and over, with every lever but walking | 8 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 27, 27 |
| Over and over, with every lever but walking | 9 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 200,000 in 200,000 | 27, 27 |
| Eight times at good counts, and no bet at bad ones as often as the dealer lets them | 7 | 199,945 in 200,000 | 73.5 ± 0.2% | 34.0 ± 0.2% | 11.9 ± 0.1% | 10.0 ± 0.1% | 52, 23 |
| Eight times at good counts, and no bet at bad ones as often as the dealer lets them | 8 | 199,946 in 200,000 | 74.3 ± 0.2% | 34.8 ± 0.2% | 12.5 ± 0.1% | 10.6 ± 0.1% | 51, 25 |
| Eight times at good counts, and no bet at bad ones as often as the dealer lets them | 9 | 99.3 ± 0.0% | 51.1 ± 0.2% | 12.5 ± 0.1% | 1.7 ± 0.1% | 1.5 ± 0.1% | 52, 24 |
| Only at good counts, with levers | 7 | 199,945 in 200,000 | 73.5 ± 0.2% | 34.0 ± 0.2% | 2.0 ± 0.1% | 8 in 200,000 | 58, 56 |
| Only at good counts, with levers | 8 | 199,946 in 200,000 | 74.3 ± 0.2% | 34.8 ± 0.2% | 2.1 ± 0.1% | 12 in 200,000 | 55, 46 |
| Only at good counts, with levers | 9 | 99.3 ± 0.0% | 51.1 ± 0.2% | 12.5 ± 0.1% | 0.1 ± 0.0% | 0 in 200,000 |  |
| To the letter, and leaves every table when the count is below 0 | 7 | 200,000 in 200,000 | 199,957 in 200,000 | 99.8 ± 0.0% | 99.7 ± 0.0% | 99.5 ± 0.0% | 21, 7 |
| To the letter, and leaves every table when the count is below 0 | 8 | 200,000 in 200,000 | 199,941 in 200,000 | 99.8 ± 0.0% | 99.6 ± 0.0% | 99.4 ± 0.0% | 21, 7 |
| To the letter, and leaves every table when the count is below 0 | 9 | 199,999 in 200,000 | 98.2 ± 0.1% | 95.5 ± 0.1% | 93.8 ± 0.1% | 92.0 ± 0.1% | 27, 7 |
| To the letter, and sits out every bad hand the dealer lets them | 7 | 99.6 ± 0.0% | 40.2 ± 0.2% | 7.9 ± 0.1% | 0.9 ± 0.0% | 0.7 ± 0.0% | 54, 29 |
| To the letter, and sits out every bad hand the dealer lets them | 8 | 99.3 ± 0.0% | 37.5 ± 0.2% | 6.1 ± 0.1% | 0.4 ± 0.0% | 0.3 ± 0.0% | 53, 33 |
| To the letter, and sits out every bad hand the dealer lets them | 9 | 91.7 ± 0.1% | 23.9 ± 0.2% | 0.5 ± 0.0% | 4 in 200,000 | 4 in 200,000 | 57, 56 |
| 1, 3, 7 and 15 instead of 1, 2, 4 and 8 | 7 | 199,981 in 200,000 | 94.0 ± 0.1% | 78.6 ± 0.2% | 54.4 ± 0.2% | 51.9 ± 0.2% | 42, 14 |
| 1, 3, 7 and 15 instead of 1, 2, 4 and 8 | 8 | 199,985 in 200,000 | 93.5 ± 0.1% | 77.6 ± 0.2% | 52.7 ± 0.2% | 50.1 ± 0.2% | 42, 14 |
| 1, 3, 7 and 15 instead of 1, 2, 4 and 8 | 9 | 99.5 ± 0.0% | 78.1 ± 0.2% | 47.1 ± 0.2% | 15.6 ± 0.2% | 14.5 ± 0.2% | 46, 13 |
| Always the smallest | 7 | 4.8 ± 0.1% | 1.9 ± 0.1% | 0 in 200,000 | 0 in 200,000 | 0 in 200,000 |  |
| Always the smallest | 8 | 4.8 ± 0.1% | 1.9 ± 0.1% | 0 in 200,000 | 0 in 200,000 | 0 in 200,000 |  |
| Always the smallest | 9 | 6.3 ± 0.1% | 2.7 ± 0.1% | 0 in 200,000 | 0 in 200,000 | 0 in 200,000 |  |

| Player | Level | Wins per 100 hands, tips paid | Jumps in a visit | Hands sat out | Drinks | Tips | Tables left | Early shuffles |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| One step at a time | 7 | 0.09 ± 0.13 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| One step at a time | 8 | 0.48 ± 0.12 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| One step at a time | 9 | 0.99 ± 0.14 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| By the bet table, to the letter | 7 | 0.61 ± 0.19 | 4.90 | 0.00 | 0.00 | 0.00 | 0.00 | 0.34 |
| By the bet table, to the letter | 8 | 1.26 ± 0.18 | 4.52 | 0.00 | 0.00 | 0.00 | 0.00 | 0.26 |
| By the bet table, to the letter | 9 | 1.41 ± 0.17 | 2.41 | 0.00 | 0.00 | 0.00 | 0.00 | 0.01 |
| To the letter, with levers | 7 | 0.62 ± 0.19 | 4.84 | 2.25 | 0.06 | 0.00 | 0.00 | 0.05 |
| To the letter, with levers | 8 | 1.26 ± 0.18 | 4.47 | 2.09 | 0.04 | 0.00 | 0.00 | 0.03 |
| To the letter, with levers | 9 | 1.43 ± 0.17 | 2.39 | 1.22 | 0.00 | 0.00 | 0.00 | 0.00 |
| To the letter, walks when the phone is picked up | 7 | 0.61 ± 0.19 | 4.90 | 0.00 | 0.00 | 0.00 | 0.00 | 0.30 |
| To the letter, walks when the phone is picked up | 8 | 1.25 ± 0.18 | 4.52 | 0.00 | 0.00 | 0.00 | 0.00 | 0.24 |
| To the letter, walks when the phone is picked up | 9 | 1.41 ± 0.17 | 2.41 | 0.00 | 0.00 | 0.00 | 0.00 | 0.01 |
| From smallest to eight times, over and over | 7 | -3.88 ± 0.84 | 6.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1.72 |
| From smallest to eight times, over and over | 8 | -3.57 ± 0.82 | 6.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1.71 |
| From smallest to eight times, over and over | 9 | -1.71 ± 0.83 | 6.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1.00 |
| Over and over, with every lever but walking | 7 | -24.85 ± 0.45 | 10.00 | 7.00 | 7.00 | 6.00 | 0.00 | 2.73 |
| Over and over, with every lever but walking | 8 | -24.45 ± 0.44 | 10.00 | 7.00 | 7.00 | 6.00 | 0.00 | 2.72 |
| Over and over, with every lever but walking | 9 | -23.11 ± 0.52 | 10.00 | 7.00 | 7.00 | 6.00 | 0.00 | 1.97 |
| Eight times at good counts, and no bet at bad ones as often as the dealer lets them | 7 | 1.10 ± 0.25 | 5.59 | 15.68 | 0.00 | 0.00 | 0.00 | 0.80 |
| Eight times at good counts, and no bet at bad ones as often as the dealer lets them | 8 | 1.76 ± 0.24 | 5.57 | 15.66 | 0.00 | 0.00 | 0.00 | 0.80 |
| Eight times at good counts, and no bet at bad ones as often as the dealer lets them | 9 | 2.02 ± 0.24 | 3.78 | 15.54 | 0.00 | 0.00 | 0.00 | 0.16 |
| Only at good counts, with levers | 7 | 1.09 ± 0.25 | 5.70 | 15.93 | 0.54 | 0.01 | 0.00 | 0.52 |
| Only at good counts, with levers | 8 | 1.80 ± 0.25 | 5.68 | 15.93 | 0.55 | 0.01 | 0.00 | 0.49 |
| Only at good counts, with levers | 9 | 2.04 ± 0.24 | 3.79 | 15.56 | 0.14 | 0.00 | 0.00 | 0.09 |
| To the letter, and leaves every table when the count is below 0 | 7 | 1.44 ± 0.34 | 2.52 | 0.00 | 0.00 | 0.00 | 7.09 | 0.47 |
| To the letter, and leaves every table when the count is below 0 | 8 | 2.28 ± 0.32 | 2.18 | 0.00 | 0.00 | 0.00 | 7.16 | 0.45 |
| To the letter, and leaves every table when the count is below 0 | 9 | 2.54 ± 0.26 | 1.29 | 0.00 | 0.00 | 0.00 | 8.09 | 0.21 |
| To the letter, and sits out every bad hand the dealer lets them | 7 | 0.89 ± 0.19 | 4.34 | 15.91 | 0.00 | 0.00 | 0.00 | 0.12 |
| To the letter, and sits out every bad hand the dealer lets them | 8 | 1.43 ± 0.18 | 3.98 | 15.91 | 0.00 | 0.00 | 0.00 | 0.08 |
| To the letter, and sits out every bad hand the dealer lets them | 9 | 1.43 ± 0.17 | 2.15 | 15.54 | 0.00 | 0.00 | 0.00 | 0.00 |
| 1, 3, 7 and 15 instead of 1, 2, 4 and 8 | 7 | 0.45 ± 0.22 | 9.17 | 0.00 | 0.00 | 0.00 | 0.00 | 2.07 |
| 1, 3, 7 and 15 instead of 1, 2, 4 and 8 | 8 | 0.96 ± 0.21 | 9.15 | 0.00 | 0.00 | 0.00 | 0.00 | 2.02 |
| 1, 3, 7 and 15 instead of 1, 2, 4 and 8 | 9 | 1.56 ± 0.20 | 7.13 | 0.00 | 0.00 | 0.00 | 0.00 | 0.77 |
| Always the smallest | 7 | -0.79 ± 0.06 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| Always the smallest | 8 | -0.68 ± 0.06 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| Always the smallest | 9 | -0.32 ± 0.06 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| To the letter, with nobody watching | 7 | 0.65 ± 0.19 | 4.92 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| To the letter, with nobody watching | 8 | 1.29 ± 0.18 | 4.54 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| To the letter, with nobody watching | 9 | 1.41 ± 0.17 | 2.41 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |

<!-- end of heat -->

| | What had to be true | Two decks, levels 7 and 8 | Four decks, level 9 |
|---|---|---|---|
| 1 | One step at a time: never thrown out, no phone | 0 in 400,000 | 0 in 200,000 |
| 2 | To the letter: a glance in half of all visits, closer in a quarter | 99.8% and 99.6%, then 54% and 50% | 94%, then 28% |
| 3 | To the letter, no levers: thrown out at most 1 visit in 20 | 3.5% and 1.9%, so 1 in 28 and 1 in 53 | 26 in 200,000 |
| 4 | To the letter, with levers: at most 1 in 200, and at most two tips | 0 in 400,000, and next to no tips | 0 in 200,000 |
| 5 | The same, and wins more than the smallest bet always | +0.62 and +1.26 against −0.79 and −0.68 | +1.43 against −0.32 |
| 6 | Smallest to eight times, over and over: thrown out 19 times in 20, half by hand 20, never before hand 5 | Always, after hand 12 | Always, after hand 12 |
| 7 | The same with every lever but walking: 3 times in 4 | Always, after hand 27 | Always, after hand 27 |
| 8 | No bet at bad counts, eight times at good ones: at least half | Can't be done any more. The nearest to it: 10% and 11% | The nearest to it: 1.5% |

- **Playing exactly as taught is watched, and hardly ever ends at the door.** The count jumps by itself, so a bet table followed to the letter jumps about 5 times in a visit to Reno and 2 or 3 times on the Strip. Each jump gets a look. When it does end at the door, half of those times it's after hand 50.
- **There's always a way to prevent it, and it costs next to nothing.** With a lever now and then the player in these runs sat out about 2 hands in Reno, and hardly ever ordered a drink or tipped. They win as much as with nobody watching.
- **Going up one step at a time is always safe**, and it's still a right bet, because anything from twice the smallest up is right at a good count. It does win less: about 0.5 to 0.8 bets fewer per 100 hands in Reno.
- **An early shuffle hurts a right player very little**: about one visit in four to three has one.
- **The first try missed two of the eight.** With a two-step jump at 16 instead of 12 and nothing for repeating, a bet table followed to the letter ended at the door in 8.6% of visits to Reno, and a jumper who used every lever was never thrown out at all. So single jumps became cheaper, every jump now adds to the next one, levers wear out, and a second phone call is shorter than the first.
- **Sitting out is a lever, and no way to play.** A player who sits out every bad hand the dealer lets them, about one in four, wins 0.9 instead of 0.6 at level 7, 1.4 instead of 1.3 at level 8, and the same at level 9. That's what the eighth line was there for.
- **Reviewers found three ways around heat**, and the rules changed twice more. Players who bet as they're taught come out as before. These are the numbers at level 8, where the bet table to the letter wins 1.26:

| What they did | Before: thrown out, and wins per 100 hands | Now | What changed |
|---|---|---|---|
| Leave every table when the count is below 0 | Never, 3.2 | 99%, 2.3 | Leaving before ten hands is a hurry, like leaving right after a shuffle. A longer stay makes up for half of one |
| Sit out two bad hands of three | 1 in 5,000, 1.8 | 1 in 300, 1.4 | After two, the dealer wants to see three bets for each |
| Bet 1, 3, 7 and 15 instead of 1, 2, 4 and 8 | Never, 1.8 | 50%, 1.0 | A jump is more than twice the last bet, whatever the steps of the bet table are |

  The numbers for before are the first reviewer's own, from fewer visits. Leaving still pays, because walking away is always safe. But it costs the player a new table every few hands, and it doesn't last.

**Other tables**, 40,000 visits for each row:

`npm run simulate heat-elsewhere -- --write`

<!-- heat-elsewhere -->

| Table | Player | Glance | Closer | At the table | On the phone | Thrown out | After which hand: middle, soonest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| One deck, two others | One step at a time | 20.8 ± 0.4% | 11.5 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| One deck, two others | By the bet table, to the letter | 39,994 in 40,000 | 88.3 ± 0.3% | 59.8 ± 0.5% | 27.3 ± 0.4% | 25.2 ± 0.4% | 48, 18 |
| One deck, two others | To the letter, with levers | 39,994 in 40,000 | 88.3 ± 0.3% | 33.5 ± 0.5% | 0.9 ± 0.1% | 0 in 40,000 |  |
| Two decks, alone | One step at a time | 28.8 ± 0.5% | 19.3 ± 0.4% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| Two decks, alone | By the bet table, to the letter | 93.6 ± 0.2% | 29.6 ± 0.5% | 2.0 ± 0.1% | 0.1 ± 0.0% | 0.1 ± 0.0% | 54, 28 |
| Two decks, alone | To the letter, with levers | 93.6 ± 0.2% | 29.6 ± 0.5% | 2.0 ± 0.1% | 0 in 40,000 | 0 in 40,000 |  |
| Two decks, two others | One step at a time | 27.9 ± 0.4% | 18.0 ± 0.4% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| Two decks, two others | By the bet table, to the letter | 99.1 ± 0.1% | 42.3 ± 0.5% | 8.2 ± 0.3% | 0.8 ± 0.1% | 0.7 ± 0.1% | 51, 24 |
| Two decks, two others | To the letter, with levers | 99.1 ± 0.1% | 42.3 ± 0.5% | 3.0 ± 0.2% | 0 in 40,000 | 0 in 40,000 |  |
| Two decks, two others, twice as long | One step at a time | 45.5 ± 0.5% | 36.2 ± 0.5% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| Two decks, two others, twice as long | By the bet table, to the letter | 39,997 in 40,000 | 71.6 ± 0.5% | 35.4 ± 0.5% | 7.5 ± 0.3% | 7.2 ± 0.3% | 94, 24 |
| Two decks, two others, twice as long | To the letter, with levers | 39,997 in 40,000 | 71.6 ± 0.5% | 23.1 ± 0.4% | 0.2 ± 0.0% | 0 in 40,000 |  |
| Four decks, alone | One step at a time | 25.1 ± 0.4% | 13.6 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| Four decks, alone | By the bet table, to the letter | 66.4 ± 0.5% | 17.3 ± 0.4% | 0.1 ± 0.0% | 0 in 40,000 | 0 in 40,000 |  |
| Four decks, alone | To the letter, with levers | 66.4 ± 0.5% | 17.3 ± 0.4% | 0.1 ± 0.0% | 0 in 40,000 | 0 in 40,000 |  |
| Six decks, two others | One step at a time | 19.8 ± 0.4% | 12.7 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| Six decks, two others | By the bet table, to the letter | 58.9 ± 0.5% | 15.0 ± 0.4% | 10 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| Six decks, two others | To the letter, with levers | 58.9 ± 0.5% | 15.0 ± 0.4% | 1 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| The last night by the bet table, 160 hands | One step at a time | 51.6 ± 0.5% | 43.1 ± 0.5% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| The last night by the bet table, 160 hands | By the bet table, to the letter | 39,983 in 40,000 | 59.1 ± 0.5% | 18.5 ± 0.4% | 0.8 ± 0.1% | 0.8 ± 0.1% | 129, 36 |
| The last night by the bet table, 160 hands | To the letter, with levers | 39,983 in 40,000 | 59.1 ± 0.5% | 11.6 ± 0.3% | 2 in 40,000 | 0 in 40,000 |  |
| The last night with 16 at +5, 90 hands | One step at a time | 40.7 ± 0.5% | 31.1 ± 0.5% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| The last night with 16 at +5, 90 hands | By the bet table, to the letter | 98.8 ± 0.1% | 54.9 ± 0.5% | 17.6 ± 0.4% | 0.6 ± 0.1% | 0.6 ± 0.1% | 73, 34 |
| The last night with 16 at +5, 90 hands | To the letter, with levers | 98.8 ± 0.1% | 54.9 ± 0.5% | 12.4 ± 0.3% | 3 in 40,000 | 0 in 40,000 |  |

<!-- end of heat-elsewhere -->

- **One deck is the exception.** Its true count swings so wildly that following the table to the letter ends at the door 1 time in 4 without a lever, and never with one. No level has heat at one deck. Free Play can, but the bets go by the running count there: see [Heat in Free Play](#heat-in-free-play).
- **With six decks, or alone at four, hardly anybody gets past "closer".** The count moves slowly there.
- **The longer a visit, the more it matters.** Twice as long in Reno is about ten times as risky without a lever. With one it's still never. On very long visits, 600 hands and more at one table, the levers wear out, and then the only way is to walk.
- **On the last night**, Earl's advice to bet 16 at +5 isn't a problem. 16 is one more step above 8.

## One card gone

What it does to the player's edge when a single card has left the deck: the reason that low cards count +1. One deck in Hot Springs, a full shuffle before every hand with that card taken out, the taught chart, and always the same bet. The published figures beside it are in [section 10 of counting-math.md](counting-math.md#what-each-cards-leaving-is-worth).

`npm run simulate one-card-gone -- --write`

<!-- one-card-gone -->

| Gone | Hi-Lo counts it | The player’s edge then | Changed by |
| --- | --- | --- | --- |
| Nothing |  | -0.06 ± 0.04% |  |
| A 2 | +1 | 0.30 ± 0.03% | +0.36 ± 0.06 |
| A 3 | +1 | 0.37 ± 0.04% | +0.43 ± 0.06 |
| A 4 | +1 | 0.50 ± 0.04% | +0.56 ± 0.06 |
| A 5 | +1 | 0.63 ± 0.04% | +0.68 ± 0.06 |
| A 6 | +1 | 0.41 ± 0.04% | +0.46 ± 0.06 |
| A 7 | 0 | 0.19 ± 0.04% | +0.25 ± 0.06 |
| A 8 | 0 | -0.06 ± 0.03% | +0.00 ± 0.06 |
| A 9 | 0 | -0.26 ± 0.04% | -0.20 ± 0.06 |
| A 10 | −1 | -0.59 ± 0.04% | -0.54 ± 0.06 |
| An ace | −1 | -0.59 ± 0.04% | -0.53 ± 0.06 |

<!-- end of one-card-gone -->

A 5 is worth the most and an 8 nothing at all, which is what makes 2 through 6, 7 through 9, and tens and aces three groups.

## Every table in Free Play

What each count is worth at every table that can be picked in Free Play, to somebody who plays by the chart and the count, alone at the table and always with the same bet. Free Play's bet tables go by this. With one deck it's the running count, as in Hot Springs.

`npm run simulate every-table -- --write`

<!-- every-table -->

**By the running count**

| Game | Blackjack pays | 0 | +1 | +2 | +3 | +4 | +5 | +6 | +7 | +8 or higher |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 deck, H17, DAS | 3 to 2 | 0.04 ± 0.04% | 0.92 ± 0.08% | 1.69 ± 0.08% | 2.59 ± 0.10% | 3.42 ± 0.12% | 4.29 ± 0.16% | 5.38 ± 0.24% | 5.96 ± 0.31% | 7.06 ± 0.41% |
| 1 deck, H17, DAS | 6 to 5 | -1.36 ± 0.04% | -0.58 ± 0.08% | 0.09 ± 0.08% | 0.88 ± 0.10% | 1.59 ± 0.12% | 2.33 ± 0.16% | 3.27 ± 0.23% | 3.71 ± 0.30% | 4.59 ± 0.40% |
| 1 deck, H17, no DAS | 3 to 2 | -0.10 ± 0.04% | 0.76 ± 0.08% | 1.54 ± 0.08% | 2.43 ± 0.10% | 3.27 ± 0.12% | 4.19 ± 0.15% | 5.24 ± 0.24% | 5.86 ± 0.31% | 6.96 ± 0.41% |
| 1 deck, H17, no DAS | 6 to 5 | -1.49 ± 0.04% | -0.74 ± 0.07% | -0.06 ± 0.08% | 0.72 ± 0.09% | 1.44 ± 0.12% | 2.23 ± 0.15% | 3.14 ± 0.23% | 3.62 ± 0.30% | 4.49 ± 0.40% |
| 1 deck, H17, DAS, double 10 or 11 only | 3 to 2 | -0.26 ± 0.04% | 0.56 ± 0.07% | 1.30 ± 0.08% | 2.18 ± 0.10% | 2.95 ± 0.12% | 3.86 ± 0.16% | 4.87 ± 0.24% | 5.46 ± 0.31% | 6.63 ± 0.41% |
| 1 deck, H17, DAS, double 10 or 11 only | 6 to 5 | -1.65 ± 0.04% | -0.94 ± 0.07% | -0.30 ± 0.07% | 0.47 ± 0.09% | 1.12 ± 0.11% | 1.90 ± 0.15% | 2.76 ± 0.23% | 3.22 ± 0.30% | 4.15 ± 0.40% |
| 1 deck, H17, no DAS, double 10 or 11 only | 3 to 2 | -0.37 ± 0.04% | 0.43 ± 0.07% | 1.18 ± 0.07% | 2.05 ± 0.09% | 2.83 ± 0.12% | 3.77 ± 0.15% | 4.76 ± 0.23% | 5.41 ± 0.31% | 6.53 ± 0.41% |
| 1 deck, H17, no DAS, double 10 or 11 only | 6 to 5 | -1.77 ± 0.04% | -1.07 ± 0.07% | -0.42 ± 0.07% | 0.34 ± 0.09% | 1.00 ± 0.11% | 1.81 ± 0.15% | 2.66 ± 0.23% | 3.17 ± 0.31% | 4.06 ± 0.40% |
| 1 deck, S17, DAS | 3 to 2 | 0.23 ± 0.04% | 1.09 ± 0.08% | 1.83 ± 0.08% | 2.76 ± 0.09% | 3.58 ± 0.12% | 4.40 ± 0.16% | 5.52 ± 0.24% | 6.13 ± 0.31% | 7.15 ± 0.41% |
| 1 deck, S17, DAS | 6 to 5 | -1.17 ± 0.04% | -0.41 ± 0.08% | 0.24 ± 0.08% | 1.05 ± 0.09% | 1.76 ± 0.11% | 2.44 ± 0.16% | 3.42 ± 0.23% | 3.89 ± 0.31% | 4.67 ± 0.40% |
| 1 deck, S17, no DAS | 3 to 2 | 0.09 ± 0.04% | 0.94 ± 0.08% | 1.69 ± 0.08% | 2.60 ± 0.09% | 3.43 ± 0.11% | 4.30 ± 0.15% | 5.39 ± 0.23% | 6.03 ± 0.32% | 7.04 ± 0.41% |
| 1 deck, S17, no DAS | 6 to 5 | -1.30 ± 0.04% | -0.56 ± 0.07% | 0.09 ± 0.07% | 0.89 ± 0.09% | 1.60 ± 0.11% | 2.34 ± 0.15% | 3.28 ± 0.23% | 3.79 ± 0.31% | 4.57 ± 0.40% |
| 1 deck, S17, DAS, double 10 or 11 only | 3 to 2 | -0.07 ± 0.04% | 0.74 ± 0.07% | 1.45 ± 0.07% | 2.35 ± 0.09% | 3.13 ± 0.12% | 3.99 ± 0.16% | 5.03 ± 0.23% | 5.66 ± 0.31% | 6.71 ± 0.41% |
| 1 deck, S17, DAS, double 10 or 11 only | 6 to 5 | -1.46 ± 0.04% | -0.76 ± 0.07% | -0.14 ± 0.07% | 0.65 ± 0.09% | 1.30 ± 0.11% | 2.03 ± 0.15% | 2.92 ± 0.23% | 3.42 ± 0.30% | 4.23 ± 0.40% |
| 1 deck, S17, no DAS, double 10 or 11 only | 3 to 2 | -0.17 ± 0.04% | 0.62 ± 0.07% | 1.34 ± 0.07% | 2.23 ± 0.09% | 3.01 ± 0.11% | 3.90 ± 0.15% | 4.92 ± 0.23% | 5.60 ± 0.32% | 6.61 ± 0.41% |
| 1 deck, S17, no DAS, double 10 or 11 only | 6 to 5 | -1.57 ± 0.04% | -0.88 ± 0.07% | -0.26 ± 0.07% | 0.52 ± 0.09% | 1.18 ± 0.11% | 1.94 ± 0.15% | 2.81 ± 0.23% | 3.35 ± 0.31% | 4.14 ± 0.40% |

**By the true count**

| Game | Blackjack pays | 0 | +1 | +2 | +3 | +4 | +5 | +6 | +7 | +8 or higher |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2 decks, H17, DAS | 3 to 2 | -0.28 ± 0.05% | 0.39 ± 0.08% | 0.91 ± 0.08% | 1.41 ± 0.11% | 1.98 ± 0.12% | 2.62 ± 0.16% | 3.01 ± 0.17% | 3.78 ± 0.22% | 4.59 ± 0.13% |
| 2 decks, H17, DAS | 6 to 5 | -1.66 ± 0.05% | -1.06 ± 0.08% | -0.61 ± 0.08% | -0.17 ± 0.11% | 0.33 ± 0.12% | 0.89 ± 0.15% | 1.22 ± 0.16% | 1.91 ± 0.22% | 2.57 ± 0.13% |
| 2 decks, H17, no DAS | 3 to 2 | -0.43 ± 0.05% | 0.22 ± 0.08% | 0.75 ± 0.08% | 1.25 ± 0.11% | 1.81 ± 0.12% | 2.45 ± 0.15% | 2.84 ± 0.16% | 3.63 ± 0.23% | 4.42 ± 0.13% |
| 2 decks, H17, no DAS | 6 to 5 | -1.81 ± 0.05% | -1.23 ± 0.08% | -0.76 ± 0.08% | -0.33 ± 0.11% | 0.17 ± 0.11% | 0.72 ± 0.15% | 1.05 ± 0.16% | 1.76 ± 0.22% | 2.41 ± 0.13% |
| 2 decks, H17, DAS, double 10 or 11 only | 3 to 2 | -0.52 ± 0.05% | 0.11 ± 0.08% | 0.59 ± 0.08% | 1.08 ± 0.11% | 1.63 ± 0.11% | 2.24 ± 0.15% | 2.66 ± 0.16% | 3.34 ± 0.21% | 4.12 ± 0.13% |
| 2 decks, H17, DAS, double 10 or 11 only | 6 to 5 | -1.90 ± 0.05% | -1.35 ± 0.08% | -0.92 ± 0.08% | -0.49 ± 0.10% | -0.02 ± 0.11% | 0.51 ± 0.15% | 0.87 ± 0.16% | 1.47 ± 0.21% | 2.10 ± 0.13% |
| 2 decks, H17, no DAS, double 10 or 11 only | 3 to 2 | -0.65 ± 0.05% | -0.03 ± 0.08% | 0.47 ± 0.08% | 0.96 ± 0.10% | 1.50 ± 0.11% | 2.11 ± 0.15% | 2.50 ± 0.16% | 3.22 ± 0.22% | 3.99 ± 0.13% |
| 2 decks, H17, no DAS, double 10 or 11 only | 6 to 5 | -2.03 ± 0.05% | -1.48 ± 0.08% | -1.04 ± 0.08% | -0.62 ± 0.10% | -0.15 ± 0.11% | 0.38 ± 0.14% | 0.72 ± 0.16% | 1.36 ± 0.21% | 1.97 ± 0.13% |
| 2 decks, S17, DAS | 3 to 2 | -0.08 ± 0.05% | 0.57 ± 0.08% | 1.06 ± 0.08% | 1.55 ± 0.11% | 2.11 ± 0.11% | 2.77 ± 0.16% | 3.17 ± 0.16% | 3.91 ± 0.22% | 4.69 ± 0.13% |
| 2 decks, S17, DAS | 6 to 5 | -1.46 ± 0.05% | -0.88 ± 0.08% | -0.45 ± 0.08% | -0.02 ± 0.11% | 0.47 ± 0.11% | 1.04 ± 0.16% | 1.39 ± 0.16% | 2.04 ± 0.21% | 2.67 ± 0.13% |
| 2 decks, S17, no DAS | 3 to 2 | -0.22 ± 0.05% | 0.41 ± 0.08% | 0.91 ± 0.08% | 1.39 ± 0.11% | 1.96 ± 0.11% | 2.62 ± 0.16% | 2.99 ± 0.16% | 3.74 ± 0.22% | 4.51 ± 0.13% |
| 2 decks, S17, no DAS | 6 to 5 | -1.61 ± 0.05% | -1.05 ± 0.08% | -0.60 ± 0.08% | -0.18 ± 0.11% | 0.32 ± 0.11% | 0.89 ± 0.15% | 1.20 ± 0.16% | 1.88 ± 0.22% | 2.50 ± 0.13% |
| 2 decks, S17, DAS, double 10 or 11 only | 3 to 2 | -0.31 ± 0.05% | 0.30 ± 0.08% | 0.77 ± 0.08% | 1.24 ± 0.10% | 1.79 ± 0.11% | 2.41 ± 0.16% | 2.81 ± 0.16% | 3.46 ± 0.21% | 4.24 ± 0.13% |
| 2 decks, S17, DAS, double 10 or 11 only | 6 to 5 | -1.69 ± 0.05% | -1.16 ± 0.08% | -0.74 ± 0.08% | -0.34 ± 0.10% | 0.14 ± 0.11% | 0.68 ± 0.15% | 1.03 ± 0.16% | 1.60 ± 0.21% | 2.23 ± 0.12% |
| 2 decks, S17, no DAS, double 10 or 11 only | 3 to 2 | -0.43 ± 0.05% | 0.16 ± 0.08% | 0.65 ± 0.08% | 1.11 ± 0.10% | 1.67 ± 0.11% | 2.29 ± 0.15% | 2.66 ± 0.16% | 3.33 ± 0.22% | 4.11 ± 0.13% |
| 2 decks, S17, no DAS, double 10 or 11 only | 6 to 5 | -1.81 ± 0.05% | -1.29 ± 0.08% | -0.86 ± 0.08% | -0.46 ± 0.10% | 0.02 ± 0.11% | 0.56 ± 0.15% | 0.88 ± 0.15% | 1.47 ± 0.21% | 2.10 ± 0.12% |
| 4 decks, H17, DAS | 3 to 2 | -0.33 ± 0.05% | 0.21 ± 0.07% | 0.73 ± 0.08% | 1.33 ± 0.12% | 1.80 ± 0.12% | 2.38 ± 0.18% | 2.95 ± 0.20% | 3.58 ± 0.26% | 4.46 ± 0.19% |
| 4 decks, H17, DAS | 6 to 5 | -1.71 ± 0.05% | -1.24 ± 0.07% | -0.78 ± 0.08% | -0.24 ± 0.12% | 0.16 ± 0.12% | 0.67 ± 0.18% | 1.18 ± 0.19% | 1.75 ± 0.26% | 2.46 ± 0.19% |
| 4 decks, H17, no DAS | 3 to 2 | -0.48 ± 0.05% | 0.04 ± 0.07% | 0.56 ± 0.08% | 1.20 ± 0.12% | 1.64 ± 0.12% | 2.20 ± 0.18% | 2.80 ± 0.19% | 3.38 ± 0.27% | 4.26 ± 0.19% |
| 4 decks, H17, no DAS | 6 to 5 | -1.86 ± 0.05% | -1.41 ± 0.07% | -0.95 ± 0.08% | -0.38 ± 0.12% | 0.00 ± 0.12% | 0.49 ± 0.17% | 1.03 ± 0.18% | 1.55 ± 0.27% | 2.27 ± 0.18% |
| 4 decks, H17, DAS, double 10 or 11 only | 3 to 2 | -0.55 ± 0.05% | -0.05 ± 0.07% | 0.43 ± 0.08% | 1.03 ± 0.12% | 1.49 ± 0.11% | 2.05 ± 0.17% | 2.56 ± 0.19% | 3.14 ± 0.26% | 4.09 ± 0.19% |
| 4 decks, H17, DAS, double 10 or 11 only | 6 to 5 | -1.93 ± 0.05% | -1.50 ± 0.07% | -1.08 ± 0.08% | -0.54 ± 0.12% | -0.15 ± 0.11% | 0.34 ± 0.17% | 0.79 ± 0.18% | 1.32 ± 0.25% | 2.10 ± 0.19% |
| 4 decks, H17, no DAS, double 10 or 11 only | 3 to 2 | -0.67 ± 0.05% | -0.19 ± 0.07% | 0.29 ± 0.08% | 0.92 ± 0.12% | 1.34 ± 0.11% | 1.91 ± 0.18% | 2.46 ± 0.18% | 3.02 ± 0.26% | 3.94 ± 0.18% |
| 4 decks, H17, no DAS, double 10 or 11 only | 6 to 5 | -2.05 ± 0.05% | -1.64 ± 0.06% | -1.22 ± 0.07% | -0.65 ± 0.11% | -0.30 ± 0.11% | 0.20 ± 0.17% | 0.69 ± 0.18% | 1.20 ± 0.26% | 1.95 ± 0.18% |
| 4 decks, S17, DAS | 3 to 2 | -0.11 ± 0.05% | 0.39 ± 0.07% | 0.92 ± 0.08% | 1.47 ± 0.12% | 1.96 ± 0.12% | 2.56 ± 0.18% | 3.10 ± 0.19% | 3.62 ± 0.25% | 4.64 ± 0.18% |
| 4 decks, S17, DAS | 6 to 5 | -1.49 ± 0.05% | -1.05 ± 0.07% | -0.59 ± 0.08% | -0.10 ± 0.12% | 0.32 ± 0.12% | 0.85 ± 0.17% | 1.33 ± 0.19% | 1.79 ± 0.25% | 2.64 ± 0.18% |
| 4 decks, S17, no DAS | 3 to 2 | -0.26 ± 0.05% | 0.23 ± 0.07% | 0.75 ± 0.08% | 1.33 ± 0.12% | 1.80 ± 0.12% | 2.39 ± 0.17% | 2.94 ± 0.18% | 3.46 ± 0.26% | 4.44 ± 0.18% |
| 4 decks, S17, no DAS | 6 to 5 | -1.64 ± 0.05% | -1.22 ± 0.07% | -0.76 ± 0.08% | -0.25 ± 0.12% | 0.16 ± 0.12% | 0.68 ± 0.17% | 1.17 ± 0.18% | 1.63 ± 0.26% | 2.45 ± 0.18% |
| 4 decks, S17, DAS, double 10 or 11 only | 3 to 2 | -0.32 ± 0.05% | 0.16 ± 0.07% | 0.63 ± 0.08% | 1.20 ± 0.11% | 1.67 ± 0.11% | 2.20 ± 0.17% | 2.74 ± 0.19% | 3.28 ± 0.25% | 4.25 ± 0.19% |
| 4 decks, S17, DAS, double 10 or 11 only | 6 to 5 | -1.70 ± 0.05% | -1.29 ± 0.07% | -0.88 ± 0.08% | -0.38 ± 0.11% | 0.03 ± 0.11% | 0.49 ± 0.17% | 0.97 ± 0.18% | 1.45 ± 0.24% | 2.26 ± 0.18% |
| 4 decks, S17, no DAS, double 10 or 11 only | 3 to 2 | -0.44 ± 0.05% | 0.02 ± 0.07% | 0.49 ± 0.08% | 1.09 ± 0.11% | 1.52 ± 0.11% | 2.05 ± 0.17% | 2.63 ± 0.18% | 3.16 ± 0.25% | 4.09 ± 0.18% |
| 4 decks, S17, no DAS, double 10 or 11 only | 6 to 5 | -1.82 ± 0.04% | -1.43 ± 0.07% | -1.02 ± 0.08% | -0.49 ± 0.11% | -0.13 ± 0.11% | 0.34 ± 0.17% | 0.85 ± 0.17% | 1.33 ± 0.24% | 2.10 ± 0.18% |
| 6 decks, H17, DAS | 3 to 2 | -0.39 ± 0.05% | 0.25 ± 0.07% | 0.70 ± 0.08% | 1.21 ± 0.12% | 1.74 ± 0.15% | 2.21 ± 0.20% | 2.80 ± 0.25% | 3.59 ± 0.36% | 4.12 ± 0.33% |
| 6 decks, H17, DAS | 6 to 5 | -1.77 ± 0.05% | -1.19 ± 0.07% | -0.81 ± 0.08% | -0.36 ± 0.12% | 0.10 ± 0.14% | 0.50 ± 0.20% | 1.02 ± 0.25% | 1.75 ± 0.36% | 2.12 ± 0.32% |
| 6 decks, H17, no DAS | 3 to 2 | -0.54 ± 0.05% | 0.08 ± 0.07% | 0.54 ± 0.08% | 1.01 ± 0.11% | 1.58 ± 0.14% | 2.09 ± 0.20% | 2.60 ± 0.25% | 3.39 ± 0.36% | 4.02 ± 0.33% |
| 6 decks, H17, no DAS | 6 to 5 | -1.92 ± 0.04% | -1.37 ± 0.07% | -0.97 ± 0.08% | -0.56 ± 0.11% | -0.07 ± 0.14% | 0.38 ± 0.20% | 0.82 ± 0.25% | 1.55 ± 0.36% | 2.02 ± 0.32% |
| 6 decks, H17, DAS, double 10 or 11 only | 3 to 2 | -0.61 ± 0.05% | 0.00 ± 0.07% | 0.44 ± 0.08% | 0.90 ± 0.11% | 1.39 ± 0.14% | 1.92 ± 0.19% | 2.42 ± 0.24% | 3.16 ± 0.37% | 3.84 ± 0.31% |
| 6 decks, H17, DAS, double 10 or 11 only | 6 to 5 | -1.99 ± 0.04% | -1.45 ± 0.07% | -1.07 ± 0.08% | -0.67 ± 0.11% | -0.26 ± 0.13% | 0.21 ± 0.19% | 0.64 ± 0.24% | 1.33 ± 0.36% | 1.85 ± 0.30% |
| 6 decks, H17, no DAS, double 10 or 11 only | 3 to 2 | -0.74 ± 0.04% | -0.15 ± 0.06% | 0.32 ± 0.08% | 0.73 ± 0.11% | 1.26 ± 0.14% | 1.82 ± 0.20% | 2.27 ± 0.24% | 3.01 ± 0.36% | 3.73 ± 0.32% |
| 6 decks, H17, no DAS, double 10 or 11 only | 6 to 5 | -2.12 ± 0.04% | -1.59 ± 0.06% | -1.19 ± 0.08% | -0.84 ± 0.11% | -0.38 ± 0.13% | 0.11 ± 0.19% | 0.49 ± 0.24% | 1.17 ± 0.35% | 1.73 ± 0.31% |
| 6 decks, S17, DAS | 3 to 2 | -0.19 ± 0.04% | 0.43 ± 0.07% | 0.88 ± 0.08% | 1.40 ± 0.12% | 1.90 ± 0.14% | 2.30 ± 0.19% | 2.95 ± 0.25% | 3.77 ± 0.35% | 4.37 ± 0.33% |
| 6 decks, S17, DAS | 6 to 5 | -1.57 ± 0.04% | -1.01 ± 0.07% | -0.63 ± 0.08% | -0.17 ± 0.12% | 0.26 ± 0.14% | 0.60 ± 0.19% | 1.17 ± 0.25% | 1.92 ± 0.34% | 2.38 ± 0.32% |
| 6 decks, S17, no DAS | 3 to 2 | -0.34 ± 0.04% | 0.27 ± 0.07% | 0.71 ± 0.08% | 1.23 ± 0.12% | 1.75 ± 0.14% | 2.17 ± 0.19% | 2.76 ± 0.25% | 3.55 ± 0.34% | 4.24 ± 0.32% |
| 6 decks, S17, no DAS | 6 to 5 | -1.72 ± 0.04% | -1.18 ± 0.07% | -0.80 ± 0.08% | -0.35 ± 0.12% | 0.10 ± 0.13% | 0.47 ± 0.19% | 0.98 ± 0.24% | 1.70 ± 0.33% | 2.24 ± 0.31% |
| 6 decks, S17, DAS, double 10 or 11 only | 3 to 2 | -0.40 ± 0.04% | 0.18 ± 0.07% | 0.61 ± 0.08% | 1.11 ± 0.11% | 1.55 ± 0.13% | 2.03 ± 0.19% | 2.55 ± 0.24% | 3.30 ± 0.35% | 4.03 ± 0.30% |
| 6 decks, S17, DAS, double 10 or 11 only | 6 to 5 | -1.78 ± 0.04% | -1.26 ± 0.07% | -0.90 ± 0.08% | -0.46 ± 0.11% | -0.10 ± 0.13% | 0.32 ± 0.18% | 0.78 ± 0.24% | 1.44 ± 0.34% | 2.04 ± 0.29% |
| 6 decks, S17, no DAS, double 10 or 11 only | 3 to 2 | -0.53 ± 0.04% | 0.04 ± 0.07% | 0.48 ± 0.08% | 0.96 ± 0.11% | 1.44 ± 0.13% | 1.93 ± 0.19% | 2.42 ± 0.24% | 3.18 ± 0.35% | 3.93 ± 0.30% |
| 6 decks, S17, no DAS, double 10 or 11 only | 6 to 5 | -1.91 ± 0.04% | -1.40 ± 0.06% | -1.03 ± 0.08% | -0.62 ± 0.11% | -0.21 ± 0.13% | 0.23 ± 0.19% | 0.64 ± 0.23% | 1.32 ± 0.34% | 1.93 ± 0.30% |

<!-- end of every-table -->

- **At 3 to 2 the first raise pays at every one of the 32 tables:** at +1 by the running count with one deck, and at +2 by the true count with more. At the worst of them, four and six decks with every rule against the player, they're still 0.3% ahead there.
- **At 6 to 5 it doesn't.** With two decks or more the player is behind at +2, at best even at +3, and at +4 it's about even: ahead with some rules and behind with others. From +5 they're ahead at all of them. With one deck that's from a running count of +3. So Free Play's bets begin there when a blackjack pays 6 to 5: three points later, or two by the running count.
- **A raise could come a point sooner with the best rules,** such as at +1 on the Strip. The game teaches +2 for all of them, and Free Play does the same.

## Six to five

What it costs when a blackjack pays 6 to 5 instead of 3 to 2, for somebody who bets the same on every hand. Both tables were dealt the same cards, to the cut card and with one player, so nothing is left between them but what the blackjacks pay. That's why the margin is so small. The published figures are from [Modern Blackjack, page 47](https://www.qfit.com/book/ModernBlackjackPage47.htm), and [section 1 of counting-math.md](counting-math.md#1-house-edge-with-basic-strategy) has another source.

This is what the warning in Free Play says. It rounds to whole dollars.

`npm run simulate six-to-five -- --write`

<!-- six-to-five -->

| Decks | Published, in bets for 100 hands | Measured | Always betting $5 | Always $25 | Always $100 |
| --- | --- | --- | --- | --- | --- |
| 1 | 1.37 | 1.384 ± 0.001 | $6.92 | $34.60 | $138.39 |
| 2 | 1.367 | 1.368 ± 0.001 | $6.84 | $34.21 | $136.85 |
| 4 | 1.36 | 1.361 ± 0.001 | $6.81 | $34.03 | $136.13 |
| 6 | 1.358 | 1.358 ± 0.001 | $6.79 | $33.96 | $135.82 |

<!-- end of six-to-five -->

## The count-based plays, weighed again

At which count each of the five count-based plays really becomes right, for every number of decks. Whenever one of those hands came up in the game, with any number of cards in it, the cards nobody had seen were shuffled 64 times and the hand was played out both ways. The part that plays it out has its own code and nothing of the game's strategy. The count is the true count as the game reads it: to the nearest half deck, rounded down.

Above 0 the count's play wins more than the chart's, in percent of the bet. For insurance it's in percent of what the insurance costs.

`npm run simulate count-plays -- --write`

<!-- count-plays -->

| Decks | Play | −2 | −1 | 0 | +1 | +2 | +3 | +4 | +5 | +6 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1, H17 | Taking insurance | -7.8 ± 0.0% | -6.1 ± 0.0% | -3.2 ± 0.0% | -1.2 ± 0.0% | +1.0 ± 0.0% | +2.2 ± 0.0% | +5.2 ± 0.0% | +10.2 ± 1.9% | +9.7 ± 0.1% |
| 1, H17 | Standing on 16 against 10 | -2.0 ± 0.1% | -1.4 ± 0.1% | -0.2 ± 0.1% | +0.5 ± 0.1% | +1.5 ± 0.1% | +2.6 ± 0.2% | +2.8 ± 0.1% | +4.2 ± 0.6% | +4.0 ± 0.1% |
| 1, H17 | Standing on 15 against 10 | -4.6 ± 0.1% | -4.2 ± 0.1% | -2.5 ± 0.1% | -1.9 ± 0.1% | -0.6 ± 0.1% | +0.2 ± 0.2% | +1.2 ± 0.1% | +1.3 ± 0.5% | +2.8 ± 0.1% |
| 1, H17 | Standing on 12 against 3 | -7.0 ± 0.2% | -7.5 ± 0.3% | -4.4 ± 0.1% | -2.7 ± 0.2% | -1.4 ± 0.1% | +1.5 ± 0.3% | +0.8 ± 0.2% | +4.0 ± 0.6% | +3.5 ± 0.2% |
| 1, H17 | Standing on 12 against 2 | -8.0 ± 0.2% | -8.8 ± 0.4% | -5.7 ± 0.1% | -4.0 ± 0.2% | -3.0 ± 0.1% | -0.2 ± 0.3% | -0.8 ± 0.2% | +1.2 ± 0.6% | +1.4 ± 0.2% |
| 1, S17 | Taking insurance | -7.8 ± 0.0% | -6.1 ± 0.0% | -3.2 ± 0.0% | -1.2 ± 0.0% | +1.0 ± 0.0% | +2.2 ± 0.0% | +5.2 ± 0.0% | +10.4 ± 1.8% | +9.7 ± 0.1% |
| 1, S17 | Standing on 16 against 10 | -2.1 ± 0.1% | -1.4 ± 0.1% | -0.2 ± 0.1% | +0.4 ± 0.1% | +1.5 ± 0.1% | +2.7 ± 0.2% | +2.8 ± 0.1% | +4.1 ± 0.5% | +4.0 ± 0.1% |
| 1, S17 | Standing on 15 against 10 | -4.5 ± 0.1% | -4.2 ± 0.1% | -2.6 ± 0.1% | -2.0 ± 0.1% | -0.6 ± 0.1% | +0.3 ± 0.2% | +1.2 ± 0.1% | +1.3 ± 0.6% | +2.9 ± 0.1% |
| 1, S17 | Standing on 12 against 3 | -7.5 ± 0.2% | -7.6 ± 0.3% | -4.9 ± 0.1% | -3.5 ± 0.2% | -2.1 ± 0.1% | +0.9 ± 0.3% | +0.5 ± 0.2% | +3.3 ± 0.7% | +2.7 ± 0.2% |
| 1, S17 | Standing on 12 against 2 | -8.8 ± 0.2% | -9.7 ± 0.4% | -6.4 ± 0.2% | -4.8 ± 0.2% | -3.7 ± 0.1% | -1.1 ± 0.3% | -1.6 ± 0.2% | +1.0 ± 0.6% | +0.6 ± 0.2% |
| 2, H17 | Taking insurance | -9.6 ± 0.0% | -7.4 ± 0.0% | -5.1 ± 0.0% | -2.9 ± 0.0% | -0.9 ± 0.0% | +1.6 ± 0.0% | +3.2 ± 0.0% | +6.2 ± 0.1% | +6.9 ± 0.1% |
| 2, H17 | Standing on 16 against 10 | -1.5 ± 0.1% | -0.9 ± 0.1% | -0.1 ± 0.1% | +0.8 ± 0.1% | +1.4 ± 0.1% | +2.2 ± 0.1% | +2.8 ± 0.1% | +3.3 ± 0.2% | +3.8 ± 0.1% |
| 2, H17 | Standing on 15 against 10 | -4.7 ± 0.1% | -4.0 ± 0.1% | -2.9 ± 0.1% | -2.0 ± 0.1% | -1.1 ± 0.1% | 0.0 ± 0.1% | +0.5 ± 0.1% | +1.6 ± 0.2% | +2.0 ± 0.1% |
| 2, H17 | Standing on 12 against 3 | -5.2 ± 0.2% | -3.9 ± 0.2% | -2.4 ± 0.1% | -0.9 ± 0.1% | +0.4 ± 0.1% | +1.7 ± 0.2% | +2.7 ± 0.2% | +4.1 ± 0.3% | +5.0 ± 0.3% |
| 2, H17 | Standing on 12 against 2 | -6.7 ± 0.2% | -5.6 ± 0.2% | -4.2 ± 0.1% | -2.8 ± 0.1% | -1.9 ± 0.2% | -0.6 ± 0.2% | +0.2 ± 0.2% | +2.1 ± 0.4% | +2.4 ± 0.3% |
| 2, S17 | Taking insurance | -9.6 ± 0.0% | -7.4 ± 0.0% | -5.1 ± 0.0% | -2.9 ± 0.0% | -0.9 ± 0.0% | +1.6 ± 0.0% | +3.3 ± 0.0% | +6.2 ± 0.1% | +6.9 ± 0.1% |
| 2, S17 | Standing on 16 against 10 | -1.5 ± 0.1% | -0.9 ± 0.1% | 0.0 ± 0.1% | +0.8 ± 0.1% | +1.5 ± 0.1% | +2.2 ± 0.1% | +2.7 ± 0.1% | +3.2 ± 0.2% | +3.8 ± 0.1% |
| 2, S17 | Standing on 15 against 10 | -4.7 ± 0.1% | -3.9 ± 0.1% | -2.9 ± 0.0% | -2.0 ± 0.1% | -1.1 ± 0.1% | -0.1 ± 0.1% | +0.6 ± 0.1% | +1.6 ± 0.2% | +2.0 ± 0.1% |
| 2, S17 | Standing on 12 against 3 | -5.8 ± 0.2% | -4.5 ± 0.2% | -2.9 ± 0.1% | -1.5 ± 0.2% | -0.2 ± 0.1% | +1.2 ± 0.2% | +2.0 ± 0.2% | +3.8 ± 0.3% | +4.3 ± 0.3% |
| 2, S17 | Standing on 12 against 2 | -7.5 ± 0.2% | -6.3 ± 0.2% | -4.9 ± 0.1% | -3.5 ± 0.2% | -2.4 ± 0.2% | -1.4 ± 0.2% | -0.1 ± 0.2% | +1.3 ± 0.3% | +1.9 ± 0.3% |
| 4, H17 | Taking insurance | -10.4 ± 0.0% | -8.1 ± 0.0% | -5.9 ± 0.0% | -3.7 ± 0.0% | -1.5 ± 0.0% | +0.7 ± 0.0% | +2.9 ± 0.0% | +5.0 ± 0.1% | +7.3 ± 0.1% |
| 4, H17 | Standing on 16 against 10 | -1.3 ± 0.1% | -0.6 ± 0.1% | +0.1 ± 0.0% | +0.9 ± 0.1% | +1.6 ± 0.1% | +2.3 ± 0.1% | +2.9 ± 0.1% | +3.3 ± 0.2% | +4.0 ± 0.2% |
| 4, H17 | Standing on 15 against 10 | -4.9 ± 0.1% | -3.9 ± 0.1% | -3.0 ± 0.0% | -2.1 ± 0.1% | -1.2 ± 0.1% | -0.2 ± 0.1% | +0.6 ± 0.1% | +1.3 ± 0.2% | +2.1 ± 0.2% |
| 4, H17 | Standing on 12 against 3 | -4.4 ± 0.1% | -2.9 ± 0.1% | -1.5 ± 0.1% | -0.1 ± 0.1% | +1.2 ± 0.2% | +2.4 ± 0.2% | +3.9 ± 0.3% | +5.1 ± 0.4% | +6.6 ± 0.4% |
| 4, H17 | Standing on 12 against 2 | -6.0 ± 0.2% | -4.7 ± 0.1% | -3.5 ± 0.1% | -2.4 ± 0.1% | -1.2 ± 0.2% | +0.0 ± 0.3% | +1.4 ± 0.3% | +2.3 ± 0.4% | +3.8 ± 0.4% |
| 4, S17 | Taking insurance | -10.4 ± 0.0% | -8.1 ± 0.0% | -5.9 ± 0.0% | -3.7 ± 0.0% | -1.5 ± 0.0% | +0.7 ± 0.0% | +3.0 ± 0.0% | +5.0 ± 0.1% | +7.3 ± 0.1% |
| 4, S17 | Standing on 16 against 10 | -1.4 ± 0.1% | -0.6 ± 0.1% | +0.2 ± 0.1% | +0.9 ± 0.1% | +1.6 ± 0.1% | +2.2 ± 0.1% | +3.0 ± 0.1% | +3.4 ± 0.2% | +4.0 ± 0.2% |
| 4, S17 | Standing on 15 against 10 | -4.9 ± 0.1% | -4.0 ± 0.1% | -3.1 ± 0.1% | -2.2 ± 0.1% | -1.2 ± 0.1% | -0.3 ± 0.1% | +0.6 ± 0.1% | +1.4 ± 0.2% | +2.1 ± 0.2% |
| 4, S17 | Standing on 12 against 3 | -4.8 ± 0.2% | -3.5 ± 0.1% | -2.1 ± 0.1% | -0.7 ± 0.1% | +0.6 ± 0.2% | +2.0 ± 0.2% | +3.2 ± 0.3% | +4.5 ± 0.4% | +5.9 ± 0.4% |
| 4, S17 | Standing on 12 against 2 | -6.6 ± 0.2% | -5.5 ± 0.1% | -4.1 ± 0.1% | -3.1 ± 0.1% | -1.6 ± 0.2% | -0.3 ± 0.2% | +0.7 ± 0.3% | +2.0 ± 0.4% | +3.2 ± 0.4% |
| 6, H17 | Taking insurance | -10.6 ± 0.0% | -8.3 ± 0.0% | -6.2 ± 0.0% | -3.9 ± 0.0% | -1.7 ± 0.0% | +0.6 ± 0.0% | +2.8 ± 0.0% | +5.1 ± 0.1% | +7.2 ± 0.1% |
| 6, H17 | Standing on 16 against 10 | -1.2 ± 0.1% | -0.5 ± 0.1% | +0.2 ± 0.0% | +0.9 ± 0.1% | +1.7 ± 0.1% | +2.2 ± 0.1% | +2.9 ± 0.1% | +3.5 ± 0.2% | +4.0 ± 0.2% |
| 6, H17 | Standing on 15 against 10 | -5.0 ± 0.1% | -4.0 ± 0.0% | -3.1 ± 0.0% | -2.2 ± 0.1% | -1.2 ± 0.1% | -0.4 ± 0.1% | +0.5 ± 0.1% | +1.4 ± 0.2% | +1.9 ± 0.2% |
| 6, H17 | Standing on 12 against 3 | -4.0 ± 0.2% | -2.6 ± 0.1% | -1.1 ± 0.1% | +0.2 ± 0.1% | +1.4 ± 0.2% | +2.7 ± 0.3% | +3.9 ± 0.3% | +5.7 ± 0.4% | +7.0 ± 0.5% |
| 6, H17 | Standing on 12 against 2 | -5.6 ± 0.2% | -4.4 ± 0.1% | -3.1 ± 0.1% | -2.0 ± 0.1% | -0.9 ± 0.2% | +0.5 ± 0.3% | +1.6 ± 0.3% | +2.8 ± 0.4% | +4.2 ± 0.5% |
| 6, S17 | Taking insurance | -10.6 ± 0.0% | -8.3 ± 0.0% | -6.2 ± 0.0% | -3.9 ± 0.0% | -1.7 ± 0.0% | +0.6 ± 0.0% | +2.8 ± 0.0% | +5.1 ± 0.1% | +7.2 ± 0.1% |
| 6, S17 | Standing on 16 against 10 | -1.3 ± 0.1% | -0.5 ± 0.0% | +0.2 ± 0.0% | +0.9 ± 0.1% | +1.6 ± 0.1% | +2.3 ± 0.1% | +3.0 ± 0.1% | +3.6 ± 0.2% | +3.9 ± 0.2% |
| 6, S17 | Standing on 15 against 10 | -5.0 ± 0.1% | -3.9 ± 0.0% | -3.1 ± 0.0% | -2.2 ± 0.1% | -1.1 ± 0.1% | -0.3 ± 0.1% | +0.5 ± 0.1% | +1.4 ± 0.2% | +2.1 ± 0.2% |
| 6, S17 | Standing on 12 against 3 | -4.6 ± 0.1% | -3.0 ± 0.1% | -1.7 ± 0.1% | -0.3 ± 0.1% | +1.0 ± 0.2% | +2.2 ± 0.3% | +3.7 ± 0.3% | +5.1 ± 0.4% | +6.4 ± 0.5% |
| 6, S17 | Standing on 12 against 2 | -6.2 ± 0.1% | -5.0 ± 0.1% | -3.9 ± 0.1% | -2.8 ± 0.1% | -1.4 ± 0.2% | -0.1 ± 0.2% | +1.0 ± 0.3% | +2.6 ± 0.4% | +3.5 ± 0.5% |

<!-- end of count-plays -->

- **With four and six decks, the numbers the game teaches are right.** Where one of them comes a little too soon, it costs 0.3% of the bet at the most.
- **With two decks, standing on 12 against a 2 should wait.** At +3 it costs 1.4% of the bet where the dealer stands on soft 17, and it's right from +5. Where they hit it costs 0.6%, once in about 1,700 hands, and it's right from +4. The other four are as good as right.
- **With one deck, three are different.** Insurance is already worth it from +2. Standing on 12 against a 3 costs 1.4 to 2.1% of the bet at +2 and pays from +3, and on 12 against a 2 it doesn't pay before +5.
- **A 16 against a 10 with one deck and a count of 0 is a tie** over all of them, and depends on the cards. A second simulator, written by a reviewer who hadn't seen this one, took them apart: with two cards, standing costs 1.6% of the bet, and with three or more it's worth 1.3%. So both are right there. It also gave the same −1.4% for the 12 with two decks.
- **Both answers are right between the taught number and the better one,** with one deck, and with two where the dealer stands. No level has those together with these plays, so that only comes up in Free Play. Level 8 is in Reno, with two decks and a dealer who hits soft 17. It teaches +3, which is also the published number, and Free Play goes by the same.
- **15 against a 10 is right with one deck too.** Section 5 of [counting-math.md](counting-math.md#5-count-based-plays) has it further off, because it looks at two-card hands only.

## Heat in Free Play

The same three players as above, with the bets that the game goes by in Free Play: by the running count with one deck, as in Hot Springs, and by the true count with more. A visit is 60 hands, as in the levels. Nobody has to get up after that in Free Play, so the second table has longer ones. 40,000 visits for each row, all at 3 to 2 and by the rules of Las Vegas.

`npm run simulate heat-in-free-play -- --write`

<!-- heat-in-free-play -->

| Decks | Other players | Player | Glance | Closer | At the table | On the phone | Thrown out | After which hand: middle, soonest |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 0 | One step at a time | 25.9 ± 0.4% | 15.4 ± 0.4% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 1 | 0 | By the bet table, to the letter | 99.6 ± 0.1% | 27.5 ± 0.4% | 3.1 ± 0.2% | 0.5 ± 0.1% | 0.4 ± 0.1% | 53, 36 |
| 1 | 0 | To the letter, with levers | 99.6 ± 0.1% | 27.5 ± 0.4% | 3.1 ± 0.2% | 10 in 40,000 | 0 in 40,000 |  |
| 1 | 1 | One step at a time | 24.8 ± 0.4% | 14.2 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 1 | 1 | By the bet table, to the letter | 39,985 in 40,000 | 40.7 ± 0.5% | 9.7 ± 0.3% | 3.1 ± 0.2% | 2.6 ± 0.2% | 53, 26 |
| 1 | 1 | To the letter, with levers | 39,985 in 40,000 | 40.7 ± 0.5% | 0.7 ± 0.1% | 0 in 40,000 | 0 in 40,000 |  |
| 1 | 2 | One step at a time | 21.7 ± 0.4% | 12.1 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 1 | 2 | By the bet table, to the letter | 39,997 in 40,000 | 55.9 ± 0.5% | 20.1 ± 0.4% | 7.6 ± 0.3% | 6.7 ± 0.3% | 52, 26 |
| 1 | 2 | To the letter, with levers | 39,997 in 40,000 | 55.9 ± 0.5% | 3.7 ± 0.2% | 0 in 40,000 | 0 in 40,000 |  |
| 1 | 3 | One step at a time | 17.3 ± 0.4% | 9.0 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 1 | 3 | By the bet table, to the letter | 39,998 in 40,000 | 61.7 ± 0.5% | 25.2 ± 0.4% | 5.7 ± 0.2% | 4.9 ± 0.2% | 51, 21 |
| 1 | 3 | To the letter, with levers | 39,998 in 40,000 | 61.7 ± 0.5% | 5.5 ± 0.2% | 2 in 40,000 | 0 in 40,000 |  |
| 1 | 4 | One step at a time | 13.7 ± 0.3% | 6.9 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 1 | 4 | By the bet table, to the letter | 39,999 in 40,000 | 74.0 ± 0.4% | 39.7 ± 0.5% | 1.7 ± 0.1% | 1.5 ± 0.1% | 51, 23 |
| 1 | 4 | To the letter, with levers | 39,999 in 40,000 | 74.0 ± 0.4% | 6.6 ± 0.2% | 0 in 40,000 | 0 in 40,000 |  |
| 2 | 0 | One step at a time | 30.7 ± 0.5% | 20.8 ± 0.4% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 2 | 0 | By the bet table, to the letter | 93.6 ± 0.2% | 31.6 ± 0.5% | 2.0 ± 0.1% | 19 in 40,000 | 18 in 40,000 | 51, 37 |
| 2 | 0 | To the letter, with levers | 93.6 ± 0.2% | 31.6 ± 0.5% | 2.0 ± 0.1% | 0 in 40,000 | 0 in 40,000 |  |
| 2 | 1 | One step at a time | 30.6 ± 0.5% | 20.1 ± 0.4% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 2 | 1 | By the bet table, to the letter | 97.9 ± 0.1% | 37.4 ± 0.5% | 4.8 ± 0.2% | 0.3 ± 0.1% | 0.2 ± 0.0% | 51, 29 |
| 2 | 1 | To the letter, with levers | 97.9 ± 0.1% | 37.4 ± 0.5% | 1.8 ± 0.1% | 0 in 40,000 | 0 in 40,000 |  |
| 2 | 2 | One step at a time | 30.1 ± 0.5% | 19.6 ± 0.4% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 2 | 2 | By the bet table, to the letter | 99.1 ± 0.1% | 44.0 ± 0.5% | 8.6 ± 0.3% | 0.9 ± 0.1% | 0.8 ± 0.1% | 51, 28 |
| 2 | 2 | To the letter, with levers | 99.1 ± 0.1% | 44.0 ± 0.5% | 3.3 ± 0.2% | 0 in 40,000 | 0 in 40,000 |  |
| 2 | 3 | One step at a time | 28.8 ± 0.5% | 18.4 ± 0.4% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 2 | 3 | By the bet table, to the letter | 99.6 ± 0.1% | 51.6 ± 0.5% | 14.4 ± 0.4% | 2.3 ± 0.1% | 2.0 ± 0.1% | 51, 27 |
| 2 | 3 | To the letter, with levers | 99.6 ± 0.1% | 51.6 ± 0.5% | 5.7 ± 0.2% | 4 in 40,000 | 0 in 40,000 |  |
| 2 | 4 | One step at a time | 26.1 ± 0.4% | 16.0 ± 0.4% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 2 | 4 | By the bet table, to the letter | 99.7 ± 0.1% | 56.3 ± 0.5% | 18.1 ± 0.4% | 3.2 ± 0.2% | 2.9 ± 0.2% | 50, 21 |
| 2 | 4 | To the letter, with levers | 99.7 ± 0.1% | 56.3 ± 0.5% | 7.5 ± 0.3% | 7 in 40,000 | 0 in 40,000 |  |
| 4 | 0 | One step at a time | 25.2 ± 0.4% | 13.8 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 0 | By the bet table, to the letter | 66.2 ± 0.5% | 17.5 ± 0.4% | 0.1 ± 0.0% | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 0 | To the letter, with levers | 66.2 ± 0.5% | 17.5 ± 0.4% | 0.1 ± 0.0% | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 1 | One step at a time | 26.7 ± 0.4% | 15.8 ± 0.4% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 1 | By the bet table, to the letter | 79.4 ± 0.4% | 21.3 ± 0.4% | 0.4 ± 0.1% | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 1 | To the letter, with levers | 79.4 ± 0.4% | 21.3 ± 0.4% | 0.1 ± 0.0% | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 2 | One step at a time | 26.6 ± 0.4% | 17.0 ± 0.4% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 2 | By the bet table, to the letter | 87.0 ± 0.3% | 23.7 ± 0.4% | 0.7 ± 0.1% | 1 in 40,000 | 1 in 40,000 | 38, 38 |
| 4 | 2 | To the letter, with levers | 87.0 ± 0.3% | 23.7 ± 0.4% | 0.2 ± 0.0% | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 3 | One step at a time | 27.0 ± 0.4% | 17.6 ± 0.4% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 3 | By the bet table, to the letter | 90.8 ± 0.3% | 26.3 ± 0.4% | 1.1 ± 0.1% | 3 in 40,000 | 3 in 40,000 | 52, 51 |
| 4 | 3 | To the letter, with levers | 90.8 ± 0.3% | 26.3 ± 0.4% | 0.3 ± 0.1% | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 4 | One step at a time | 26.4 ± 0.4% | 17.1 ± 0.4% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 4 | By the bet table, to the letter | 93.8 ± 0.2% | 27.8 ± 0.4% | 1.6 ± 0.1% | 7 in 40,000 | 7 in 40,000 | 53, 39 |
| 4 | 4 | To the letter, with levers | 93.8 ± 0.2% | 27.8 ± 0.4% | 0.5 ± 0.1% | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 0 | One step at a time | 17.2 ± 0.4% | 10.9 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 0 | By the bet table, to the letter | 34.1 ± 0.5% | 11.8 ± 0.3% | 1 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 0 | To the letter, with levers | 34.1 ± 0.5% | 11.8 ± 0.3% | 1 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 1 | One step at a time | 20.9 ± 0.4% | 10.7 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 1 | By the bet table, to the letter | 52.9 ± 0.5% | 12.9 ± 0.3% | 8 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 1 | To the letter, with levers | 52.9 ± 0.5% | 12.9 ± 0.3% | 4 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 2 | One step at a time | 20.3 ± 0.4% | 13.1 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 2 | By the bet table, to the letter | 59.5 ± 0.5% | 15.6 ± 0.4% | 18 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 2 | To the letter, with levers | 59.5 ± 0.5% | 15.6 ± 0.4% | 6 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 3 | One step at a time | 21.4 ± 0.4% | 13.1 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 3 | By the bet table, to the letter | 67.1 ± 0.5% | 17.2 ± 0.4% | 0.1 ± 0.0% | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 3 | To the letter, with levers | 67.1 ± 0.5% | 17.2 ± 0.4% | 14 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 4 | One step at a time | 22.4 ± 0.4% | 14.0 ± 0.3% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 4 | By the bet table, to the letter | 75.5 ± 0.4% | 18.2 ± 0.4% | 0.2 ± 0.0% | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 4 | To the letter, with levers | 75.5 ± 0.4% | 18.2 ± 0.4% | 19 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |

**Longer visits, with two other players**

| Decks | Hands | Player | Glance | Closer | At the table | On the phone | Thrown out | After which hand: middle, soonest |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 120 | One step at a time | 39.6 ± 0.5% | 29.7 ± 0.5% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 1 | 120 | By the bet table, to the letter | 40,000 in 40,000 | 93.5 ± 0.2% | 74.2 ± 0.4% | 55.7 ± 0.5% | 54.2 ± 0.5% | 90, 26 |
| 1 | 120 | To the letter, with levers | 40,000 in 40,000 | 93.5 ± 0.2% | 38.0 ± 0.5% | 2.6 ± 0.2% | 0.1 ± 0.0% | 115, 106 |
| 1 | 300 | One step at a time | 61.8 ± 0.5% | 54.0 ± 0.5% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 1 | 300 | By the bet table, to the letter | 40,000 in 40,000 | 40,000 in 40,000 | 39,994 in 40,000 | 99.8 ± 0.0% | 99.8 ± 0.0% | 116, 26 |
| 1 | 300 | To the letter, with levers | 40,000 in 40,000 | 40,000 in 40,000 | 99.2 ± 0.1% | 87.5 ± 0.3% | 59.2 ± 0.5% | 248, 106 |
| 2 | 120 | One step at a time | 48.3 ± 0.5% | 39.0 ± 0.5% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 2 | 120 | By the bet table, to the letter | 39,995 in 40,000 | 73.3 ± 0.4% | 37.0 ± 0.5% | 7.8 ± 0.3% | 7.4 ± 0.3% | 95, 28 |
| 2 | 120 | To the letter, with levers | 39,995 in 40,000 | 73.3 ± 0.4% | 24.2 ± 0.4% | 0.2 ± 0.0% | 0 in 40,000 |  |
| 2 | 300 | One step at a time | 67.9 ± 0.5% | 61.4 ± 0.5% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 2 | 300 | By the bet table, to the letter | 40,000 in 40,000 | 98.9 ± 0.1% | 88.3 ± 0.3% | 53.3 ± 0.5% | 52.8 ± 0.5% | 204, 28 |
| 2 | 300 | To the letter, with levers | 40,000 in 40,000 | 98.9 ± 0.1% | 78.6 ± 0.4% | 20.5 ± 0.4% | 1.4 ± 0.1% | 272, 131 |
| 4 | 120 | One step at a time | 45.1 ± 0.5% | 35.5 ± 0.5% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 120 | By the bet table, to the letter | 98.4 ± 0.1% | 44.3 ± 0.5% | 4.5 ± 0.2% | 15 in 40,000 | 14 in 40,000 | 99, 38 |
| 4 | 120 | To the letter, with levers | 98.4 ± 0.1% | 44.3 ± 0.5% | 2.2 ± 0.1% | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 300 | One step at a time | 65.3 ± 0.5% | 58.9 ± 0.5% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 4 | 300 | By the bet table, to the letter | 39,998 in 40,000 | 71.6 ± 0.5% | 31.6 ± 0.5% | 1.1 ± 0.1% | 1.0 ± 0.1% | 242, 38 |
| 4 | 300 | To the letter, with levers | 39,998 in 40,000 | 71.6 ± 0.5% | 24.5 ± 0.4% | 8 in 40,000 | 0 in 40,000 |  |
| 6 | 120 | One step at a time | 38.8 ± 0.5% | 30.7 ± 0.5% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 120 | By the bet table, to the letter | 85.9 ± 0.3% | 34.2 ± 0.5% | 0.4 ± 0.1% | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 120 | To the letter, with levers | 85.9 ± 0.3% | 34.2 ± 0.5% | 0.2 ± 0.0% | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 300 | One step at a time | 60.5 ± 0.5% | 53.7 ± 0.5% | 0 in 40,000 | 0 in 40,000 | 0 in 40,000 |  |
| 6 | 300 | By the bet table, to the letter | 99.3 ± 0.1% | 57.2 ± 0.5% | 4.1 ± 0.2% | 2 in 40,000 | 1 in 40,000 | 265, 265 |
| 6 | 300 | To the letter, with levers | 99.3 ± 0.1% | 57.2 ± 0.5% | 2.4 ± 0.2% | 0 in 40,000 | 0 in 40,000 |  |

<!-- end of heat-in-free-play -->

- **One deck is far fairer this way.** With the true count's bets it ended at the door 1 time in 4 without a lever. With the running count's it's 1 time in 15 in 60 hands with two other players, which is the most, and 1 in 250 alone at the table. The bets go up to 4 and not to 8, and the count they go by doesn't double when half a deck is left.
- **With a lever now and then it's never within 60 hands**, in 800,000 visits at any of these tables.
- **With one deck it's still the most, for up to three other players.** With four it's two decks that get noticed more.
- **Nobody gets away with it forever.** With one deck and two other players, more than half are out within 120 hands without a lever, and nearly everybody within 300. Levers put that off: 1 in 1,000 within 120 hands, but 59% within 300. With two decks it's 7% and 53% without a lever. With four or more hardly anybody is thrown out even in 300 hands. That's why Free Play says so before anybody sits down at one deck, and says that a lever helps and not that it settles things.
- **Doubling the last bet and no more** never even gets the pit boss to the table, with any number of decks, in 300 hands either.

## How it was done

- The simulator hands the engine a shuffled shoe, and everything after that is the game's own code: its rules, its chart, its count, its bet tables and its grades.
- Cards and mistakes come from separate sources of chance. With the same seed, two players are dealt the same shoes in the same order, so a comparison is about their skill and not their luck.
- Every run is cut into 200 pieces, each with its own seed. The margins of edges and wins come from how much the pieces differ from each other. For a share of tries, it's the usual formula for a share. The seeds were fixed before the first run and never changed.
- A small version of every study runs in the pipeline, and has to give exactly the numbers in `tools/simulator/small-results.md`.

**Limits:** the other players play the chart and bet the smallest bet. Nobody gets tired, and mistakes are spread evenly. Heat is only in the section about it.
