# Simulation results

What the game's own rules, chart, count and bets come to when they're played out. Made in December 2026 with the simulator in `tools/simulator/`, which plays the same engine that the game does.

**How to read the numbers**

- **±** is the margin of error. The truth is inside it 19 times out of 20.
- **Bets** are smallest bets, unless there's a dollar sign.
- Every table was put here by the command above it, and the same command gives the same table again on any computer. The seeds were fixed before the first run.

SUMMARY

## House edge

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

`npm run simulate house-edge-rest -- --write`

<!-- house-edge-rest -->
<!-- end of house-edge-rest -->

`npm run simulate one-chart -- --write`

<!-- one-chart -->
<!-- end of one-chart -->

## What each town is worth

`npm run simulate towns -- --write`

<!-- towns -->
<!-- end of towns -->

## What each count is worth

`npm run simulate counts -- --write`

<!-- counts -->
<!-- end of counts -->

## The bet tables against flat bets

`npm run simulate against-flat -- --write`

<!-- against-flat -->

| Level | Flat bets | With the bet table | Difference | Difference in dollars |
| --- | --- | --- | --- | --- |
| Level 5 | -0.08 ± 0.02 | 1.26 ± 0.04 | +1.34 ± 0.02 | +$6.70 ± 0.12 |
| Level 6 | -0.81 ± 0.02 | 0.74 ± 0.07 | +1.54 ± 0.06 | +$38.61 ± 1.40 |

<!-- end of against-flat -->

## The four steps against other bet tables

`npm run simulate bet-tables -- --write`

<!-- bet-tables -->
<!-- end of bet-tables -->

`npm run simulate bet-tables-elsewhere -- --write`

<!-- bet-tables-elsewhere -->
<!-- end of bet-tables-elsewhere -->

## Going broke at a level

`npm run simulate levels -- --write`

<!-- levels -->
<!-- end of levels -->

## What a montage pays

`npm run simulate montages -- --write`

<!-- montages -->
<!-- end of montages -->

## The climb

`npm run simulate climb -- --write`

<!-- climb -->
<!-- end of climb -->

## The opening montage

`npm run simulate opening-montage -- --write`

<!-- opening-montage -->
<!-- end of opening-montage -->

## The last night

`npm run simulate last-night -- --write`

<!-- last-night -->
<!-- end of last-night -->

## Players who are missing a skill

`npm run simulate missing-skills -- --write`

<!-- missing-skills -->
<!-- end of missing-skills -->
