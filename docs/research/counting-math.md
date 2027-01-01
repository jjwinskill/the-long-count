# Counting math

The blackjack numbers this game has to get right, with sources. Researched December 2026 for a deck path of 1, then 2, then 4 decks, with 6 in Free Play. Words follow [GLOSSARY.md](../../GLOSSARY.md).

## How to read this

Three kinds of number appear here, and each is labeled:

- **Published**: read at the linked source.
- **Our simulation**: run for this document because no source answered the question. Method and checks are at the end. The code is not in this repo, so treat these as strong estimates, not citations.
- **Unverified**: a source could not be opened or found, or only secondhand text was seen.

Shorthand used throughout:

- **H17 / S17**: the dealer hits, or stands on, a soft 17.
- **DAS / no DAS**: doubling after a split is, or is not, allowed.
- **3:2 and 6:5**: what a blackjack pays.
- **SCORE**: a standard measure of how fast a counter earns for the same risk. Twice the SCORE is twice the hourly win.
- **Unit**: the smallest bet the player makes.

## What this means for the game

1. **Teach one basic strategy chart**, the 4 to 8 deck H17 chart. At one deck it costs about 2 cents per $100 bet. At two decks it costs about a fifth of a cent. ([Section 3](#3-one-chart-or-several))
2. **Bet by the running count at one deck.** Nothing meaningful is lost. The true count starts to pay at two decks and clearly pays at four, which matches the Story's order. ([Section 4](#4-running-count-true-count-and-judging-decks-left))
3. **Deal about half to 60% of a single deck, 60 to 65% of two decks, and 75% of four or six.** Those are realistic depths, and depth changes the player's win rate more than any skill past the basics. ([Section 6](#6-how-deep-the-cards-are-dealt))
4. **One set of thresholds for count-based plays works at every deck count**, except insurance, which is worth taking earlier with fewer decks, and standing on 12, which should wait longer with one deck, and against a 2 with two. ([Section 5](#5-count-based-plays))
5. **Never judge a session by its result.** A flawless counter still finishes 100 hands behind about 47% of the time. ([Section 9](#9-how-often-a-perfect-counter-loses))
6. **Pay 3:2 wherever the Story teaches.** A 6:5 table costs more than counting usually earns. Free Play has one for whoever wants to see that, says what it costs, and only advises a raise where it pays. ([Section 2](#2-edge-per-true-count-point))
7. **Low cards leaving the deck helps the player,** a 5 most of all, because the dealer has to hit 12 through 16. ([Section 10](#10-what-the-lessons-say-and-where-its-from))

## 1. House edge with basic strategy

Published, from [Wizard of Odds, Appendix 15](https://wizardofodds.com/games/blackjack/appendix/15/). First hand from a full shuffle, 3:2, no surrender, no resplitting aces. A minus sign means the player has the edge.

| Decks | H17, no DAS | H17, DAS | S17, no DAS | S17, DAS |
|---|---|---|---|---|
| 1 | 0.19% | 0.04% | -0.003% | -0.14% |
| 2 | 0.54% | 0.39% | 0.34% | 0.19% |
| 4 | 0.71% | 0.56% | 0.50% | 0.35% |
| 6 | 0.76% | 0.62% | 0.55% | 0.41% |

**At a real table it is a little worse.** Dealing to a fixed cut card favors the house slightly. [Modern Blackjack, page 44](https://www.qfit.com/book/ModernBlackjackPage44.htm) includes that effect:

| Decks | H17, no DAS | H17, DAS |
|---|---|---|
| 1, fixed number of rounds | 0.19% | 0.05% |
| 1, cut card | 0.30% | 0.17% |
| 2 | 0.60% | 0.46% |
| 4 | 0.74% | 0.60% |
| 6 | 0.78% | 0.64% |

**Doubling only on 10 or 11 costs more.** Published, from [BlackjackInfo's strategy engine](https://www.blackjackinfo.com/blackjack-basic-strategy-engine/), which agrees with every figure in the first table to within 0.01. Reno is two decks, H17, no DAS:

| Decks | H17, no DAS | H17, DAS | S17, no DAS | S17, DAS |
|---|---|---|---|---|
| 1 | 0.46% | 0.35% | 0.26% | 0.15% |
| 2 | **0.75%** (Reno) | 0.63% | 0.54% | 0.42% |
| 4 | 0.90% | 0.77% | 0.68% | 0.55% |
| 6 | 0.94% | 0.82% | 0.72% | 0.60% |

**6:5 adds about 1.4 points to the house edge**: 1.39 ([Wizard of Odds](https://wizardofodds.com/games/blackjack/rule-variations/), for eight decks) or 1.36 to 1.40 ([Modern Blackjack, page 47](https://www.qfit.com/book/ModernBlackjackPage47.htm)). By number of decks the second one has 1.37 for one deck, 1.367 for two, 1.360 for four and 1.358 for six, all dealt to a cut card. Both pages were opened again in December 2026. Our own simulator gives the same, within 0.02: see [Six to five](simulation-results.md#six-to-five). The arithmetic agrees. At one deck the player gets an untied blackjack on 4.65% of hands, and loses 0.3 of a bet each time: 4.65% × 0.3 = 1.40%.

**Where sources conflict**

- [Snyder's table](https://www.lasvegasadvisor.com/gambling-with-an-edge/the-house-edge-at-blackjack/) puts the cost of 6:5 at 1.71 to 1.74 points. That would need far more blackjacks than the cards allow, so we don't use it.
- The Wizard's [rule page](https://wizardofodds.com/games/blackjack/rule-variations/) values one deck at 0.48 points better than eight. His own Appendix 15 implies 0.58. The table above uses Appendix 15, which our simulation matched.

## 2. Edge per true count point

**Rule of thumb: each true count point is worth about half a percent to the player.** Blackjack Apprenticeship teaches 0.5% per point, with the player pulling ahead around +1 ([page](https://www.blackjackapprenticeship.com/how-true-count-changes-your-edge-in-blackjack/), unverified: seen only as a search extract).

Published, from a [20-billion-round Hi-Lo simulation](https://www.qfit.com/book/HILOData.htm): six decks, S17, DAS, late surrender, 5 of 6 decks dealt, with count-based plays.

| True count | Player's edge | Share of hands |
|---|---|---|
| -2 | -1.1% | 12% |
| 0 | -0.1% | 24% |
| +1 | +0.5% | 11% |
| +2 | +1.1% | 8% |
| +3 | +1.6% | 4% |
| +4 | +2.3% | 3% |
| +5 | +2.9% | 1% |

**Where the player pulls ahead, by deck count.** Our simulation, H17, 3:2. One deck is no DAS with 5 rounds dealt; the rest are DAS with 65%, 75% and 75% dealt.

| Decks | Value of one point, basic strategy only | Value with count-based plays | True count where the player pulls ahead |
|---|---|---|---|
| 1 | 0.48% | 0.56% | about +0.1 |
| 2 | 0.50% | 0.55% | about +0.5 |
| 4 | 0.50% | 0.55% | about +0.9 |
| 6 | 0.51% | 0.55% | about +1.0 |

In plain terms: at one deck, any positive count favors the player. At four and six, wait for +1. The slope hardly changes with decks. What changes is how far behind the player starts.

**At 6:5 the player needs roughly 3 more points.** The extra 1.4% divided by 0.5% per point is about 3. By the running count at one deck it's 2, because each of its points is worth more there. The Story never asks the player to beat such a table. Free Play says what it costs, and its bets wait for those points: see [Every table in Free Play](simulation-results.md#every-table-in-free-play).

**How high is high?** Large counts are rare, and a bigger count stops mattering once the bet is at its top. In our four-deck runs:

- +5 or more came up on about 4% of hands.
- +8 or more came up on about 1% of hands.

[QFIT](https://www.blackjackincolor.com/truecount3.htm) places most top bets at true counts of +4 and +5. So a true count of 9 and a true count of 15 call for the same bet: the most the player is willing to put out.

## 3. One chart or several

**One chart is enough.**

### What the charts disagree on

H17 charts, from Wizard of Odds: [1 deck](https://wizardofodds.com/games/blackjack/strategy/1-deck/), [2 decks](https://wizardofodds.com/games/blackjack/strategy/2-decks/), [4 to 8 decks](https://wizardofodds.com/games/blackjack/strategy/4-decks/). Four and six decks share a chart.

| Hand | 4 to 8 decks | 2 decks | 1 deck |
|---|---|---|---|
| 8 against 5, 6 | Hit | Hit | Double |
| 9 against 2 | Hit | Double | Double |
| Ace-2 against 4 | Hit | Hit | Double |
| Ace-3 against 4 | Hit | Double | Double |
| Ace-6 against 2 | Hit | Hit | Double |
| Ace-7 against 2 | Double | Double | Stand |
| 2-2 against 3, no DAS | Hit | Hit | Split |
| 6-6 against 2, no DAS | Hit | Split | Split |
| 6-6 against 7, DAS | Hit | Split | Split |
| 7-7 against 8, DAS | Hit | Split | Split |
| 3-3 against 8, DAS | Hit | Hit | Split |
| 4-4 against 4, DAS | Hit | Hit | Split |
| 7-7 against 10 | Hit | Hit | Stand |
| 9-9 against ace, DAS | Stand | Stand | Split |

S17 changes three more in the 4 to 8 deck chart: 11 against an ace (hit), ace-7 against 2 (stand) and ace-8 against 6 (stand).

**S17 with one or two decks** only comes up in Free Play. Those charts are on the same pages. They have everything in the table above for their number of decks, except where this says otherwise:

| Hand | 4 to 8 decks, H17 | 2 decks, S17 | 1 deck, S17 |
|---|---|---|---|
| Ace-3 against 4 | Hit | Hit | Double |
| Ace-7 against 2 | Double | Stand | Stand |
| Ace-7 against ace | Hit | Hit, or stand (see below) | Stand |
| Ace-8 against 6 | Double | Stand | Double |
| 9-9 against ace, DAS | Stand | Stand | Stand |

- **11 against an ace** is doubled at one and two decks, even with S17.
- **Ace-7 against an ace, two decks, S17:** the chart says to hit. [The text below it](https://wizardofodds.com/games/blackjack/strategy/2-decks/) says that standing is better once soft 18s of three or more cards are included. With two cards, hitting is ahead by 0.014% of a bet. With more, standing is ahead by more than that.

**4-4 where a split can't be doubled** is played as an 8, so one deck doubles it against 5 and 6, and the other charts hit.

**If the chart's play isn't allowed**, the charts say what to do instead. A double becomes a hit, except that soft 18 and 19 stand. A pair that can't be split is played as its total. Two aces that can't be split are hit.

### Checked against a second source

All six charts were compared, cell by cell, with [BlackjackInfo's strategy engine](https://www.blackjackinfo.com/blackjack-basic-strategy-engine/) in December 2026, for each mix of 1, 2, 4 and 6 decks, both soft 17 rules, both doubling rules, and DAS or not: 32 in all, without surrender. **They agree on every cell.** The 4 and 6 deck charts are the same there too.

It also covers a mix that Wizard of Odds doesn't draw, doubling only on 10 or 11 but also after a split. Its pairs are split the same as with ordinary DAS. Our simulation found nothing against that. It tried the 12 pairs that depend on DAS, at 1.5 million hands per choice, with an error of about 0.2% of a bet. Splitting was ahead in all of them, though in close cases, such as 7-7 against 8 at two decks, by no more than the error.

### What the wrong chart costs

Published:

- 4 to 8 deck chart at two decks, H17: **0.012%**. Two-deck chart at six decks: **0.008%**. The multi-deck S17 chart in a single-deck H17 game, which the Wizard calls the more extreme case: **0.038%** ([Wizard of Odds](https://wizardofodds.com/ask-the-wizard/blackjack/basic-strategy/)).
- Using multi-deck S17 hard doubles in a single-deck H17 game: **0.034%** ([Modern Blackjack, page 55](https://www.qfit.com/book/ModernBlackjackPage55.htm)).

Our simulation, which reproduced the 0.038% and 0.012% figures using the S17 multi-deck chart. Extra house edge, in percent of each bet:

| Chart used | 1 deck | 2 decks | 6 decks |
|---|---|---|---|
| **4 to 8 deck, same soft 17 rule, H17 game** | 0.017 to 0.021 | 0.002 | 0 |
| 4 to 8 deck, same soft 17 rule, S17 game | 0.028 to 0.032 | 0.002 to 0.003 | 0 |
| 2 deck, H17 game | 0.007 to 0.008 | 0 | 0.004 to 0.005 |
| 1 deck, H17 game | 0 | 0.016 | 0.036 to 0.038 |

Ranges cover no DAS and DAS. Four decks was not run separately because it uses the 4 to 8 deck chart by definition.

At 0.02%, the wrong chart costs one bet about every 5,000 hands. One true count point is worth 25 times more.

**A source that leans the other way.** For someone who plays both kinds of table and wants to learn only one chart, [Wizard of Odds](https://wizardofodds.com/games/blackjack/strategy/4-decks/) recommends the S17 chart. Using the H17 chart in an S17 game costs 2.3 times as much as the reverse. We still teach the H17 chart, because the player meets that dealer first and most often, and either answer is right in Las Vegas.

**Recommendation**

- Teach the 4 to 8 deck H17 chart from the first lesson. It is the right chart for the tables a player is most likely to meet today.
- Keep the soft 17 and DAS rules the same at every level, so the chart never appears to change.
- Offer the single-deck differences as an optional extra. Never mark a player wrong for either version.

The two-deck chart is slightly cheaper across the whole Story, but the gap is about a hundredth of a percent, and it isn't the chart sold for six-deck games.

## 4. Running count, true count and judging decks left

### Is the running count alone enough for one deck?

**Yes, for betting.** Our simulation compared the best possible bets using only the running count with the best possible bets using the true count. All rows are H17 with count-based plays, judging quarter decks at one deck and half decks otherwise.

| Game | Bet range | SCORE, running count only | SCORE, true count | Lost by skipping the true count |
|---|---|---|---|---|
| 1 deck, 5 rounds (about half dealt) | 1 to 4 | 54.1 | 54.7 | 1% |
| 1 deck, 75% dealt | 1 to 4 | 113.9 | 121.1 | 6% |
| 2 decks, 65% dealt | 1 to 6 | 34.1 | 36.1 | 6% |
| 2 decks, 75% dealt | 1 to 6 | 52.9 | 58.6 | 10% |
| 4 decks, 75% dealt | 1 to 12 | 23.5 | 27.9 | 16% |
| 6 decks, 75% dealt | 1 to 12 | 9.7 | 11.9 | 18% |
| 6 decks, 83% dealt | 1 to 12 | 15.6 | 21.4 | 27% |

These assume running-count bets tuned to each deck count. A player who carries single-deck habits to four decks does worse, because a running count of +4 means about +1 per deck, not +4.

Published evidence points the same way but is about other systems that use only a running count, and it conflicts on size:

- [Modern Blackjack](https://www.qfit.com/book/ModernBlackjackPage103.htm) has its running-count system beating Hi-Lo with the true count by 3 to 4% at one deck.
- [Another comparison](https://www.lasvegasadvisor.com/gambling-with-an-edge/evaluating-the-simplest-card-counting-systems/) has two such systems 1% to 9% behind Hi-Lo at one deck.

**What the simplification hides.** The same running count is worth more as the deck runs down. In our single-deck runs, a running count of +2 was worth about 1.1% in the first fifth of the deck and 2.2% around the middle. That makes a natural first lesson for the true count.

### A starter bet plan

Our simulation, with count-based plays. These are simple plans, not the best possible ones.

| Decks | Plan | Edge | Share of the best possible SCORE |
|---|---|---|---|
| 1 | Running count 0 or less: 1 unit. +1: 2. +2: 3. +3 or more: 4 | 1.0% | 98% |
| 2 | True count +1 or less: 1 unit. +2: 2. +3: 4. +4: 6. +5 or more: 8 | 1.1% | 94% |
| 4 | Same as two decks, then 10 at +6 and 12 at +7 | 0.8% | 78% |

The four-deck plan is too timid. A better one climbs faster and reaches the top bet nearer +4 or +5. The game's own steps, and six others, are compared in [simulation-results.md](simulation-results.md#the-four-steps-against-other-bet-tables).

### Less than one deck left

Dividing by a fraction makes the true count larger than the running count. With half a deck left, double the running count. With three quarters left, add a third.

Teachers handle it in different ways:

- **Quarter decks.** [QFIT](https://www.qfit.com/CalculatingTrueCounts.htm) advises judging quarter decks at one deck, and whole or half decks from a multi-deck shoe.
- **By round.** The same page describes a method that looks up a multiplier from the number of players and the round number.
- **Half decks are disputed.** [Snyder](https://www.lasvegasadvisor.com/gambling-with-an-edge/how-true-is-your-true-count/) calls half decks too rough for a single deck and finds quarter decks as good as exact counting. In our runs, half and quarter decks were within 1% for betting at half a deck dealt, and within about 2% at 75% dealt.

### How precisely people judge decks left

No measured study of human accuracy was found. What exists is advice and the cost of being rough:

- Most players judge whole or half decks from the discard tray ([QFIT](https://www.qfit.com/CalculatingTrueCounts.htm)).
- Blackjack Apprenticeship teaches whole decks first. Its own six-deck run puts half decks about 6% ahead: $42.14 an hour against $39.80 ([guide](https://www.blackjackapprenticeship.com/bja-guide-to-deck-estimation/), unverified: search extract only).
- Being 10% off on the cards left costs about 3% of SCORE at six decks; 20% off costs about 7% (read off a [chart](https://www.qfit.com/book/ModernBlackjackPage410.htm)).
- In our runs, whole decks were 1 to 2% behind half decks at two, four and six decks at ordinary depths.

- [BJ21](https://bj21.com/articles/blackjack/blackjack-deviations-chart-and-index-plays) says to round the decks left to the nearest half deck. The simulation behind the [Wizard's Hi-Lo page](https://wizardofodds.com/games/blackjack/card-counting/high-low/) did the same.
- By far the most common method is to look at the discard tray and subtract. It leaves out the cards on the table, so in the middle of a round it's slightly off ([QFIT](https://www.qfit.com/CalculatingTrueCounts.htm)).

**For the game**: accept whole decks when judging decks is first taught, move to half decks later, and never demand better. Say which rounding the game uses. Rounding down is the most popular method, and rounding down or to the nearest performs about the same ([QFIT](https://www.qfit.com/CalculatingTrueCounts.htm)).

## 5. Count-based plays

**The five to teach**: insurance, 16 against 10, 15 against 10, 12 against 3, 12 against 2.

Each play is made when the true count is at its number or higher. Published thresholds are for six decks and Hi-Lo ([Wizard of Odds](https://wizardofodds.com/games/blackjack/card-counting/high-low/), [BJ21](https://bj21.com/articles/blackjack/blackjack-deviations-chart-and-index-plays)). The other columns are our simulation: the exact true count where the two plays are equal, for two-card hands, counting the cards in view. H17 first, then S17.

| Play | Published | 1 deck | 2 decks | 4 decks | 6 decks |
|---|---|---|---|---|---|
| Take insurance | +3 | 1.4 | 2.4 | 2.9 | 3.0 |
| Stand on 16 against 10 | 0 | 1.7 / 1.7 | 1.0 / 1.0 | 0.6 / 0.6 | 0.5 / 0.4 |
| Stand on 15 against 10 | +4 | 2.0 / 2.0 | 3.0 / 3.0 | 3.6 / 3.5 | 3.6 / 3.6 |
| Stand on 12 against 3 | +2 | 3.3 / 3.7 | 2.0 / 2.4 | 1.5 / 1.9 | 1.3 / 1.7 |
| Stand on 12 against 2 | +3 | 4.8 / 5.3 | 3.6 / 4.2 | 3.1 / 3.6 | 2.9 / 3.4 |
| Double 10 against 10 | +4 | 1.6 / 1.5 | 2.6 / 2.6 | 3.1 / 3.2 | 3.3 / 3.3 |

**Does the rounding fit the numbers?** [QFIT](https://www.qfit.com/CalculatingTrueCounts.htm) says to round the way the numbers were made. The game rounds down, which is the most popular way. The Wizard's page rounds to the nearest in its example, and BJ21's examples come out whole. The same QFIT page says the two methods perform nearly the same.

**Do thresholds change by deck count?** Yes, but it rarely matters. Insurance is the clear case, and a [published derivation](https://www.lasvegasadvisor.com/gambling-with-an-edge/algebraic-indices-for-unbalanced-count-systems/) gives the same figures: 1.42, 2.38, 2.85 and 3.01 for 1, 2, 4 and 6 decks. Using the six-deck numbers for all five plays cost about 2% of SCORE at one deck, and nothing we could measure at two.

**Do they change by soft 17 rule?** A little. The 12s move by about half a point. The biggest change is 11 against an ace: H17 basic strategy already doubles it, so the count-based play (+1) exists only under S17 with four or more decks.

**With one deck, published numbers disagree with each other.** Read in December 2026, for one deck:

| Play | [Snyder](https://www.lasvegasadvisor.com/gambling-with-an-edge/algebraic-approximation-of-optimum-blackjack-strategy-for-card-counters-revised/), S17, from a formula | [cardcounter.com in 2005](https://web.archive.org/web/20050205124422/http://www.cardcounter.com/indices/-11111100-1.htm), H17 | [blackjackstrategy.io](https://blackjackstrategy.io/strategy/single-deck), two cards only |
|---|---|---|---|
| Take insurance | 1.42 ([exact](https://www.lasvegasadvisor.com/gambling-with-an-edge/algebraic-indices-for-unbalanced-count-systems/)) | 1 | 1.4 |
| Stand on 16 against 10 | 0.0 | 1 | 3 |
| Stand on 15 against 10 | 4.2 | 5 | 3 |
| Stand on 12 against 3 | 2.7 | 2 | 3 |
| Stand on 12 against 2 | 4.5 | 4 | 5 |

So we weighed every one of them ourselves, over hands of any number of cards and by the count as the game reads it: [The count-based plays, weighed again](simulation-results.md#the-count-based-plays-weighed-again). With four and six decks the taught numbers hold. With two decks 12 against a 2 waits until +5 where the dealer stands on soft 17, and until +4 where they hit, which the table above says too. With one deck insurance is right from +2, 12 against a 3 stands from +3, 12 against a 2 from +5, and 16 against a 10 can go either way at 0. That agrees with the published ones as far as they agree with each other.

**At one deck, running-count thresholds work just as well**: insurance at +1, 16 against 10 at +1, 15 against 10 at +2, 12 against 3 at +2, 12 against 2 at +3. In our runs these matched the true-count versions.

### What they are worth

Our simulation, in units won per 100 hands, betting one unit per true count point:

| Play | 1 deck | 2 decks | 4 decks | 6 decks |
|---|---|---|---|---|
| Insurance | 0.23 | 0.22 | 0.15 | 0.07 |
| 16 against 10 | 0.08 | 0.11 | 0.09 | 0.06 |
| 15 against 10 | 0.05 | 0.05 | 0.04 | 0.02 |
| 12 against 3 | 0.03 | 0.04 | 0.03 | 0.02 |
| 12 against 2 | 0.02 | 0.03 | 0.02 | 0.01 |

- These five captured 83 to 89% of the gain from all thirteen plays we tested.
- Double 10 against 10 is worth about as much as 12 against 2, so either could be fifth.
- Splitting tens against 5 or 6 ranks higher than some of these, but we leave it out. It is a well-known sign of a counter ([Modern Blackjack, page 126](https://www.qfit.com/book/ModernBlackjackPage126.htm)).
- One encyclopedia says insurance alone is worth [over 30%](https://www.blackjackreview.com/wp/encyclopedia/i/) of the gain from the standard list of 18 plays. Schlesinger's original table was not seen, so his exact figures are unverified.

## 6. How deep the cards are dealt

**No current survey was found.** The best data is old or anecdotal, so the ranges below are a judgment.

| Decks | What sources report | Suggested for the game |
|---|---|---|
| 1 | "Rule of 6": players plus rounds equals six. One player gets 5 rounds, two get 4, three get 3 ([2004](https://www.blackjackinfo.com/what-is-the-rule-of-6/), [2016](https://bj21.com/articles/card-counting/singledeckgameselection)). At 2.7 cards a hand, that is about 53 to 62% of the deck. A 2022 forum post reports only 18 to 20 cards at one casino (unverified) | Rule of 6 |
| 2 | 59.5% across the U.S. and 56% in Las Vegas in [2009](https://www.qfit.com/book/ModernBlackjackPage164.htm); 50 to 60% in a [2017 forum post](https://wizardofvegas.com/forum/gambling/blackjack/28689-comparing-2-deck-vs-6-deck-blackjack/); 67 to 75% at many Las Vegas casinos in a [2023 article](https://www.casino.org/blog/what-is-deck-penetration-in-blackjack-and-why-its-important/) | 60 to 65% |
| 4 | Nothing published found. Four-deck games were already rare in 2009: [4% of U.S. tables](https://www.qfit.com/book/ModernBlackjackPage158.htm) | 75% |
| 6 | 72% in [2009](https://www.qfit.com/book/ModernBlackjackPage164.htm); 75% as standard and 83% at some Strip games in [2017](https://wizardofvegas.com/forum/gambling/blackjack/28689-comparing-2-deck-vs-6-deck-blackjack/) | 75% |

The two-deck sources conflict: 2009 and 2017 say about 55 to 60%, 2023 says about 70%.

### How much depth matters

A great deal. Published, Hi-Lo with the true count: [1 deck](https://www.qfit.com/book/ModernBlackjackPage335.htm) (H17, no DAS, bets 1 to 4), [2 decks](https://www.qfit.com/book/ModernBlackjackPage327.htm) (H17, DAS, 1 to 6), [6 decks](https://www.qfit.com/book/ModernBlackjackPage309.htm) (H17, DAS, 1 to 12).

| Decks | Cards dealt | Player's edge | SCORE |
|---|---|---|---|
| 1 | 50% | 0.92% | 44 |
| 1 | 60% | 1.04% | 57 |
| 1 | 75% | 1.61% | 136 |
| 2 | 50% | 0.60% | 15 |
| 2 | 60% | 0.80% | 27 |
| 2 | 75% | 1.15% | 57 |
| 6 | 67% | 0.48% | 6 |
| 6 | 75% | 0.65% | 12 |
| 6 | 83% | 0.88% | 22 |

For four decks (our simulation, H17, DAS, 1 to 12): 0.78% and SCORE 17 at 67% dealt, 0.99% and SCORE 28 at 75%.

Dealing one deck to 75% instead of 50% triples the win rate. That makes depth a strong and honest lever: an owner who suspects the player can simply shuffle sooner.

### Single deck today

By 2022 only one 3:2 single-deck game was left in Las Vegas, and about 69% of Strip blackjack paid 6:5 ([Easy Vegas](https://easy.vegas/games/blackjack/trends), citing Vegas Advantage). No newer count was found. Single deck is a fine place to learn, but the skill a player takes to a table today is two decks and six.

## 7. Bet spreads and getting noticed

A spread is the smallest bet to the largest.

| Decks | Common spread | Source |
|---|---|---|
| 1 | 1 to 2, up to 1 to 4 | [Modern Blackjack, page 71](https://www.qfit.com/book/ModernBlackjackPage71.htm) and [111](https://www.qfit.com/book/ModernBlackjackPage111.htm): casinos don't tolerate more |
| 2 | 1 to 4, up to 1 to 8 | [Tables](https://www.qfit.com/book/ModernBlackjackPage327.htm). A [2024 casino-industry article](https://ggbmagazine.com/article/casino-ology-card-counting-indicators) says about 1 to 5 |
| 4 | 1 to 15 in the one plan found | [Modern Blackjack, page 72](https://www.qfit.com/book/ModernBlackjackPage72.htm), which shares it with six decks |
| 6 | 1 to 8, up to 1 to 16 | [Tables](https://www.qfit.com/book/ModernBlackjackPage309.htm). The same industry article says about 1 to 15, and the [Wizard](https://wizardofodds.com/games/blackjack/card-counting/high-low/) treats 1 to 15 as about the most aggressive advisable |

### What gets counters noticed

From [Modern Blackjack, pages 119 to 129](https://www.qfit.com/book/ModernBlackjackPage119.htm), and [the industry article](https://ggbmagazine.com/article/casino-ology-card-counting-indicators), written for casino staff:

- **Bets that follow the count.** This is the real evidence. Staff confirm a suspicion by comparing bets with the count, not from one hand ([Bill Zender](https://billzender.com/?p=1247)).
- A wide spread, especially at one deck. Single-deck tables are watched most closely.
- Raising after a loss, lowering after a win, or changing after a tie. Gamblers tend to do the reverse.
- Dropping from a big bet to the smallest right after a shuffle.
- Always taking insurance at the right moment, changing how 16 against 10 is played, and splitting tens.
- Staying too long. One long-standing rule is 45 minutes at a casino.
- Watching the discard tray.

**Sources conflict on jumps.** Modern Blackjack and the [Wizard](https://wizardofodds.com/games/blackjack/card-counting/introduction/) say more than doubling a bet draws attention. The industry article says counters climb slowly, and that a leap from $25 to $1,000 suggests someone who isn't counting.

**For the game's heat idea**: correct betting is itself the giveaway, so heat will always pull against the skill being taught. Two ways to keep them from fighting:

- Score bets on correctness alone, and let heat only affect the Story.
- Give the player answers that cost no accuracy, such as leaving the table, playing shorter sessions or choosing a smaller spread before sitting down.

## 8. Skill benchmarks

| Skill | Benchmark | Source |
|---|---|---|
| Count down one deck | 30 seconds, 25 is better, ending on the right count | [Blackjack Apprenticeship](https://www.blackjackapprenticeship.com/how-to-practice-blackjack/), unverified: search extract only, exact page not confirmed. It turned our reader away again on 2026-12-30 |
| Count down one deck | 20 seconds | [Modern Blackjack, page 78](https://www.qfit.com/book/ModernBlackjackPage78.htm) |
| Accuracy | 100 hands played perfectly | Blackjack Apprenticeship, same page, unverified |
| Team entry test | Perfect basic strategy, perfect running count and best bets; usually 4 to 6 months of work | An MIT team leader's account, unverified: search extract only, no page confirmed |

**What the game says about it:** "Players learn to do a deck in 20 seconds", from page 78 alone. Opened again on 2026-12-30, that page says that there's a reason why players learn to count down a deck in 20 seconds. It also says how: turn over every card but the last, and say what that one is. That's the drill in the game, [below](#a-deck-against-the-clock). The 30 seconds aren't used anywhere, because nobody could confirm them.

**No published error rate for "table-ready" was found.** Trainers say "perfect" and stop there. What is published is the cost of errors, read off the charts on [pages 410 and 411](https://www.qfit.com/book/ModernBlackjackPage410.htm). Figures are SCORE lost:

| Mistakes per 100 hands | 6 decks, bet off by one count | 6 decks, wrong play | 1 deck, bet off by one count | 1 deck, wrong play |
|---|---|---|---|---|
| 1 | about 2% | about 10% | about 4% | about 11% |
| 5 | about 8% | about 47% | about 20% | about 53% |

**Wrong plays cost several times more than slightly wrong bets.** A reasonable pass mark, which is our suggestion and not a standard: at most 1 wrong play and 3 wrong bets per 100 hands, and the running count exactly right at the shuffle.

### Table speed

Published, from Kilby's casino management book by way of [Wizard of Odds](https://wizardofodds.com/ask-the-wizard/136/):

| Players | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| Hands per hour | 209 | 139 | 105 | 84 | 70 | 60 | 52 |

At about 2.7 cards a hand, that is one card every 3 seconds on average, however many people are playing. More players means bigger bursts, not more cards. Counting a deck in 30 seconds is about 0.6 seconds a card, so the benchmark leaves a margin of five for bursts, decisions and distraction.

## 9. How often a perfect counter loses

**The working.** Over many hands, results settle into a bell curve. For a game with SCORE *S*:

- Hands needed for the expected win to equal one standard deviation: *N0* = 1,000,000 / *S*
- Chance of being behind after *n* hands = the share of a normal curve below -√(*n* / *N0*)

Example: four decks, 75% dealt, bets 1 to 12, SCORE 27.9.

1. *N0* = 1,000,000 / 27.9 = 35,800 hands.
2. For 500 hands: √(500 / 35,800) = 0.118.
3. The share of a normal curve below -0.118 is 45.3%.

Our simulation, H17, count-based plays, no mistakes:

| Game | Behind after 100 | After 500 | After 1,000 | After 10,000 | Average win per 100 hands | Typical swing over 1,000 hands |
|---|---|---|---|---|---|---|
| 1 deck, 5 rounds, bets 1 to 4 | 47% | 43% | 41% | 23% | 1.8 units | ±76 units |
| 2 decks, 65% dealt, 1 to 6 | 48% | 45% | 43% | 27% | 1.9 units | ±100 units |
| 4 decks, 75% dealt, 1 to 12 | 48% | 45% | 43% | 30% | 2.6 units | ±154 units |
| 6 decks, 75% dealt, 1 to 12 | 49% | 47% | 46% | 37% | 1.7 units | ±154 units |

**Checks**

- Playing sessions out directly at one deck, with a slightly different bet plan, gave 46.6%, 43.3% and 40.7% behind at 100, 500 and 1,000 hands. Under 1% finished exactly even.
- The published six-deck run in section 2 has SCORE 54.6. The same formula gives 47%, 43% and 41%.
- [Modern Blackjack](https://www.qfit.com/book/ModernBlackjackPage415.htm) reports winning 56% of 500-hand sessions and [75% of 10,000-hand trips](https://www.qfit.com/book/ModernBlackjackPage416.htm), in a better six-deck game than ours.

### What this means for the Finale

The Finale is won with money, so luck will decide it unless the design prevents that. Over 200 hands at four decks, a flawless player is behind 47% of the time.

The lever is how much the player brings compared with how much they must win. Chance of reaching a 100-unit target before going broke, at the four-deck game above with perfect play:

| Units brought | Chance of winning 100 more |
|---|---|
| 100 | 55% |
| 200 | 74% |
| 400 | 88% |

(Formula: (1 - e^(-kB)) / (1 - e^(-k(B + T))), with *B* the units brought, *T* the target, and *k* = 2 × average win per hand / variance per hand = 0.00217.)

These chances assume no limit on hands. A fair Finale needs a deep bankroll, a modest target, or free retries. The same warning applies to any level that asks for a minimum amount of cash: good play alone won't reliably reach it.

## 10. What the lessons say, and where it's from

Every step of a lesson names one of the headings below, and a test makes sure that the heading is there. The rules in the lessons are also written down as data, and another test holds each of them against every chart in this game.

### The rules the lessons teach

From the 4 to 8 deck H17 chart in [section 3](#3-one-chart-or-several):

| Hand | What to do |
|---|---|
| Hard 17 or more | Stand |
| Hard 13 to 16 | Stand against 2 through 6. Hit against 7 through ace |
| Hard 12 | Stand against 4, 5 and 6. Hit against anything else |
| Soft 17 or less | Never stand |
| Soft 18 | Hit against 9 and 10 |

- **Published:** always stand on hard 17 or more ([Wizard of Odds](https://wizardofodds.com/games/blackjack/strategy/4-decks/)). The rest is read off the same chart.
- **Left out on purpose,** because charts disagree, so there isn't one answer: soft 18 against a 2 and against an ace, and soft 19 against a 6. The play advice covers those. The lesson doesn't say what to do with soft 18 against a 7 or 8 either: it's a hand that can stand.
- **Arithmetic:** with a hard 16, any card above a 5 goes over 21. A 17 only wins if the dealer busts, because the dealer never stops below 17. A soft hand can't bust on one card, because its ace can count as 1.

### How often the dealer busts

Published, one deck, H17, after the dealer has looked for blackjack ([BlackjackInfo](https://www.blackjackinfo.com/dealer-outcome-probabilities/)). For 2 through 9 the [Wizard of Odds](https://wizardofodds.com/games/blackjack/appendix/2b/) has the same figures. His tens and aces are from before the dealer looks, so they're lower.

| Dealer shows | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | Ace |
|---|---|---|---|---|---|---|---|---|---|---|
| Busts | 36% | 38% | 41% | 43% | 44% | 26% | 24% | 23% | 23% | 20% |

So a 2 through 6 is trouble for the dealer, and a 7 or higher isn't. Even a 6 busts less than half the time, so no lesson says that the dealer will probably bust.

### When to double, and when to split

From the same chart:

| Hand | What to do |
|---|---|
| Hard 11 | Double against 2 through 10 |
| Hard 10 | Double against 2 through 9 |
| Hard 9 | Double against 3 through 6 |
| Soft 13 to 18 | Double against 5 and 6 |
| Aces and 8s | Always split |
| Tens and 5s | Never split |
| 2s, 3s, 6s, 7s and 9s | Split against 4, 5 and 6 |

- **Published:** the [Wizard of Odds](https://wizardofodds.com/games/blackjack/strategy/4-decks/) sums up his chart the same way for aces, 8s, tens and 5s.
- **In a lesson the first two are one rule:** with a 10 or 11, double when the dealer shows less. Then it says that a 10 just hits against an ace. It says nothing about 11 against an ace, because that depends on the town: double in Hot Springs and Reno, and either in Las Vegas.
- **"Do that a thousand times, and you're way ahead"** is about doubling 9 against a 5, which the player has just lost. Our simulation, one deck, H17, 400,000 hands each: doubling wins 0.41 bets a hand on average, and hitting 0.25. It wins 57% of the hands. After a thousand of them that's 414 bets ahead, give or take 120.
- **Left out because charts disagree, or it depends on doubling after a split:** 11 against an ace, 9 against a 2, most small pairs against a 2, 3, 7 or 8, 4s altogether, and 9-9 against an ace. 8 against 5 and 6 too, from the table in [section 3](#3-one-chart-or-several).
- **Left out only to keep it short,** although all the charts agree: splitting 2s and 3s against a 7, 6s against a 3, 7s against 2, 3 and 7, and 9s against 2, 3, 8 and 9, and doubling soft 15 to 18 against a 4, and soft 17 and 18 against a 3. The play advice has all of them.
- "Hit until you've got 17" includes 7-7 against a 10, where one deck's chart stands. The game takes either answer.
- **Not everywhere:** Reno only allows doubling on 10 or 11. The rule card there says that 9s and hands with an ace aren't doubled any more, and what to do with them: [below](#when-a-hand-cant-be-doubled-in-reno).
- **Is that enough?** Our simulation: 300,000 hands at one deck by a player who does exactly what the lessons say and nothing else. 98.8% of the plays were right. Level 1 asks for 90%.

### Insurance is a bet on a ten

- Insurance pays 2 to 1 if the dealer's face-down card is worth ten, so it breaks even when that happens 1 time in 3. The [Wizard of Odds](https://wizardofodds.com/games/blackjack/card-counting/introduction/) gives the same mark, 33.33%, and 30.87% as how often it happens at six decks.
- Tens, jacks, queens and kings are 4 of the 13 ranks. That's 30.8%, less than 1 in 3.
- Published: a player who goes by the chart turns down insurance every time, and "even money" too ([Wizard of Odds](https://wizardofodds.com/games/blackjack/strategy/4-decks/)). Even money is what insuring a blackjack comes to: one bet won, whatever the dealer has. With a high enough count that changes, as in [section 5](#5-count-based-plays). Level 8 teaches it.

### The running count

- **Published:** it starts at zero when the cards are shuffled, and every card that's revealed is added to it ([Wizard of Odds](https://wizardofodds.com/games/blackjack/card-counting/high-low/)). A shuffle sets it back ([Wikipedia](https://en.wikipedia.org/wiki/Card_counting)).
- **It follows from that,** though neither page says so in as many words, that it goes on from one hand to the next, that it doesn't matter who a card was dealt to, and that the dealer's face-down card isn't counted until it's turned over.

### Counting two cards at once

- **Published:** most people count the cards in pairs, starting when the second card is dealt to each hand, and a high card and a low card in one hand cancel each other out ([Modern Blackjack, page 77](https://www.qfit.com/book/ModernBlackjackPage77.htm)). [Page 78](https://www.qfit.com/book/ModernBlackjackPage78.htm) says to practice two cards at a time. The book teaches a system called REKO there. It counts a 7 as +1, and every other card as Hi-Lo does, so nothing changes for a low card and a high one.
- A practice site says the same about Hi-Lo itself: [Black Jack Training](https://black-jack-training.com/learn/hi-lo-system).
- **Arithmetic:** +1 and −1 make 0, whoever has the two cards. So any low card cancels any high one on the table, and a 7, 8 or 9 can be skipped anyway.

### What a count is worth

Our simulation, with this game's own rules in Hot Springs and the taught chart. It's from [simulation-results.md](simulation-results.md#what-each-count-is-worth), where every count from −8 to +8 is:

| Running count before the hand | Player's edge | Out of every $100 bet |
|---|---|---|
| −3 | -2.20 ± 0.07% | About $2 lost |
| 0 | 0.04 ± 0.03% | About even |
| +1 | 0.84 ± 0.05% | |
| +3 | 2.17 ± 0.07% | About $2 won |

- **Published:** the rule of thumb is half a percent for each point of the *true* count ([section 2](#2-edge-per-true-count-point)). At one deck a running count of +3 is a true count of 4 to 6, so the two agree.
- **On average, and not every time.** Even a flawless player is behind after 100 hands almost half the time ([section 9](#9-how-often-a-perfect-counter-loses)).
- **Over 100 hands of level 5,** the bet table wins 1.26 smallest bets, which is $6.30. The smallest bet every time loses 0.08 of one, which is 40 cents ([against flat bets](simulation-results.md#the-bet-tables-against-flat-bets)). So a lesson may say "about $6", and "about breaks even".

### The bets at level 5

| Running count | Bet |
|---|---|
| 0 or lower | $5 |
| +1 | $10 |
| +2 | $15 |
| +3 or higher | $20 |

- Decision 56. It's the one-deck plan in [section 4](#a-starter-bet-plan). The 98% there is with count-based plays, and at level 5 nobody plays by the count yet. What it wins without them is in the simulation above.
- **Why it stops at $20:** a bigger bet wins more on average, and goes broke more often. With the $1,000 that the level takes, somebody who bets by this table is hardly ever broke by the end of it ([going broke at a level](simulation-results.md#going-broke-at-a-level)).
- **After a shuffle** the count is 0, so the bet is $5.

### A deck against the clock

- **Arithmetic:** a deck has 20 cards that count +1 and 20 that count −1, so a whole one comes to zero. With one card left, the count is the opposite of what that card counts.
- **The time to aim for** is in [section 8](#8-skill-benchmarks): 20 seconds.
- **How far a guess gets,** in our own simulation (`src/ui/deck/guessers.test.ts`). The count is asked for twice on the way and once before the last card. From one stop to the next it changes by anything from −6 to +6, each as likely as any other, and the last card is a low one, a high one or neither, whatever came before it. So somebody who turns the cards without looking gets all three right about 1 time in 500. Whoever adds up the last few cards at every question, and says what's likeliest then, gets further:

  | Who | The last 3 cards | The last 7 | The last 12 | The last 13 |
  |---|---|---|---|---|
  | The robot in the test, which has learned from 25,000 of these decks | 1 in 201 | 1 in 113 | 1 in 34 | 1 in 26 |
  | The best there can be | 1 in 168 | 1 in 89 | 1 in 27 | 1 in 19 |

  They aren't the same guesser. The robot only knows roughly how many cards have been turned since the last question, in threes, and whether the count was above or below zero there. The best there can be knows both exactly, and how these decks are put together. That row is worked out, from how likely every mix of low, high and neutral cards is in each part of the deck. The same calculation gives 1 in 471 for whoever sees nothing at all. Both rows were then played on 100,000 decks, and the second came out within what chance does to it: 1 in 164, 91, 27 and 19. Knowing which cards they were, and not only what they add up to, hardly changes it: 1 in 26 with the last twelve
- **What that doesn't stop:** somebody who counts up to the second stop and then turns the rest without counting still guesses the end right 1 time in 3. Somebody who guesses at the first stop and counts from there on gets through 1 time in 13. Both have counted most of the deck.

### The true count

- **Published:** divide the running count by the decks left, and that's the true count ([Wizard of Odds](https://wizardofodds.com/games/blackjack/card-counting/high-low/), [QFIT](https://www.qfit.com/CalculatingTrueCounts.htm), whose example is +6 with three decks left, a true count of +2). Both were opened in December 2026.
- **Arithmetic:** a deck has 20 cards worth +1 and 20 worth −1, so all of its values together come to zero. What's been seen and what hasn't add up to that. So at a running count of +4 there are four more high cards than low ones among the cards that nobody has seen, however many those are. With one deck left they're a bigger share of what's coming than with two. "Four extra high cards" in the lesson means exactly that. The burned card is one of those nobody has seen.
- **Half decks:** doubling both numbers leaves the answer as it is, so 5 over 1½ is 10 over 3, and 3 over ½ is 6 over 1. That's arithmetic, and the lesson says it that way because it needs no fractions.
- **It follows from that,** though neither page says so in as many words, that a new card is added to the running count and never to the true one, which is worked out again before each bet.
- **The same running count can call for two different bets.** +4 is a true +2 with two decks left, and +4 with one. +9 is a true +2 with four decks left, +3 with three, +4 with two and +9 with one. In Reno +9 always gets the biggest bet, because nobody ever has more than two decks left there. So the lesson shows it with four decks, as something that isn't there yet. The bets it names are Reno's, because it's at a table with those bets.

### Rounding the true count

- **Published:** a count that doesn't come out whole is always rounded down, also below zero. That's the most popular way now, and it does about as well as rounding to the nearest ([QFIT](https://www.qfit.com/CalculatingTrueCounts.htm)). Its example is the one in the lesson: with 2 decks left, +3 is 1.5 and becomes 1, and −1.5 becomes −2.
- **Some do it another way:** the [Wizard of Odds](https://wizardofodds.com/games/blackjack/card-counting/high-low/) rounds 1.75 up to 2 in his example, "to keep it simple". The lesson says how it's done here, and not that everybody does.
- **Never more than there is:** the lower number is never above the exact one, so nobody bets on half a point.

### How thick a deck looks

Opened and read on December 31, 2026:

- **Measured:** a collector put a digital caliper on 52 cards each of about seventy kinds of deck, nearly all made by the United States Playing Card Company ([Playing Card Forum, pages 1 and 2](https://www.playingcardforum.com/index.php?topic=12807.25)). They run from 12.5 to 15.7 millimeters. Today's Bicycle cards are 14.9 to 15.2, and decks with a casino's name on them 12.9 to 15.1: Showboat 12.85 to 13.10, Golden Nugget (1974) 14.50 to 14.55, Dunes 14.75 to 14.80, Emerald 15.00 to 15.05.
- **A page about counting** gives "roughly five-eighths of an inch" for a deck, which is 15.9 millimeters ([Blackjackman](http://blackjackman.com/cardcounting.html)).
- **Used cards are a little thicker than new ones,** says a card counter who practices with them ([BlackjackInfo forum](https://www.blackjackinfo.com/community/threads/deck-estimation.9732/)). Nobody there measured it.
- **Width:** 63 millimeters, or 2½ inches, for the wide size, and 56 for the narrow one ([MakePlayingCards](https://www.makeplayingcards.com/printed-card-types.aspx)).
- **Arithmetic:** 14.5 to 15.9 millimeters beside 63 is 0.23 to 0.25 of the width. So a deck is about a quarter as high as a card is wide, and two are about half.

| Where | A deck, in card widths | In millimeters, for a card 63 wide |
|---|---|---|
| Bicycle, measured | 0.24 | 14.9 to 15.2 |
| "Five-eighths of an inch" | 0.25 | 15.9 |
| The tray in this game (`src/table/tray.ts`) | 0.245 | 15.4 |

- **The game draws it as it is,** so nothing had to be changed. What's learned from this tray holds at a real one with the same cards. With the narrow ones a deck looks a little thicker.
- **Not true everywhere:** the thinnest decks that were measured are a fifth thinner. A counter who means it looks at the tray of their own casino first.

### What makes a pit boss look up

This is about the pit boss in the game, and everything in it is how `src/heat/heat.ts` works. [Section 7](#7-bet-spreads-and-getting-noticed) has what real ones look for, and [simulation-results.md](simulation-results.md#heat) how the numbers were settled.

- **He looks up when a bet is more than twice the last one.** No step of the bet table is more than a doubling, so one step at a time is never noticed. Two or three at once are, and the count can jump that far in one hand. Going back down never is.
- **Doubling the last bet and no more is always safe, and at a good count it's still right:** from twice the smallest bet up, every bet at a good count is right ([decision 62](../decisions.md)).
- **On the phone** he's describing the player, and after three hands they're out. The first time, each of the four ways out gets him to hang up.

| What to do | What it does | What it costs |
|---|---|---|
| Tip the dealer | He hangs up. Each tip does 0.6 of what the last one did | One smallest bet, $25 in Reno |
| Order a drink | The same, and a little more for each of the next four hands | A stranger talks through those |
| Sit a hand out | The same. Each one does 0.9 of what the last one did | No bet, and the cards still count. After two, the dealer wants to see three bets for each |
| Walk away | It's over, and the player keeps their money | The shoe. Only what went wrong in it counts |

### What a true count is worth in Reno

Our simulation, with this game's own rules in Reno and the taught chart. It's from [simulation-results.md](simulation-results.md#what-each-count-is-worth), where every count from −8 to +8 is:

| True count before the hand | Player's edge |
|---|---|
| 0 | -0.59 ± 0.04% |
| +1 | -0.11 ± 0.05% |
| +2 | 0.36 ± 0.05% |
| +3 | 0.78 ± 0.07% |
| +4 | 1.19 ± 0.07% |

- **So a true +1 is about even there, and from +2 the player is ahead.** In Hot Springs it's about even at 0 already ([above](#what-a-count-is-worth)).
- **Reno's rules are worse for the player:** two decks, doubling only on 10 or 11, and never after a split. The house is 0.75% ahead there with basic strategy ([section 1](#1-house-edge-with-basic-strategy)), and about even in Hot Springs.

### The bets from level 6

| True count | Bet, in smallest bets | In Reno |
|---|---|---|
| +1 or lower | 1 | $25 |
| +2 | 2 | $50 |
| +3 | 4 | $100 |
| +4 or higher | 8 | $200 |

- Decision 30. How it compares with other tables is in [simulation-results.md](simulation-results.md#the-four-steps-against-other-bet-tables).
- **It's the owner's to change,** in `TRUE_COUNT_BETS`. The lesson's list comes from there, and a test holds every bet that's said to it.

### The plays that go by the count

Decision 57, with the published numbers from [section 5](#5-count-based-plays):

| Play | From a true count of | Below it |
|---|---|---|
| Take insurance | +3 | Never |
| Stand on 16 against a 10 | 0 | Hit |
| Stand on 15 against a 10 | +4 | Hit |
| Stand on 12 against a 3 | +2 | Hit |
| Stand on 12 against a 2 | +3 | Hit |

- **They're for hard hands of any number of cards,** and the count is the one at that moment, with the player's own cards in it.
- **Insurance breaks even when 1 card in 3 is a ten** ([above](#insurance-is-a-bet-on-a-ten)). In Reno it wins 1.6% of what it costs at a true +3, which is 33.9% tens, and loses 0.9% at +2, which is 33.0% ([weighed again](simulation-results.md#the-count-based-plays-weighed-again)). It doesn't matter what the player holds. Taking it with a 19 and losing to a blackjack comes out even: the bet is lost, and insurance wins twice its half.
- **A pair of 8s is split at every count.** It's a pair before it's a 16. And no hand with an ace that counts as 11 has one of these plays.
- **Why standing gets better:** a high count means more tens among the cards to come. A ten busts a hard 12 to 16, and it busts the dealer's too.
- **"Two and three":** against a 3 it takes +2, and against a 2 it takes +3. The two numbers always add up to five. That's chance, and only there to remember them by.
- **Nothing here says to double.** At a true +4 doubling 10 against a 10 would pay too, in [section 5](#5-count-based-plays), but it isn't one of the five.

### When a hand can't be doubled in Reno

- **Published:** where the chart says to double and the table won't allow it, hit. Only soft 18 and 19 stand ([section 3](#3-one-chart-or-several)).
- So in Reno a 9 is hit, and so is a hand with an ace up to soft 17. Soft 18 stands where it would have been doubled, which is against a 5 or 6 in what level 1 teaches.

### Why low cards leaving helps

Published reasons, mostly from the [Wizard of Odds](https://wizardofodds.com/games/blackjack/card-counting/introduction/):

- **The dealer has to hit 12 through 16, and the player doesn't.** A low card saves the dealer there, and a ten busts them. [Wikipedia](https://en.wikipedia.org/wiki/Card_counting) gives the same reason from the dealer's side.
- **Blackjacks:** with more tens and aces both sides get more of them, but only the player is paid 3 to 2.
- **Doubling, splitting and insurance** all do better with more tens left.

The Wizard's six-deck table says how much each is worth to a counter: standing at the right moment 40%, insurance 34%, doubling 9%, blackjacks 7%, surrender 6%, and splitting 4%. The lesson shows the first of these, because it can be seen in one hand.

### What each card's leaving is worth

How much the player's edge changes when one card is taken out of the deck, in percent of a bet:

| Gone | Hi-Lo counts it | Published, six decks, H17 | Published, deck count not given | Our simulation, one deck, H17 |
|---|---|---|---|---|
| 2 | +1 | +0.071 | +0.38 | +0.36 ± 0.06 |
| 3 | +1 | +0.086 | +0.44 | +0.43 ± 0.06 |
| 4 | +1 | +0.117 | +0.55 | +0.56 ± 0.06 |
| 5 | +1 | +0.143 | +0.69 | +0.68 ± 0.06 |
| 6 | +1 | +0.084 | +0.46 | +0.46 ± 0.06 |
| 7 | 0 | +0.038 | +0.28 | +0.25 ± 0.06 |
| 8 | 0 | -0.010 | 0 | 0.00 ± 0.06 |
| 9 | 0 | -0.045 | -0.18 | -0.20 ± 0.06 |
| 10, jack, queen or king | −1 | -0.097 | -0.51 | -0.54 ± 0.06 |
| Ace | −1 | -0.084 | -0.61 | -0.53 ± 0.06 |

- Six decks: [Wizard of Odds, Appendix 7](https://wizardofodds.com/games/blackjack/appendix/7/). One card is a smaller part of six decks, so every figure is smaller. The order is what counts.
- The other published column is from [Modern Blackjack, page 85](https://www.qfit.com/book/ModernBlackjackPage85.htm). The page doesn't say which game it's for. It fits one deck.
- Ours is from the game's own engine, 40 million hands for each row: `npm run simulate one-card-gone`, in [simulation-results.md](simulation-results.md#one-card-gone).
- **What a lesson may say:** 2 through 6 leaving helps the player, and tens and aces leaving hurts. The 7, 8 and 9 matter least. A 7 does help a little, and a 9 hurts a little, so it's "hardly" and not "never".

## How our own numbers were made

- One player against the dealer, blackjack paying 3:2, no surrender, up to four hands from splits, aces split once with one card each.
- Chart costs: 3 billion hands per rule set, with each chart playing the same cards. Error about 0.0003 points.
- Counting: 1 billion hands per setup (600 million for four decks), one card burned. Bets were chosen afterward from the recorded results at each count and depth.
- Thresholds: 200 million hands per play (30 million for four decks), at random depths between 15% and 75% dealt.

**Checked against published figures**

| Quantity | Published | Ours |
|---|---|---|
| House edge, 1 deck, H17, no DAS | 0.1881% | 0.1878% |
| House edge, 6 decks, S17, DAS | 0.4062% | 0.4063% |
| Cost of the multi-deck S17 chart at 1 deck, H17 | 0.038% | 0.038% |
| Insurance threshold, 1 deck | 1.42 | 1.43 |
| SCORE, 1 deck, 50% dealt, 1 to 4 | 44.4 | 42.4 |
| SCORE, 2 decks, 75% dealt, 1 to 6 | 56.6 | 58.6 |
| SCORE, 6 decks, 75% dealt, 1 to 12 | 11.7 | 11.9 |

**Limits**: other players at the table were not simulated, and real players make mistakes. The later runs in [simulation-results.md](simulation-results.md) have both, with the game's own engine, and their code is in this repo.

## Not verified

- **Current dealing depth** for any deck count. The newest sources are single articles or forum posts.
- **Blackjack Apprenticeship's figures.** Its site blocks automated reading, so they come from search extracts. Open the pages before quoting them.
- **Schlesinger's original values** for each count-based play.
- **A numeric pass mark** used by any trainer or team.
- **How accurately people judge decks left.**
- **How thick a casino's used cards are.** Nobody was found who measured them.
- **Four-deck depth and spreads in real casinos**, beyond the one plan cited.
- **The best four-deck bet plan.** The starter plan above is known to be too cautious.
