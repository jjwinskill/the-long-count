import { bestBet, mostToBet, type BetTable } from '../../counting/bets.ts';
import { follow, newCount, type Count } from '../../counting/count.ts';
import { gradeBet, gradeInsurance, gradePlay } from '../../counting/grade.ts';
import { bestPlay } from '../../counting/strategy.ts';
import { cardsLeft, decksLeft, trueCount } from '../../counting/true-count.ts';
import { act } from '../../engine/act.ts';
import type { Card } from '../../engine/card.ts';
import type { Play, TableEvent } from '../../engine/events.ts';
import { look, type TableView } from '../../engine/look.ts';
import { insuranceCost, type Cents } from '../../engine/money.ts';
import type { Rules } from '../../engine/rules.ts';
import type { RandomSource } from '../../engine/shuffle.ts';
import { cardsToShuffle, openTable, type Table } from '../../engine/table.ts';
import { whyNot, type Action, type Refusal } from '../../engine/why-not.ts';
import {
  drink,
  hurry,
  isLastHand,
  isNearlyOut,
  leaveTable,
  LEVERS,
  mayRest,
  missHand,
  newHeat,
  noticeBet,
  noticeHand,
  noticeShuffle,
  shufflesEarly,
  STAGES,
  stageOf,
  tip,
  tipCosts,
  wouldHelp,
  type Heat,
  type Lever,
  type Stage as PitStage,
} from '../../heat/heat.ts';
import {
  adviseOnInsurance,
  adviseOnPlay,
  countForPlays,
  type InsuranceAdvice,
  type PlayAdvice,
  type PlaysBy,
} from '../../progress/advice.ts';
import {
  AIDS,
  askFor,
  canAskFor,
  changeAids,
  isShown,
  newHelp,
  putAway,
  type Aid,
  type Aids,
  type Help,
} from '../../progress/aids.ts';
import {
  answerCheck,
  followChecks,
  newChecks,
  questionAfterHand,
  questionBeforeLeaving,
  stripFor,
  type BetweenHands,
  type CheckRules,
  type Checks,
  type Judging,
  type Question,
  type Strip,
  type Verdict,
} from '../../progress/count-check.ts';
import type { Money, SkillLine } from '../../progress/levels.ts';
import type { Talk } from './dealer-words.ts';
import { countForBets, type Aided, type Note } from '../../progress/note.ts';
import type { Listener } from '../../table/playback.ts';
import { describe } from '../../table/describe.ts';
import { show, shownFrom, type Shown } from '../../table/shown.ts';
import { amountText, signed } from '../../table/words.ts';
import {
  CHATTER,
  endingText,
  pitText,
  shuffleText,
  type Boss,
  type Ending,
  type Happened,
  type NotNow,
} from './pit-words.ts';
import { Announcer, yourHand } from './spoken.ts';
import { decksText, newsText } from './wording.ts';

/** The player sits in the middle, and the seats beside it fill first. */
export const PLAYER = 2;
const OTHER_SEATS = [1, 3, 0, 4];
/** What each seat bets, in smallest bets. The others don't count cards, so it's always the same. */
const OTHERS_BET = [1, 1, 0, 2, 4];
/** What the others sit down with, and get again when it runs low, in smallest bets. */
const OTHERS_CASH = 200;

export const PLAYS = ['hit', 'stand', 'double', 'split'] as const satisfies readonly Play[];

/** Whatever shows the events: the table on the page, or a stand-in for it in a test. */
export interface Stage {
  /** A table that's already in progress, with nothing moving. */
  showNow(view: TableView): void;
  play(events: readonly TableEvent[]): void;
  skip(): void;
  listen(listener: Listener): () => void;
}

/** In how many hands the dealer has something to say. */
const DEALER_TALKS = 0.6;

/** What a table has to know about the level that's played at it. */
export interface InLevel {
  /** The aids there are for the next hand. Asked before every one, because some go away halfway. */
  aids: () => Aids;
  /** Whether enough has been graded. Asked before every shuffle, once the count has been given. */
  isOver: () => boolean;
  /** What the level can't end without, near its end. It's asked as soon as there's a chance. */
  missing?: () => readonly SkillLine[];
  /** What there is to say right after something was graded, for somebody who can't see it. */
  answer?: (note: Note) => string | null;
  /** The same for somebody who comes back in the middle of that hand. */
  lastAnswer?: () => string | null;
}

export interface SittingOptions {
  rules: Rules;
  smallestBet: Cents;
  /** What's played for. Dollars if left out. */
  money?: Money;
  /** Without one, the player stays for as long as they like, and leaves without a last question. */
  level?: InLevel;
  /** What the player sits down with, and gets again after losing it all. */
  cash: Cents;
  /** What they bring from the table before this one, instead of that. */
  brings?: Cents;
  /** Other players, from 0 to 4. */
  others: number;
  /** How strictly answers are judged, and what bets and plays go by. */
  judging: Judging;
  betTable: BetTable;
  playsBy: PlaysBy;
  aids: Aids;
  /** Null never asks for the count. */
  checks: CheckRules | null;
  /** Says how many decks are left wherever the true count is. No, if left out. */
  showsDecksLeft?: boolean;
  /** The two ways in for chance: the order of the cards, and the moments of the count checks. */
  shuffle: (cards: readonly Card[]) => readonly Card[];
  random: RandomSource;
  /** Whether anybody in the pit is watching. Without it, a table is a table and nothing more. */
  heat: boolean;
  boss: Boss;
  /** What the casino thinks of the player already, from the table before this one. */
  remembered?: Heat;
  /** Picks what's said by a stranger who comes with a drink, or by the dealer, and nothing else. */
  chatter: RandomSource;
  /** What the dealer has to say. One who's left out deals and says nothing. */
  dealer?: Talk;
  /** Whether the player wants to hear it. Yes, if left out. */
  talks?: boolean;
  /** Hands until the next count check, from the table before this one. */
  handsToGo?: number | null;
  /** Carries on with this table, exactly where it was. */
  saved?: SavedSitting;
  /**
   * Hears everything a report card needs, in order. `seen` is every aid that has been on the table
   * since the last hand was over, whether or not it's still there.
   */
  onNote?: (note: Note, seen: readonly Aid[]) => void;
  /** The player has seen the dealer shuffle, so the last shoe is over. */
  onShuffled?: () => void;
  /** Now is a moment to save: whatever just happened has happened altogether. */
  onKeep?: (saved: SavedSitting) => void;
}

