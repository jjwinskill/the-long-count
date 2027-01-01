import { bestBet } from '../src/counting/bets.ts';
import { bestPlay, shouldInsure } from '../src/counting/strategy.ts';
import { cardsLeft, decksLeft, trueCount } from '../src/counting/true-count.ts';
import { findLevel } from '../src/progress/levels.ts';
import { LEVERS, STAGES, type Lever } from '../src/heat/heat.ts';
import { SaveSlot } from '../src/progress/save.ts';
import { levelOf, newStory } from '../src/progress/story.ts';
import { paceAfter } from '../src/progress/streak.ts';
import { CHIPS, chipsFor } from '../src/table/chips.ts';
import { PLAYER } from '../src/ui/game/sitting.ts';
import { StandIn } from '../src/ui/game/stand-in.ts';
import { Playthrough, type Game } from '../src/ui/levels/playthrough.ts';
import { Memory } from '../src/ui/levels/testing/robot.ts';
import { chipsToBetWith } from '../src/ui/game/wording.ts';
import { THINKS } from './a-persons-pace.ts';

/**
 * How long a level takes, for hundreds of players in a few seconds. It's the real level with the real
 * timing of the table, but nothing is drawn and nobody waits: the time is only added up. The player
 * is the one from `how-fast.ts`, which plays the real page. Use that one to confirm what comes out.
 *
 *   node e2e/how-long.ts 7 --tries 200 --careful --unwatched --own-speed
 *   node e2e/how-long.ts 7 --with '{"length":{"hands":40},"pace":"brisk"}'
 *
 * The second one tries a change to the level, before anybody makes it.
 */
const [number = '7', ...rest] = process.argv.slice(2);
const at = rest.indexOf('--tries');
const tries = at < 0 ? 200 : Number(rest[at + 1]);
const isCareful = rest.includes('--careful');
const isWatched = !rest.includes('--unwatched');
const staysSlow = rest.includes('--own-speed');
const change = rest.indexOf('--with');
if (change >= 0) tryOut(findLevel(Number(number)), JSON.parse(rest[change + 1]!) as object);
/** A right answer goes away by itself after this long, in `CountCheck.tsx`. */
const RIGHT_STAYS = 1_300;

type On = 'bets' | 'plays' | 'counts' | 'the pit boss' | 'the dealer';
interface Try {
  hands: number;
  dealt: number;
  checks: number;
  tables: number;
  levers: number;
  took: number;
  spent: Record<On, number>;
  out: number;
}

const all = Array.from({ length: tries }, (_, seed) => play(seed + 1));
const sorted = all.map(({ took }) => took / 60_000).toSorted((a, b) => a - b);
const part = (share: number) => sorted[Math.floor(share * (sorted.length - 1))]!.toFixed(1);
const mean = (of: (one: Try) => number) => all.reduce((sum, one) => sum + of(one), 0) / all.length;
console.log(
  `Level ${number}, ${tries} tries: ${part(0.5)} minutes in the middle. One in ten takes less than ${part(0.1)}, one in ten more than ${part(0.9)}, and the longest ${part(1)}.`,
);
console.log(
  `${mean((one) => one.dealt).toFixed(0)} hands, ${mean((one) => one.checks).toFixed(0)} count checks, ${mean((one) => one.tables).toFixed(2)} tables, ${mean((one) => one.levers).toFixed(1)} levers pulled, thrown out ${mean((one) => one.out).toFixed(2)} times.`,
);
const on = ['the dealer', 'bets', 'plays', 'counts', 'the pit boss'] as const;
console.log(
  on.map((what) => `${what} ${mean((one) => one.spent[what] / 60_000).toFixed(1)}`).join(', ') +
    ' minutes',
);

/** Puts what's in the change in place of what the level has, as deep down as it goes. */
function tryOut(level: object, change: object): void {
  const into = level as Record<string, unknown>;
  for (const [name, value] of Object.entries(change)) {
    const isDeep = typeof value === 'object' && value !== null;
    // Levels share some of their parts, so it's a copy that changes.
    if (isDeep) tryOut((into[name] = { ...(into[name] as object) }), value as object);
    else into[name] = value;
  }
}

