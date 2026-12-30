import type { TableEvent } from '../../../engine/events.ts';
import { seededRandom, type RandomSource } from '../../../engine/shuffle.ts';
import { AID_SETTINGS, AIDS, type Aid } from '../../../progress/aids.ts';
import {
  ASKS,
  FREE_PLAY_UPGRADES,
  noNumbers,
  rulesOf,
  type ANSWERS,
  type Numbers,
  type TableChoice,
} from '../../../progress/free-play.ts';
import { SaveSlot, type Keeper } from '../../../progress/save.ts';
import { LEVERS } from '../../../heat/heat.ts';
import { PLAYS, type Sitting } from '../../game/sitting.ts';
import { StandIn } from '../../game/stand-in.ts';
import type { TableSettings } from '../../levels/playthrough.ts';
import { Memory } from '../../levels/testing/robot.ts';
import { pickTable, Visit, type Free } from '../visit.ts';
import { Referee } from './referee.ts';

/** How somebody plays who's at a table in Free Play a lot. */
export interface Regular {
  /** How often they do what's right, going by the referee. Otherwise it's anything at all. */
  knows?: number;
  /** How often they close the page, after any move and while cards are in the air. */
  leaves?: number;
  /** How often they change something behind the settings button. */
  changes?: number;
  /** How often they ask for help while the cards are still coming, when they come back to that. */
  peeks?: number;
  /** How often they get up, and go on at the next table. */
  walks?: number;
}

/**
 * Plays Free Play through the page's own code, with a stand-in for the table, and has the referee
 * look on. Everything that's judged, paid or added up is compared with what the referee makes of it.
 */
export class Regulars {
  readonly memory: Keeper;
  readonly settings: TableSettings;
  referee: Referee;
  visit: Visit;
  sitting: Sitting;
  /** What the numbers should be by now. */
  readonly numbers: { visit: Numbers; altogether: Numbers };
  /** What didn't fit, with where it was. */
  readonly problems: string[] = [];
  hands = 0;
  pages = 0;
  tables = 1;
  /** How often each question came, and how often something was right or wrong. */
  readonly asked = { 'running count': 0, 'true count': 0, 'decks left': 0 };
  readonly judged = { right: 0, wrong: 0 };
  #stage = new StandIn();
  readonly #how: Regular;
  readonly #random: RandomSource;
  /** Apart from the rest, so that somebody who leaves the page makes the same moves otherwise. */
  readonly #leaving: RandomSource;
  /** Aids that have been on the table since the last hand was over. */
  #seen = new Set<Aid>();
  /** Those that were asked for, and will be there until the next move. */
  #asked = new Set<Aid>();
  #choice: TableChoice;
  /** What the referee had seen the player win at this table when it was last written down. */
  #written = 0;
  #isInHand = false;
  /** They've dealt, and the money of that hand isn't written down yet. */
  #isOwed = false;
  /** The last play, for saying what went wrong. */
  #last = 'the first move';

  constructor(
    choice: TableChoice,
    seed: number,
    how: Regular = {},
    { heat = true, talk = true }: Partial<TableSettings> = {},
    memory: Keeper = new Memory(),
    last: Free | null = null,
  ) {
    this.memory = memory;
    this.settings = { heat, talk };
    this.#how = how;
    this.#random = seededRandom(seed);
    this.#leaving = seededRandom(-1 - seed);
    this.#choice = choice;
    const free = pickTable(choice, seed, last);
    this.numbers = { visit: noNumbers(), altogether: structuredClone(free.altogether) };
    this.referee = new Referee(rulesOf(choice), choice.smallestBet, free.cash);
    this.visit = this.#page(free);
    this.sitting = this.#sit();
    this.#lookAtAids();
  }

  slot(who: string): SaveSlot<Free> {
    return new SaveSlot<Free>(this.memory, 'free-play', who, FREE_PLAY_UPGRADES);
  }