/**
 * Everything about a sitting that can't be worked out again. It's plain data. The table is ahead of
 * the screen, so what the player has seen is kept as the table was when everything had last been
 * shown, with all that has happened since and how much of that they've seen.
 */
export interface SavedSitting {
  table: Table;
  before: TableView;
  since: TableEvent[];
  seen: number;
  count: Count;
  checks: Checks;
  help: Help;
  asked: Aid[];
  nowOnRequest: readonly Aid[];
  step: Step;
  lastBet: Cents;
  roundFrom: number;
  handOver: boolean;
  toldToShuffle: boolean;
  shufflesEarly: boolean;
  inHand: boolean;
  leaving: Ending['how'] | null;
  check: {
    question: Question;
    aided: Aided;
    extra: boolean;
    verdict: Verdict | null;
  } | null;
  heat: Heat;
  pit: Pit;
  chatter: string | null;
  unsaid: string[];
  won: Cents;
  broughtIn: Cents;
  over: Ending | null;
}

/**
 * What the player would have if they got up from here. A bet on a hand that's being played stays on
 * the table, and one that hasn't been dealt yet comes back.
 */
export function cashAt({ over, table }: Pick<SavedSitting, 'over' | 'table'>): Cents {
  if (over) return over.cash;
  const { cash, hands } = table.seats[PLAYER]!;
  return cash + (table.step === 'bets' ? (hands[0]?.bet ?? 0) : 0);
}

/** What to say about the pit: what just happened, and whether the pit boss moved. */
interface Pit {
  happened: Happened | null;
  moved: 'closer' | 'back' | null;
}

/** What the player can do right now. With `'watch'`, that's nothing until the cards have landed. */
export type Step = 'watch' | 'bet' | 'insurance' | 'play' | 'check' | 'broke' | 'over';

/**
 * Everything the screen shows around the table. It's only ever made from what has landed there, so
 * nothing in it can give away a card that hasn't.
 */
export interface View {
  step: Step;
  /** From when a hand is dealt until its cards are gone. */
  inHand: boolean;
  cash: Cents;
  /** The player's bet on the next hand, and the one on the last hand. 0 for none. */
  bet: Cents;
  lastBet: Cents;
  /** The most the player can bet. */
  most: Cents;
  /** What the rules allow, or why not. Null when it isn't the player's turn. */
  plays: Readonly<Record<(typeof PLAYS)[number], Refusal | null>> | null;
  insurance: { cost: Cents; whyNot: Refusal | null } | null;
  aids: {
    cardValues: boolean;
    running: number | null;
    trueCount: number | null;
    /** What that was divided by, where nobody has to judge it themselves yet. */
    decksLeft: number | null;
    bet: Cents | null;
    /** `'by the chart'` for a hand that the advice isn't for. */
    play: PlayAdvice | 'by the chart' | null;
    insurance: InsuranceAdvice | null;
  };
  /** Which aids there are, whether or not they're showing. */
  settings: Aids;
  canAskFor: readonly Aid[];
  /** Aids that were always there until the last hand, and have to be asked for from this one on. */
  nowOnRequest: readonly Aid[];
  check: { question: Question; strip: Strip; verdict: Verdict | null } | null;
  /** The pit boss, and what the player can do about them. Null when nobody's watching. */
  heat: {
    stage: PitStage;
    /** Whether one more hand is the last, or the one that's being played. */
    nearlyOut: 'one more hand' | 'this hand' | null;
    /** What there is to see and hear from the pit. */
    words: string;
    /** Something the stranger who came with a drink just said. */
    chatter: string | null;
    /** Why each can't be used now, or null when it can. One that this table doesn't have is left out. */
    levers: Readonly<Partial<Record<Lever, NotNow | null>>>;
    /** Whether any of them has been used at this table. */
    tried: boolean;
    tip: Cents;
  } | null;
  /** A dealer who talks, and what was said last. Null for one who doesn't, and in front of a boss. */
  dealer: { name: string; says: string | null } | null;
  /** How it ended, once the player has left this table. */
  over: Ending | null;
  /** For a screen reader. The number goes up, so that the same words can be said twice. */
  says: { number: number; words: string };
}

/**
 * One player at one table, for as long as they like. It moves the table on, waits for the screen to
 * catch up, and then says what the player can do. It has no page of its own, so tests can play
 * whole shoes with it.
 */
export class Sitting {
  readonly #options: SittingOptions;
  readonly #stage: Stage;
  readonly #table: Table;
  readonly #announcer: Announcer;
  readonly #listeners = new Set<() => void>();
  /** These three follow what's shown, and so they're behind the table while cards are moving. */
  readonly #count: Count;
  readonly #shown: Shown;
  readonly #checks: Checks;
  #checkRules: CheckRules | null;
  readonly #help: Help;
  /** What was asked for since the last hand was over, whether or not it's still there. */
  #asked: Aid[] = [];
  #nowOnRequest: readonly Aid[] = [];
  #step: Step = 'watch';
  #lastBet: Cents = 0;
  /** How many cards had been counted when this round started. */
  #roundFrom = 0;
  /** A hand has just been cleared away, and nothing has been done about that yet. */
  #handOver = false;
  /** The pit boss has told the dealer to shuffle before the next hand, and that's being said. */
  #toldToShuffle = false;
  /** The next shuffle is that one. */
  #shufflesEarly = false;
  /** A hand has been bet on, or sat out, and isn't over yet. */
  #inHand = false;
  /** The player is leaving, as soon as they've given the count. */
  #leaving: Ending['how'] | null = null;
  #check: SavedSitting['check'] = null;
  #says = { number: 0, words: '' };
  /** Kept while nobody's watching, so that switching it off and on again is no way to cool down. */
  readonly #heat: Heat;
  #watched: boolean;
  /** Whether a dealer who has something to say may say it. */
  #talks: boolean;
  #pit: Pit;
  #chatter: string | null = null;
  /** What a screen reader hears from the pit, as long as it may not have been said yet. */
  #fromThePit: string[] = [];
  /** What the stranger hasn't said yet. */
  #unsaid: string[] = [];
  /** What the cards have won or lost at this table so far, as far as it has landed. */
  #won: Cents = 0;
  /** What they sat down with, and anything they took after losing it. */
  #broughtIn: Cents;
  #over: Ending | null = null;
  /** The table when everything had last been shown, what has happened since, and how much of it is seen. */
  #before: TableView;
  #since: TableEvent[] = [];
  #seen = 0;
  /** How many changes are being made at the moment, one inside the other. */
  #changing = 0;
  #view: View;