function play(seed: number): Try {
  const slot = new SaveSlot<Game>(new Memory(), 'game', 'somebody');
  const through = new Playthrough(
    slot,
    newStory<Game['seat'] & object>({ name: 'Sam', seed }, Number(number)) as Game,
    null,
    () => ({ heat: isWatched, talk: true }),
  );
  const { story } = through;
  const level = levelOf(story);
  through.goOn();
  const spent: Try['spent'] = {
    bets: 0,
    plays: 0,
    counts: 0,
    'the pit boss': 0,
    'the dealer': 0,
  };
  const result = { checks: 0, tables: 0, levers: 0, out: 0 };
  const pulled: Lever[] = [];
  while (story.step === 'table') {
    const stage = new StandIn(level.pace);
    const sitting = through.sitAt(stage);
    result.tables += 1;
    let [last, seen] = [0, ''];
    while (!sitting.view.over) {
      stage.playback.pace = staysSlow ? level.pace : paceAfter(level, story.streak);
      const { view } = sitting;
      const { table, count } = sitting.saved;
      const now = level.playsBy === 'chart' ? null : trueCount(count.running, count.cardsLeft);
      const think = (what: On, milliseconds: number) => {
        spent[what] += milliseconds;
        stage.playback.advance(milliseconds);
      };
      switch (view.step) {
        case 'watch':
          think('the dealer', 20);
          break;
        case 'broke':
          sitting.buyIn();
          break;
        case 'bet': {
          if (view.heat) {
            if (view.heat.words !== seen) think('the pit boss', THINKS.pit);
            seen = view.heat.words;
            const isClose = STAGES.indexOf(view.heat.stage) >= STAGES.indexOf('at the table');
            const order: Lever[] = ['tip', 'drink', 'sit out', 'walk away'];
            const lever =
              isClose &&
              order.find(
                (one) => view.heat!.levers[one] === null && !pulled.slice(-2).includes(one),
              );
            if (lever && LEVERS.includes(lever)) {
              think('the pit boss', THINKS.lever);
              pulled.push(lever);
              result.levers += 1;
              sitting.pull(lever);
              break;
            }
          }
          const wish =
            level.passMarks.bets === null
              ? table.smallestBet
              : bestBet(table, PLAYER, count.running, level.betTable);
          const bet = isCareful && last > 0 ? Math.min(wish, 2 * last) : wish;
          const byTrue = level.betTable.by === 'true';
          think('bets', THINKS.bet + (byTrue ? THINKS.divide : 0));
          const chips = chipsToBetWith(CHIPS, table.smallestBet, 4);
          think(
            'bets',
            THINKS.chip * Math.max(1, chipsFor(bet).filter((c) => chips.includes(c)).length),
          );
          think('bets', THINKS.deal);
          sitting.addChip(bet);
          last = bet;
          sitting.deal();
          break;
        }
        case 'insurance': {
          think('plays', THINKS.insurance);
          const should = shouldInsure(table, now);
          if (should) think('plays', THINKS.divide);
          sitting.insure(should);
          break;
        }
        case 'play': {
          think('plays', THINKS.play);
          const should = bestPlay(table, now);
          if (should !== bestPlay(table, null)) think('plays', THINKS.divide);
          sitting.play(should);
          break;
        }
        case 'check': {
          const { inShoe } = cardsLeft(table);
          think('counts', THINKS.count + THINKS.enter);
          result.checks += 1;
          sitting.answer(
            {
              'running count': count.running,
              'true count': trueCount(count.running, inShoe),
              'decks left': decksLeft(inShoe),
            }[view.check!.question],
          );
          think('counts', RIGHT_STAYS);
          sitting.carryOn();
          break;
        }
      }
    }
    if (sitting.view.over!.how === 'thrown out') result.out += 1;
    if (!through.leaving.isLevelOver) spent['the pit boss'] += THINKS.leave;
    through.getUp();
  }
  const took = Object.values(spent).reduce((sum, one) => sum + one, 0);
  return { ...result, hands: story.card.hands, dealt: story.card.dealt, took, spent };
}