  #page(free: Free): Visit {
    this.pages += 1;
    return new Visit(this.slot(`page${this.pages}`), free, () => this.settings);
  }

  #sit(): Sitting {
    this.#stage = new StandIn();
    const sitting = this.visit.sitAt(this.#stage);
    // Only now: whatever the player had already seen has been heard before.
    this.#stage.listen({ shown: (event) => this.#hear(event) });
    return sitting;
  }

  #hear(event: TableEvent): void {
    this.referee.hear(event);
    this.#check(event.type);
  }

  /** Closes the page, wherever things are, and opens it again. */
  reopen(): void {
    const found = this.slot('looks').look();
    if (found.kind !== 'game') throw new Error(`There's no table any more: ${found.kind}`);
    this.visit = this.#page(found.game);
    this.sitting = this.#sit();
    this.#check('opening the page again');
  }

  #say(problem: string): void {
    this.problems.push(`hand ${this.hands}: ${problem}`);
  }

  /** Whatever can be seen right now has to be what the referee makes of it. */
  #check(when: string): void {
    const { referee, sitting } = this;
    if (referee.problems.length > 0) this.#say(referee.problems.splice(0).join('; '));
    const { view } = sitting;
    const fits = (what: string, is: unknown, should: unknown) => {
      if (JSON.stringify(is) !== JSON.stringify(should)) {
        this.#say(`${what} after ${when}: ${JSON.stringify(is)}, not ${JSON.stringify(should)}`);
      }
    };
    if (view.step === 'over') return;
    fits('cash', view.cash, referee.cash);
    if (view.aids.running !== null) fits('running count', view.aids.running, referee.running);
    if (view.aids.trueCount !== null && !referee.trueCounts.includes(view.aids.trueCount)) {
      fits('true count', view.aids.trueCount, referee.trueCounts);
    }
  }

  /** The numbers that are kept have to be the ones that the referee has added up. */
  checkNumbers(): void {
    const { visit, altogether } = this.visit.free;
    if (JSON.stringify({ visit, altogether }) === JSON.stringify(this.numbers)) return;
    const [is, should] = [visit, this.numbers.visit].map((one) => JSON.stringify(one));
    this.#say(`numbers: ${is}, not ${should}, after ${this.#last}`);
    // Or the same thing would be said after every move from here on.
    Object.assign(this.numbers, structuredClone({ visit, altogether }));
  }

  playHands(hands: number): void {
    const until = this.hands + hands;
    for (let moves = 0; this.hands < until || !this.#isBetween; moves++) {
      if (moves > 400 * hands + 2_000) throw new Error('It never came to an end');
      this.move();
    }
    this.checkNumbers();
  }

  /** Once: whatever comes next. */
  move(): void {
    const { leaves = 0, changes = 0 } = this.#how;
    if (changes > 0 && this.#random() < changes) this.#changeSomething();
    this.#play();
    // Sometimes they leave while the cards are still coming.
    const halfway = this.#leaving() < leaves;
    this.#stage.playback.advance(halfway ? 2_000 * this.#leaving() : 60_000);
    this.#handOver();
    if (halfway || this.#leaving() < leaves) this.reopen();
    this.checkNumbers();
  }

  get #isBetween(): boolean {
    return this.sitting.view.step === 'bet' && this.sitting.view.bet === 0;
  }

  /** Between two hands the money is written down, and new help is counted from here. */
  #handOver(): void {
    const { step } = this.sitting.view;
    if (this.referee.isPlaying) return;
    this.#isOwed = false;
    // A bet that isn't dealt yet is still theirs.
    const won = this.referee.cash + (this.referee.hands[0]?.bet ?? 0) - this.referee.brought;
    for (const numbers of [this.numbers.visit, this.numbers.altogether]) {
      numbers.won += won - this.#written;
    }
    this.#written = won;
    if (this.#isInHand && (step === 'bet' || step === 'broke')) this.#newHand();
  }

  /** The table is open for bets again, so help is counted from here. */
  #newHand(): void {
    this.#isInHand = false;
    this.#seen = new Set(this.#asked);
    this.#lookAtAids();
  }

  /** While the count is checked there's nothing to see. */
  #lookAtAids(): void {
    if (this.sitting.view.step === 'check') return;
    for (const aid of AIDS) if (this.#choice.aids[aid] === 'always') this.#seen.add(aid);
  }

  #changeSomething(): void {
    const what = this.#random();
    const pick = <T>(from: readonly T[]) => from[Math.floor(this.#random() * from.length)]!;
    if (what < 0.6) {
      const [aid, setting] = [pick(AIDS), pick(AID_SETTINGS)];
      const aids = { ...this.#choice.aids, [aid]: setting };
      if (setting === 'gone') this.#asked.delete(aid);
      this.#choice = { ...this.#choice, aids };
      this.visit.setAids(aids);
      this.#lookAtAids();
    } else if (what < 0.8) {
      const asks = pick(ASKS);
      this.#choice = { ...this.#choice, asks };
      this.visit.setAsks(asks);
    } else if (what < 0.98) {
      Object.assign(this.settings, { heat: this.#random() < 0.5, talk: this.#random() < 0.5 });
      this.visit.follow(this.settings);
    } else {
      this.visit.clearNumbers();
      const hands = this.#isOwed ? 1 : 0;
      for (const which of ['visit', 'altogether'] as const) {
        this.numbers[which] = { ...noNumbers(), hands };
      }
    }
  }

  /** Makes one move, and writes down what the referee makes of it. */
  #play(): void {
    const { sitting, referee } = this;
    const { view } = sitting;
    const { walks = 0, knows = 0.7, peeks = 0 } = this.#how;
    const random = this.#random;
    const pick = <T>(from: readonly T[]) => from[Math.floor(random() * from.length)]!;
    const asks = view.step === 'watch' ? peeks : 0.25;
    if (view.canAskFor.length > 0 && asks > 0 && random() < asks) {
      const aid = pick(view.canAskFor);
      this.#seen.add(aid);
      this.#asked.add(aid);
      sitting.askFor(aid);
      return;
    }
    // Whoever comes back while the cards are still coming has had their turn already.
    if (view.step === 'watch') return;
    switch (view.step) {
      case 'broke':
        sitting.buyIn();
        return;
      case 'over':
        this.#nextTable(view.over!.cash);
        return;
      case 'bet': {
        const levers = LEVERS.filter((lever) => view.heat?.levers[lever] === null);
        if (levers.includes('walk away') && random() < walks) {
          sitting.pull('walk away');
          return;
        }
        const others = levers.filter((lever) => lever !== 'walk away');
        if (others.length > 0 && random() < 0.12) {
          const lever = pick(others);
          if (lever === 'sit out') {
            this.#isInHand = true;
            this.#asked.clear();
          }
          sitting.pull(lever);
          return;
        }
        const { smallestBet } = referee;
        const wanted = [1, 2, 3, 4, 8, 20].map((bets) => bets * smallestBet);
        const right = wanted.filter((bet) =>
          referee.isRightBet(Math.min(bet, view.most), view.most),
        );
        const bet = pick(right.length > 0 && random() < knows ? right : wanted);
        sitting.clearBet();
        sitting.addChip(Math.min(bet, view.most));
        this.#deal();
        return;
      }
      case 'insurance': {
        const may = view.insurance!.whyNot === null ? [true, false] : [false];
        const right = may.filter((take) => referee.isRightInsurance(take));
        const take = pick(random() < knows ? right : may);
        this.#judged('plays', right.includes(take), Referee.helps('insurance', false));
        this.#asked.clear();
        sitting.insure(take);
        return;
      }
      case 'play': {
        const may = PLAYS.filter((play) => view.plays![play] === null);
        const right = referee.rightPlays;
        const illegal = [...right].filter((play) => !may.includes(play));
        if (illegal.length > 0) this.#say(`can’t ${illegal.join(' or ')}, with ${referee.scene}`);
        const play = pick(random() < knows ? may.filter((one) => right.has(one)) : may);
        this.#last = `${play} with ${referee.scene}, where it’s ${[...right].join(' or ')}`;
        this.#judged('plays', right.has(play), Referee.helps('play', referee.goesByCount));
        this.#asked.clear();
        sitting.play(play);
        return;
      }
      case 'check': {
        const { question, strip, verdict } = view.check!;
        if (verdict) {
          sitting.carryOn();
          return;
        }
        this.#asked.clear();
        const right = referee.rightAnswers(question);
        const guess = Math.round(random() * 6 - 3) * strip.step;
        const answer = random() < knows ? pick(right) : guess;
        this.#judged('counts', right.includes(answer), Referee.helps(question, false));
        this.asked[question] += 1;
        sitting.answer(answer);
      }
    }
  }

  #deal(): void {
    const { sitting, referee } = this;
    const { bet, most } = sitting.view;
    this.hands += 1;
    for (const numbers of [this.numbers.visit, this.numbers.altogether]) numbers.hands += 1;
    if (most >= 2 * referee.smallestBet) {
      this.#judged('bets', referee.isRightBet(bet, most), Referee.helps('bet', false));
    }
    this.#isInHand = true;
    this.#isOwed = true;
    this.#asked.clear();
    sitting.deal();
  }

  #judged(kind: (typeof ANSWERS)[number], right: boolean, helps: readonly Aid[]): void {
    const how = helps.some((aid) => this.#seen.has(aid)) ? 'helped' : 'alone';
    this.judged[right ? 'right' : 'wrong'] += 1;
    for (const numbers of [this.numbers.visit, this.numbers.altogether]) {
      const share = numbers[kind][how];
      share.asked += 1;
      if (right) share.right += 1;
    }
  }

  #nextTable(cash: number): void {
    const { rules, smallestBet } = this.referee;
    if (cash !== this.referee.cash) this.#say(`got up with ${cash}, not ${this.referee.cash}`);
    this.visit.getUp();
    this.tables += 1;
    this.referee = new Referee(rules, smallestBet, cash);
    this.#written = 0;
    this.#asked.clear();
    this.#newHand();
    this.sitting = this.#sit();
  }
}