  constructor(options: SittingOptions, stage: Stage) {
    const { rules, smallestBet, brings, cash, aids, checks, random, saved, handsToGo } = options;
    this.#options = options;
    this.#stage = stage;
    this.#announcer = new Announcer(PLAYER, options.money);
    this.#watched = options.heat;
    this.#talks = options.talks ?? true;
    this.#checkRules = checks;
    if (saved) {
      // A copy, because everything in it is going to change.
      const kept = structuredClone(saved);
      this.#table = kept.table;
      this.#before = kept.before;
      this.#since = kept.since;
      this.#seen = kept.seen;
      this.#shown = shownFrom(kept.before);
      for (const event of kept.since.slice(0, kept.seen)) show(this.#shown, event);
      this.#count = kept.count;
      this.#checks = kept.checks;
      this.#help = kept.help;
      this.#asked = kept.asked;
      this.#nowOnRequest = kept.nowOnRequest;
      this.#step = kept.step;
      this.#lastBet = kept.lastBet;
      this.#roundFrom = kept.roundFrom;
      this.#handOver = kept.handOver;
      this.#toldToShuffle = kept.toldToShuffle;
      this.#shufflesEarly = kept.shufflesEarly;
      this.#inHand = kept.inHand;
      this.#leaving = kept.leaving;
      this.#check = kept.check;
      this.#heat = kept.heat;
      // It may have been switched off somewhere else since. Then what the pit boss saw last is over.
      this.#pit = options.heat ? kept.pit : { happened: null, moved: null };
      this.#chatter = kept.chatter;
      this.#unsaid = kept.unsaid;
      this.#won = kept.won;
      this.#broughtIn = kept.broughtIn;
      this.#over = kept.over;
      this.#view = this.#look();
      this.#comeBack();
      return;
    }
    this.#table = openTable(rules, smallestBet);
    this.#before = look(this.#table);
    this.#shown = shownFrom(this.#before);
    this.#count = newCount();
    this.#help = newHelp(aids);
    this.#checks = checks ? newChecks(checks, random) : { handsToGo: 1, settled: 0, askedAt: 0 };
    if (handsToGo) this.#checks.handsToGo = handsToGo;
    this.#broughtIn = brings ?? cash;
    // A copy, because the last table still has the other one.
    this.#heat = { ...(options.remembered ?? newHeat()) };
    this.#pit = { happened: this.#heat.reason, moved: this.#heat.reason && 'closer' };
    this.#view = this.#look();
    this.#listen();
    this.#atOnce(() => this.#sitDown());
  }

  #listen(): void {
    this.#stage.listen({
      shown: (event) => this.#atOnce(() => this.#landed(event)),
      caughtUp: () => this.#atOnce(() => this.#caughtUp()),
      // How the hand came out is said before the cards are gone, and before the count is asked for.
      started: ({ type }) => {
        if (type !== 'round-over') return;
        this.#say();
        this.#publish();
      },
      // Nothing else comes until the next tap, so what has landed so far can be said.
      waiting: () => {
        this.#say();
        this.#publish();
      },
    });
  }

  #sitDown(): void {
    const { smallestBet, others } = this.#options;
    if (this.#dealer) this.#dealerSays(this.#dealer.hello);
    if (this.#watched && stageOf(this.#heat) !== 'elsewhere') this.#hearFromThePit(this.#pitText());
    const events: TableEvent[] = [];
    this.#act({ type: 'sit', seat: PLAYER, cash: this.#broughtIn }, events);
    for (const seat of OTHER_SEATS.slice(0, others)) {
      this.#act({ type: 'sit', seat, cash: smallestBet * OTHERS_CASH }, events);
    }
    this.#shuffle(events);
    this.#show(events);
    // The player walks up to a table that's ready.
    this.#stage.skip();
  }

  /** Shows the table as the player left it, and carries on with whatever they haven't seen. */
  #comeBack(): void {
    this.#stage.showNow(this.#before);
    this.#stage.play(this.#since.slice(0, this.#seen));
    this.#stage.skip();
    // Only now, because all of that has been counted already.
    this.#listen();
    this.#stage.play(this.#since.slice(this.#seen));
    this.#say(...this.#whereThingsStand());
    if (this.#seen === this.#since.length && this.#step === 'watch') {
      this.#atOnce(() => this.#caughtUp());
    } else this.#publish();
  }

  /** For somebody who comes back and can't see it. */
  #whereThingsStand(): string[] {
    const aids = AIDS.map((aid) => this.#aidInWords(aid));
    // Whatever landed since they were last told is on the table, or it's been cleared away.
    const cards = this.#shown.dealer.length > 0;
    const answer = this.#inHand ? (this.#options.level?.lastAnswer?.() ?? null) : null;
    const onTheTable = [
      ...(answer ? [answer] : []),
      ...(cards ? describe(this.#shown).map((line) => `${line}.`) : []),
    ];
    switch (this.#step) {
      case 'bet':
        return ['Place your bet.', ...aids];
      case 'broke':
        return ['You are out of chips.', ...aids];
      case 'insurance':
        return [...onTheTable, yourHand(this.#shown), 'Insurance?', ...aids];
      case 'play':
        return [...onTheTable, yourHand(this.#shown), 'Your turn.', ...aids];
      case 'over':
        return endingText(this.#options.boss, this.#over!, this.#options.money);
      case 'watch':
        return onTheTable;
      case 'check':
        return [];
    }
  }

  /** Everything that's needed to carry on later from exactly here. */
  get saved(): SavedSitting {
    return {
      table: this.#table,
      before: this.#before,
      since: this.#since,
      seen: this.#seen,
      count: this.#count,
      checks: this.#checks,
      help: this.#help,
      asked: this.#asked,
      nowOnRequest: this.#nowOnRequest,
      step: this.#step,
      lastBet: this.#lastBet,
      roundFrom: this.#roundFrom,
      handOver: this.#handOver,
      toldToShuffle: this.#toldToShuffle,
      shufflesEarly: this.#shufflesEarly,
      inHand: this.#inHand,
      leaving: this.#leaving,
      check: this.#check,
      heat: this.#heat,
      pit: this.#pit,
      chatter: this.#chatter,
      unsaid: this.#unsaid,
      won: this.#won,
      broughtIn: this.#broughtIn,
      over: this.#over,
    };
  }

  /** What the player would have if they got up right now. */
  get cashInHand(): Cents {
    return cashAt(this.saved);
  }

  /** Whether the player left before the shoe was over. */
  get midShoe(): boolean {
    return this.#over !== null && this.#over.how !== 'done' && !this.#table.shuffleDue;
  }

  /** How many more hands until the count is asked for, for the next table. */
  get handsToGo(): number {
    return this.#checks.handsToGo;
  }

  /**
   * One change after another that belong together. Halfway through them the table, the count and
   * the report card don't fit each other, so nothing is saved until they do.
   */
  #atOnce(change: () => void): void {
    this.#changing += 1;
    try {
      change();
    } finally {
      this.#changing -= 1;
    }
    if (this.#changing === 0) this.#options.onKeep?.(this.saved);
  }

  /** Has the screen show what just happened, and remembers it until it has. */
  #show(events: readonly TableEvent[]): void {
    this.#since.push(...events);
    this.#stage.play(events);
  }

  get view(): View {
    return this.#view;
  }

  get smallestBet(): Cents {
    return this.#table.smallestBet;
  }

  /** Returns a function that stops listening. */
  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  /**
   * Puts a chip on the bet. The first one makes at least the smallest bet, and one that's more than
   * what's left puts in everything.
   */
  addChip(chip: Cents): void {
    if (this.#step !== 'bet') return;
    const wish = Math.max(this.#table.smallestBet, this.#bet + chip);
    this.#atOnce(() => this.#placeBet(Math.min(wish, this.#most)));
  }

  betTheSame(): void {
    if (this.#lastBet === 0) return;
    this.#atOnce(() => this.#placeBet(Math.min(this.#lastBet, this.#most)));
  }

  clearBet(): void {
    this.#atOnce(() => this.#placeBet(0));
  }

  deal(): void {
    if (this.#step !== 'bet' || this.#bet === 0) return;
    this.#atOnce(() => this.#deal());
  }

  #deal(): void {
    const bet = this.#bet;
    const { judging, betTable } = this.#options;
    const now = { running: this.#count.running, marks: judging.marks };
    const grade = gradeBet(this.#table, PLAYER, bet, now, betTable);
    const count = countForBets(this.#table, now.running, betTable);
    const canRaise = this.#most >= 2 * this.smallestBet;
    this.#note({ type: 'bet', grade, count, canRaise, aided: this.#aided('bet advice') });
    this.#noticeBet(bet);
    this.#lastBet = bet;
    // Only chips can still be on their way here.
    this.#stage.skip();
    this.#move({ type: 'deal' });
  }

  insure(take: boolean): void {
    const action: Action = { type: 'insure', seat: PLAYER, take };
    if (this.#step !== 'insurance' || whyNot(this.#table, action)) return;
    const grade = gradeInsurance(this.#table, take, this.#countForPlays());
    this.#atOnce(() => {
      this.#note({ type: 'insurance', grade, aided: this.#aided('play advice') });
      this.#move(action);
    });
  }

  play(play: Play): void {
    const action: Action = { type: play, seat: PLAYER };
    if (this.#step !== 'play' || whyNot(this.#table, action)) return;
    const grade = gradePlay(this.#table, play, this.#countForPlays());
    this.#atOnce(() => {
      this.#note({ type: 'play', grade, aided: this.#aided('play advice') });
      this.#move(action);
    });
  }

  /** Shows an aid until the player's next move. */
  askFor(aid: Aid): void {
    if (!this.#view.canAskFor.includes(aid) || !askFor(this.#help, aid, this.#checking)) return;
    this.#atOnce(() => {
      this.#asked.push(aid);
      this.#note({ type: 'aid-asked-for', aid });
      this.#view = this.#look();
      this.#say(this.#aidInWords(aid));
      this.#publish();
    });
  }

  /** The player's answer to a count check. */
  answer(answer: number): void {
    const check = this.#check;
    if (!check || check.verdict) return;
    this.#atOnce(() => {
      check.verdict = answerCheck(this.#checks, check.question, answer, this.#betweenHands);
      const { question, grade, rightAnswers } = check.verdict;
      const { aided, extra } = check;
      const note: Note = { type: 'count-check', question, grade, rightAnswers, extra, aided };
      this.#options.onNote?.(note, this.#asked);
      this.#publish();
    });
  }

  /** The player has seen how a count check came out. */
  carryOn(): void {
    if (!this.#check?.verdict) return;
    const leaving = this.#leaving;
    this.#atOnce(() => {
      this.#check = null;
      this.#leaving = null;
      if (leaving) this.#leave(leaving);
      else this.#nextHand();
    });
  }

  /** The dealer has just shuffled, and not one card has come since. */
  get isFreshDeck(): boolean {
    return this.#count.seen.length === 0;
  }

  /** More chips, for a player who has none left. */
  buyIn(): void {
    if (this.#step !== 'broke') return;
    const { cash } = this.#options;
    this.#atOnce(() => {
      this.#note({ type: 'bought-in', cash });
      this.#pay(cash);
      this.#broughtIn += cash;
      this.#step = 'bet';
      // Until now a screen reader has only heard that there are no chips left.
      this.#view = this.#look();
      this.#say(...this.#whereThingsStand());
      this.#publish();
    });
  }

  /** Does something about the pit boss. */
  pull(lever: Lever): void {
    if (this.#view.heat?.levers[lever] !== null) return;
    this.#atOnce(() => this.#pull(lever));
  }

  #pull(lever: Lever): void {
    const heat = this.#heat;
    switch (lever) {
      case 'walk away':
        this.#getUp('walked');
        return;
      case 'sit out':
        this.#placeBet(0);
        this.#noticeBet(0);
        this.#stage.skip();
        this.#move({ type: 'deal' });
        return;
      case 'tip':
        this.#pay(-tipCosts(this.smallestBet));
        this.#react(heat.tips > 0 ? 'tip again' : 'tip', () => tip(heat));
        break;
      case 'drink':
        this.#react(heat.drinks > 0 ? 'drink again' : 'drink', () => drink(heat));
        break;
    }
    this.#view = this.#look();
    this.#say();
    this.#publish();
  }

  /** What the next table should know about the player. */
  get remembered(): Heat {
    return leaveTable(this.#heat);
  }

  /** Takes effect at once. */
  setHeat(watched: boolean): void {
    if (watched === this.#watched) return;
    this.#atOnce(() => {
      this.#watched = watched;
      // How suspicious they are stays, but what they saw last is over.
      this.#pit = { happened: null, moved: null };
      this.#chatter = null;
      if (!watched) this.#announcer.forget(this.#fromThePit);
      this.#fromThePit = [];
      this.#publish();
    });
  }

  /** A dealer who talks can be told not to. Takes effect at once, and changes nothing else. */
  setTalk(talks: boolean): void {
    if (talks === this.#talks) return;
    this.#atOnce(() => {
      this.#talks = talks;
      // While somebody watches, what's being said is the stranger's.
      if (!this.#watched) this.#chatter = null;
      this.#publish();
    });
  }

  setAids(aids: Aids): void {
    this.#atOnce(() => {
      // What's been on the table until now has helped with this hand, even if it's gone from here on.
      // While the count is checked no aid is there, so nothing new can help with that.
      if (!this.#checking) this.#asked = this.#aidsSeen;
      changeAids(this.#help, aids);
      this.#publish();
    });
  }

  setChecks(rules: CheckRules | null): void {
    this.#checkRules = rules;
    // What the player is known to have counted right stays known.
    if (rules) this.#checks.handsToGo = newChecks(rules, this.#options.random).handsToGo;
  }

  get #checking(): boolean {
    return this.#check !== null;
  }

  get #bet(): Cents {
    return this.#table.seats[PLAYER]?.hands[0]?.bet ?? 0;
  }

  get #most(): Cents {
    return mostToBet(this.#table.seats[PLAYER]!);
  }

  /** Money that isn't a bet, to the player or from them. It's there at once. */
  #pay(change: Cents): void {
    const events: TableEvent[] = [];
    this.#act({ type: 'change-cash', seat: PLAYER, change }, events);
    this.#show(events);
    this.#stage.skip();
  }

  /** The bet's about to be dealt, or there isn't one because the player sits this hand out. */
  #noticeBet(bet: Cents): void {
    this.#inHand = true;
    if (!this.#watched) {
      this.#heat.resting = false;
      return;
    }
    const jumpedBefore = this.#heat.jumps > 0;
    this.#react(bet === 0 ? 'sit out' : null, () => {
      const noticed = noticeBet(this.#heat, { bet, last: this.#lastBet });
      return noticed === 'jump' && jumpedBefore ? 'jump again' : noticed;
    });
  }

  /**
   * Lets something change what the pit boss thinks, and says so. What they noticed about it goes
   * before what it was.
   */
  #react(happened: Happened | null, change: () => Happened | null | void): void {
    const place = () => STAGES.indexOf(stageOf(this.#heat));
    const before = { place: place(), nearlyOut: this.#nearlyOut };
    const noticed = change();
    const by = place() - before.place;
    // Still on the phone, but with some way to go again.
    const relief = before.nearlyOut !== null && by === 0 && this.#nearlyOut === null;
    this.#pit = {
      // Winning goes on for hands and hands, so it's only worth a word when it brings somebody closer.
      happened:
        (noticed === 'winning' && by <= 0 ? null : noticed) ??
        happened ??
        (relief ? 'one more hand' : null),
      moved: by === 0 ? null : by > 0 ? 'closer' : 'back',
    };
    const words = this.#pitText();
    // A warning is said again whenever it's news to somebody who can't see that it's still there.
    const warning = this.#nearlyOut !== null && words !== this.#view.heat?.words;
    const news = this.#pit.happened !== null || by !== 0 || warning;
    if (news && !this.#heat.out) this.#hearFromThePit(words);
  }

  /** For a screen reader. It's kept as well, so that switching heat off can take it back. */
  #hearFromThePit(words: string): void {
    this.#announcer.add(words);
    this.#fromThePit.push(words);
  }

  get #nearlyOut(): 'one more hand' | 'this hand' | null {
    if (this.#inHand) return isLastHand(this.#heat) ? 'this hand' : null;
    return isNearlyOut(this.#heat) ? 'one more hand' : null;
  }

  #pitText(): string {
    const { boss } = this.#options;
    const [stage, nearlyOut] = [stageOf(this.#heat), this.#nearlyOut];
    const levers = this.#levers.filter(
      (lever) => !this.#whyNot(lever) && wouldHelp(this.#heat, lever),
    );
    return pitText({ boss, stage, nearlyOut, levers, ...this.#pit });
  }

  /** With the pit boss at the table, a dealer has nothing to say. */
  get #dealer(): Talk | null {
    return this.#watched || !this.#talks ? null : (this.#options.dealer ?? null);
  }

  #dealerSays(line: string): void {
    this.#chatter = line;
    this.#announcer.aside(`${this.#dealer!.name} says: “${line}”`);
  }

  /**
   * The dealer talks now and then, as a hand begins, and while shuffling. It goes by the dealing and
   * by chance alone, so it can't say anything about the cards, whatever they are.
   */
  #dealerTalks({ type }: TableEvent, { lines, shuffling }: Talk): void {
    const { chatter: random } = this.#options;
    const oneOf = (from: readonly string[]) => Math.floor(random() * from.length);
    if (type === 'shuffled') {
      // Before the first hand there's only a hello.
      if (this.#lastBet > 0) this.#dealerSays(shuffling[oneOf(shuffling)]!);
    } else if (type === 'round-started') {
      this.#chatter = null;
      if (random() >= DEALER_TALKS) return;
      if (this.#unsaid.length === 0) this.#unsaid = [...lines];
      const [line] = this.#unsaid.splice(oneOf(this.#unsaid), 1);
      this.#dealerSays(line!);
    }
  }

  /** The stranger talks as long as the drink lasts, right when there are cards to count. */
  #talk(event: TableEvent): void {
    if (this.#dealer) {
      this.#dealerTalks(event, this.#dealer);
      return;
    }
    const { heat, chatter: random } = { heat: this.#heat, chatter: this.#options.chatter };
    if (!this.#watched || heat.drinkLasts === 0) return;
    const first = event.type === 'dealer-dealt' && this.#shown.dealer.length === 1;
    if (!first && event.type !== 'dealer-turned-over') return;
    if (this.#unsaid.length === 0) this.#unsaid = [...CHATTER];
    const [line] = this.#unsaid.splice(Math.floor(random() * this.#unsaid.length), 1);
    this.#chatter = line!;
    this.#hearFromThePit(`A stranger says: “${line}”`);
  }

  #leave(how: Ending['how']): void {
    const { reason } = this.#heat;
    const events: TableEvent[] = [];
    this.#act({ type: 'leave', seat: PLAYER }, events);
    const [left] = events;
    const cash = left?.type === 'seat-emptied' ? left.cash : 0;
    const won = cash - this.#broughtIn;
    this.#over = { how, cash, won, reason, hurry: hurry(this.#heat) };
    this.#step = 'over';
    this.#say(...endingText(this.#options.boss, this.#over, this.#options.money));
    this.#publish();
  }

  #placeBet(bet: Cents): void {
    if (this.#step !== 'bet' || bet === this.#bet) return;
    // A quick player doesn't wait for one chip to land before throwing the next.
    this.#stage.skip();
    const events: TableEvent[] = [];
    this.#act({ type: 'bet', seat: PLAYER, bet }, events);
    this.#show(events);
    this.#publish();
  }

  /** The player's move, and everything after it until they have to decide something again. */
  #move(action: Action): void {
    const events: TableEvent[] = [];
    const table = this.#table;
    putAway(this.#help);
    this.#step = 'watch';
    this.#act(action, events);
    while (table.step !== 'bets' && (table.waitingFor === 'shuffle' || !this.#isPlayersTurn)) {
      if (table.waitingFor === 'shuffle') this.#shuffle(events);
      else if (table.waitingFor === 'insurance') {
        this.#act({ type: 'insure', seat: table.turn!.seat, take: false }, events);
      } else this.#act({ type: bestPlay(table, null), seat: table.turn!.seat }, events);
    }
    this.#show(events);
    this.#publish();
  }

  get #isPlayersTurn(): boolean {
    return this.#table.turn?.seat === PLAYER;
  }

  /** One more thing is on the screen now. Everything that's counted, shown or said starts here. */
  #landed(event: TableEvent): void {
    this.#seen += 1;
    if (this.#seen === this.#since.length) {
      this.#before = look(this.#table);
      this.#since = [];
      this.#seen = 0;
    }
    show(this.#shown, event);
    follow(this.#count, this.#inOrder(event));
    followChecks(this.#checks, event);
    this.#announcer.hear(event, this.#shown);
    if ((event.type === 'settled' || event.type === 'insurance-settled') && event.seat === PLAYER) {
      this.#won += event.net;
    }
    if (event.type === 'shuffled') {
      if (!this.#shufflesEarly) noticeShuffle(this.#heat);
      this.#shufflesEarly = false;
      this.#options.onShuffled?.();
    }
    this.#talk(event);
    if (event.type === 'round-over') this.#handOver = true;
    this.#publish();
  }

  /**
   * When the shoe runs out in the middle of a round, the table lists the cards that are still out
   * seat by seat. For the replay they have to stay in the order they landed.
   */
  #inOrder(event: TableEvent): TableEvent {
    const { seen } = this.#count;
    if (event.type === 'round-started') this.#roundFrom = seen.length;
    if (event.type !== 'shuffled') return event;
    const landed = event.faceUp.length > 0 ? seen.slice(this.#roundFrom) : [];
    this.#roundFrom = 0;
    return { ...event, faceUp: landed };
  }

  #caughtUp(): void {
    if (this.#handOver) {
      this.#handOver = false;
      this.#inHand = false;
      if (!this.#watched) missHand(this.#heat);
      else if (this.#noticeHand()) return;
      this.#afterHand();
      return;
    }
    if (this.#toldToShuffle) {
      this.#toldToShuffle = false;
      this.#afterHand();
      return;
    }
    if (this.#step !== 'watch') return;
    if (this.#table.step === 'bets') {
      this.#openBets();
      return;
    }
    this.#step = this.#table.waitingFor === 'insurance' ? 'insurance' : 'play';
    this.#view = this.#look();
    this.#say(
      yourHand(this.#shown),
      this.#step === 'insurance' ? 'Insurance?' : 'Your turn.',
      ...AIDS.map((aid) => this.#aidInWords(aid)),
    );
    this.#publish();
  }

  /** What the pit makes of the hand that's over. Says whether something else comes first now. */
  #noticeHand(): boolean {
    const heat = this.#heat;
    this.#chatter = null;
    this.#react(null, () => noticeHand(heat, this.#won / this.smallestBet));
    if (heat.out) {
      this.#getUp('thrown out');
      return true;
    }
    if (!shufflesEarly(heat, this.#table)) return false;
    // The count check comes first, as before any shuffle, and only then does the dealer shuffle.
    this.#pit = { happened: 'shuffle', moved: null };
    this.#hearFromThePit(shuffleText(this.#options.boss));
    const events: TableEvent[] = [];
    this.#act({ type: 'call-shuffle' }, events);
    this.#show(events);
    // Everything goes on once that's on the screen.
    this.#toldToShuffle = true;
    this.#shufflesEarly = true;
    this.#publish();
    return true;
  }

  #afterHand(): void {
    const { random, level } = this.#options;
    const now = this.#betweenHands;
    const missing = level?.missing?.() ?? [];
    const question =
      this.#checkRules && questionAfterHand(this.#checks, this.#checkRules, now, random, missing);
    if (question) this.#ask(question);
    else this.#nextHand();
  }

  get #betweenHands(): BetweenHands {
    return {
      count: this.#count,
      cards: cardsLeft(this.#table),
      shuffleDue: this.#table.shuffleDue,
      judging: this.#options.judging,
    };
  }

  /**
   * The player leaves this table, or has to. In a level they give the count first, as they would
   * before a shuffle, so that nobody gets out of it by leaving.
   */
  #getUp(how: Ending['how']): void {
    const { level, random } = this.#options;
    let question: Question | null = null;
    if (level && this.#checkRules) {
      question = questionBeforeLeaving(this.#checks, this.#checkRules, this.#betweenHands, random);
    }
    if (!question) {
      this.#leave(how);
      return;
    }
    this.#leaving = how;
    this.#ask(question);
  }

  #ask(question: Question): void {
    const aided = question === 'decks left' ? 'no' : this.#aided(question, this.#asked);
    const extra = this.#leaving === 'walked' || this.#heat.resting;
    this.#asked = this.#aidsSeen;
    putAway(this.#help);
    // Or it would be there again right after the verdict, and look like a word about that.
    if (this.#dealer) this.#chatter = null;
    this.#check = { question, aided, extra, verdict: null };
    this.#step = 'check';
    // The last thing that was said has to go: it has the last cards in it, and maybe the count.
    this.#says = { number: this.#says.number + 1, words: '' };
    this.#publish();
  }

  #nextHand(): void {
    this.#step = 'watch';
    if (this.#table.waitingFor !== 'shuffle') {
      this.#openBets();
      return;
    }
    if (this.#options.level?.isOver()) {
      this.#leave('done');
      return;
    }
    const events: TableEvent[] = [];
    this.#shuffle(events);
    this.#show(events);
    this.#publish();
  }

  #openBets(): void {
    const table = this.#table;
    const { smallestBet } = table;
    const events: TableEvent[] = [];
    this.#changeAids();
    // What was asked for while the last cards were moving is still there, and helps with the next hand.
    this.#asked = [...this.#help.asked];
    for (const seat of OTHER_SEATS) {
      const other = table.seats[seat];
      if (!other) continue;
      if (other.cash < smallestBet * 40) {
        this.#act({ type: 'change-cash', seat, change: smallestBet * OTHERS_CASH }, events);
      }
      this.#act({ type: 'bet', seat, bet: smallestBet * OTHERS_BET[seat]! }, events);
    }
    const broke = this.#most < smallestBet;
    // Nobody has to borrow for a level that's long enough already.
    if (broke && this.#options.level?.isOver()) {
      this.#show(events);
      this.#getUp('done');
      return;
    }
    this.#step = broke ? 'broke' : 'bet';
    this.#view = this.#look();
    this.#say(
      newsText(this.#view) ?? '',
      this.#step === 'broke' ? 'You are out of chips.' : 'Place your bet.',
      ...AIDS.map((aid) => this.#aidInWords(aid)),
    );
    if (events.length > 0) this.#show(events);
    this.#publish();
  }

  /** In a level, an aid can go from always there to on request between two hands. */
  #changeAids(): void {
    const { level } = this.#options;
    if (!level) return;
    const [before, now] = [this.#help.aids, level.aids()];
    changeAids(this.#help, now);
    this.#nowOnRequest = AIDS.filter(
      (aid) => before[aid] === 'always' && now[aid] === 'on request',
    );
  }

  /** Every aid that's been there since the last hand was over. */
  get #aidsSeen(): Aid[] {
    return AIDS.filter((aid) => this.#help.aids[aid] === 'always' || this.#asked.includes(aid));
  }

  /** Whether an aid is on the table while the player answers what it's about. */
  #aided(aid: Aid, asked: readonly Aid[] = this.#help.asked): Aided {
    if (this.#help.aids[aid] === 'always') return 'always there';
    return asked.includes(aid) ? 'asked for' : 'no';
  }

  #shuffle(events: TableEvent[]): void {
    const shoe = this.#options.shuffle(cardsToShuffle(this.#table));
    this.#act({ type: 'shuffle', shoe }, events);
  }

  /** The buttons only offer what's allowed, so a refusal here is a mistake in the game. */
  #act(action: Action, events: TableEvent[]): void {
    const refusal = act(this.#table, action, events);
    if (refusal) throw new Error(`The table refused to ${action.type}: ${refusal}.`);
  }

  #note(note: Note): void {
    this.#options.onNote?.(note, this.#aidsSeen);
    const answer = this.#options.level?.answer?.(note);
    if (answer) this.#announcer.add(answer);
  }

  #countForPlays() {
    return countForPlays(this.#options.playsBy, this.#count.running, this.#options.judging);
  }

  /** Says everything that has happened since last time, and then this. */
  #say(...words: string[]): void {
    for (const more of words) if (more) this.#announcer.add(more);
    const said = this.#announcer.take();
    this.#fromThePit = [];
    if (said) this.#says = { number: this.#says.number + 1, words: said };
  }

  /** An aid that's on the screen, as it's said. Nothing for one that isn't. */
  #aidInWords(aid: Aid): string {
    const { aids } = this.#view;
    switch (aid) {
      case 'card values':
        return '';
      case 'running count':
        return aids.running === null ? '' : `Running count ${signed(aids.running)}.`;
      case 'true count':
        if (aids.trueCount === null) return '';
        return aids.decksLeft === null
          ? `True count ${signed(aids.trueCount)}.`
          : `True count ${signed(aids.trueCount)}, with ${decksText(aids.decksLeft)} left.`;
      case 'bet advice':
        return aids.bet === null ? '' : `Advice: bet ${amountText(aids.bet, this.#options.money)}.`;
      case 'play advice':
        if (aids.insurance) return `Advice: ${aids.insurance.best ? 'insure' : 'no insurance'}.`;
        if (aids.play === 'by the chart') return 'Advice: go by the chart.';
        return aids.play ? `Advice: ${[aids.play.best, ...aids.play.alsoRight].join(' or ')}.` : '';
    }
  }

  #pitView(): NonNullable<View['heat']> {
    const { tips, drinks, rests } = this.#heat;
    return {
      stage: stageOf(this.#heat),
      nearlyOut: this.#nearlyOut,
      words: this.#pitText(),
      chatter: this.#chatter,
      levers: Object.fromEntries(this.#levers.map((lever) => [lever, this.#whyNotPull(lever)])),
      tried: tips + drinks + rests > 0,
      tip: tipCosts(this.smallestBet),
    };
  }

  /** Nobody deals to an empty table, so without others there's no sitting out. */
  get #levers(): Lever[] {
    return LEVERS.filter((lever) => lever !== 'sit out' || this.#options.others > 0);
  }

  #whyNotPull(lever: Lever): NotNow | null {
    if (this.#step === 'broke') return 'no chips';
    return this.#step === 'bet' ? this.#whyNot(lever) : 'between hands';
  }

  /** By what has landed, because this is part of the words beside the picture in every hand. */
  #whyNot(lever: Lever): NotNow | null {
    if (lever === 'drink' && this.#heat.drinkLasts > 0) return 'still has one';
    if (lever === 'sit out' && !mayRest(this.#heat)) return 'play first';
    if (lever !== 'tip') return null;
    // A tip has to leave enough for a bet, unless that's on the table already.
    // A chip that's on its way has left the player's cash already, and only the table knows that.
    const from = this.#step === 'bet' ? this.#table : this.#shown;
    const { cash = 0, hands = [] } = from.seats[PLAYER] ?? {};
    const left = cash - tipCosts(this.smallestBet);
    return left >= (hands.length > 0 ? 0 : this.smallestBet) ? null : 'needs the cash';
  }

  #publish(): void {
    this.#view = this.#look();
    for (const listener of [...this.#listeners]) listener();
  }

  /**
   * What's on the screen now. The table may only be asked when the screen has caught up with it,
   * which is what every step but `'watch'` means.
   */
  #look(): View {
    const { playsBy, judging, betTable, showsDecksLeft = false } = this.#options;
    const [table, step] = [this.#table, this.#step];
    const { running, cardsLeft: inShoe } = this.#count;
    const betting = step === 'bet';
    const playing = step === 'play';
    const insuring = step === 'insurance';
    const inPlay: Partial<Record<Aid, boolean>> = {
      'bet advice': betting,
      'play advice': playing || insuring,
    };
    const shows = (aid: Aid) => (inPlay[aid] ?? true) && isShown(this.#help, aid, this.#checking);
    const why = (action: Action) => whyNot(table, action);
    const advice = shows('play advice');
    return {
      step,
      inHand: this.#inHand,
      cash: this.#shown.seats[PLAYER]?.cash ?? 0,
      bet: betting ? this.#bet : 0,
      lastBet: this.#lastBet,
      most: betting ? this.#most : 0,
      plays: playing
        ? {
            hit: why({ type: 'hit', seat: PLAYER }),
            stand: why({ type: 'stand', seat: PLAYER }),
            double: why({ type: 'double', seat: PLAYER }),
            split: why({ type: 'split', seat: PLAYER }),
          }
        : null,
      insurance: insuring
        ? {
            cost: insuranceCost(this.#bet),
            whyNot: why({ type: 'insure', seat: PLAYER, take: true }),
          }
        : null,
      aids: {
        cardValues: shows('card values'),
        running: shows('running count') ? running : null,
        trueCount: shows('true count') ? trueCount(running, inShoe) : null,
        decksLeft: shows('true count') && showsDecksLeft ? decksLeft(inShoe) : null,
        bet: shows('bet advice') ? bestBet(table, PLAYER, running, betTable) : null,
        play:
          advice && playing
            ? (adviseOnPlay(table, running, playsBy, judging) ?? 'by the chart')
            : null,
        insurance: advice && insuring ? adviseOnInsurance(table, running, playsBy, judging) : null,
      },
      settings: this.#help.aids,
      canAskFor: AIDS.filter(
        (aid) => (inPlay[aid] ?? true) && canAskFor(this.#help, aid, this.#checking),
      ),
      nowOnRequest: betting ? this.#nowOnRequest : [],
      check: this.#check && {
        question: this.#check.question,
        strip: stripFor(this.#check.question, table.rules.decks),
        verdict: this.#check.verdict,
      },
      heat: this.#watched && step !== 'over' ? this.#pitView() : null,
      dealer: this.#dealer && { name: this.#dealer.name, says: this.#chatter },
      over: this.#over,
      says: this.#says,
    };
  }
}
