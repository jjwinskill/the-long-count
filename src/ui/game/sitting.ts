import { bestBet, mostToBet, type BetTable } from '../../counting/bets.ts';
import { follow, newCount } from '../../counting/count.ts';
import { gradeBet, gradeInsurance, gradePlay } from '../../counting/grade.ts';
import { bestPlay } from '../../counting/strategy.ts';
import { cardsLeft, trueCount } from '../../counting/true-count.ts';
import { act } from '../../engine/act.ts';
import type { Card } from '../../engine/card.ts';
import type { Play, TableEvent } from '../../engine/events.ts';
import { insuranceCost, type Cents } from '../../engine/money.ts';
import type { Rules } from '../../engine/rules.ts';
import type { RandomSource } from '../../engine/shuffle.ts';
import { cardsToShuffle, openTable, type Table } from '../../engine/table.ts';
import { whyNot, type Action, type Refusal } from '../../engine/why-not.ts';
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
  stripFor,
  type BetweenHands,
  type CheckRules,
  type Checks,
  type Judging,
  type Question,
  type Strip,
  type Verdict,
} from '../../progress/count-check.ts';
import type { Note } from '../../progress/note.ts';
import type { Listener } from '../../table/playback.ts';
import { nothingShown, show } from '../../table/shown.ts';
import { signed } from '../../table/words.ts';
import { Announcer, yourHand } from './spoken.ts';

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
  play(events: readonly TableEvent[]): void;
  skip(): void;
  listen(listener: Listener): () => void;
}

export interface SittingOptions {
  rules: Rules;
  smallestBet: Cents;
  /** What the player sits down with, and gets again after losing it all. */
  cash: Cents;
  /** Other players, from 0 to 4. */
  others: number;
  /** How strictly answers are judged, and what bets and plays go by. */
  judging: Judging;
  betTable: BetTable;
  playsBy: PlaysBy;
  aids: Aids;
  /** Null never asks for the count. */
  checks: CheckRules | null;
  /** The two ways in for chance: the order of the cards, and the moments of the count checks. */
  shuffle: (cards: readonly Card[]) => readonly Card[];
  random: RandomSource;
  /** Hears everything a report card needs, in order. */
  onNote?: (note: Note) => void;
}

/** What the player can do right now. With `'watch'`, that's nothing until the cards have landed. */
export type Step = 'watch' | 'bet' | 'insurance' | 'play' | 'check' | 'broke';

/**
 * Everything the screen shows around the table. It's only ever made from what has landed there, so
 * nothing in it can give away a card that hasn't.
 */
export interface View {
  step: Step;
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
    bet: Cents | null;
    /** `'by the chart'` for a hand that the advice isn't for. */
    play: PlayAdvice | 'by the chart' | null;
    insurance: InsuranceAdvice | null;
  };
  canAskFor: readonly Aid[];
  check: { question: Question; strip: Strip; verdict: Verdict | null } | null;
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
  readonly #announcer = new Announcer(PLAYER);
  readonly #listeners = new Set<() => void>();
  /** These three follow what's shown, and so they're behind the table while cards are moving. */
  readonly #count = newCount();
  readonly #shown = nothingShown();
  #checks: Checks;
  #checkRules: CheckRules | null;
  readonly #help: Help;
  #step: Step = 'watch';
  #lastBet: Cents = 0;
  /** How many cards had been counted when this round started. */
  #roundFrom = 0;
  /** A hand has just been cleared away, and nothing has been done about that yet. */
  #handOver = false;
  #check: { question: Question; strip: Strip; now: BetweenHands; verdict: Verdict | null } | null =
    null;
  #says = { number: 0, words: '' };
  #view: View;

  constructor(options: SittingOptions, stage: Stage) {
    const { rules, smallestBet, cash, others, aids, checks, random } = options;
    this.#options = options;
    this.#stage = stage;
    this.#table = openTable(rules, smallestBet);
    this.#help = newHelp(aids);
    this.#checkRules = checks;
    this.#checks = checks ? newChecks(checks, random) : { handsToGo: 1, settled: 0 };
    this.#view = this.#look();
    stage.listen({
      shown: (event) => this.#landed(event),
      caughtUp: () => this.#caughtUp(),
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

    const events: TableEvent[] = [];
    this.#act({ type: 'sit', seat: PLAYER, cash }, events);
    for (const seat of OTHER_SEATS.slice(0, others)) {
      this.#act({ type: 'sit', seat, cash: smallestBet * OTHERS_CASH }, events);
    }
    this.#shuffle(events);
    stage.play(events);
    // The player walks up to a table that's ready.
    stage.skip();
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
    const wish = Math.max(this.#table.smallestBet, this.#bet + chip);
    this.#placeBet(Math.min(wish, this.#most));
  }

  betTheSame(): void {
    if (this.#lastBet > 0) this.#placeBet(Math.min(this.#lastBet, this.#most));
  }

  clearBet(): void {
    this.#placeBet(0);
  }

  deal(): void {
    const bet = this.#bet;
    if (this.#step !== 'bet' || bet === 0) return;
    const { judging, betTable } = this.#options;
    const now = { running: this.#count.running, marks: judging.marks };
    this.#note({ type: 'bet', grade: gradeBet(this.#table, PLAYER, bet, now, betTable) });
    this.#lastBet = bet;
    // Only chips can still be on their way here.
    this.#stage.skip();
    this.#move({ type: 'deal' });
  }

  insure(take: boolean): void {
    const action: Action = { type: 'insure', seat: PLAYER, take };
    if (this.#step !== 'insurance' || whyNot(this.#table, action)) return;
    const grade = gradeInsurance(this.#table, take, this.#countForPlays());
    this.#note({ type: 'insurance', grade });
    this.#move(action);
  }

  play(play: Play): void {
    const action: Action = { type: play, seat: PLAYER };
    if (this.#step !== 'play' || whyNot(this.#table, action)) return;
    this.#note({ type: 'play', grade: gradePlay(this.#table, play, this.#countForPlays()) });
    this.#move(action);
  }

  /** Shows an aid until the player's next move. */
  askFor(aid: Aid): void {
    if (!this.#view.canAskFor.includes(aid) || !askFor(this.#help, aid, this.#checking)) return;
    this.#note({ type: 'aid-asked-for', aid });
    this.#view = this.#look();
    this.#say(this.#aidInWords(aid));
    this.#publish();
  }

  /** The player's answer to a count check. */
  answer(answer: number): void {
    const check = this.#check;
    if (!check || check.verdict) return;
    check.verdict = answerCheck(this.#checks, check.question, answer, check.now);
    const { question, grade } = check.verdict;
    this.#note({ type: 'count-check', question, grade });
    this.#publish();
  }

  /** The player has seen how a count check came out. */
  carryOn(): void {
    if (!this.#check?.verdict) return;
    this.#check = null;
    this.#nextHand();
  }

  /** More chips, for a player who has none left. */
  buyIn(): void {
    if (this.#step !== 'broke') return;
    const events: TableEvent[] = [];
    const change = this.#options.cash;
    this.#act({ type: 'change-cash', seat: PLAYER, change }, events);
    this.#stage.play(events);
    this.#stage.skip();
    this.#step = 'bet';
    this.#publish();
  }

  setAids(aids: Aids): void {
    this.#help.aids = aids;
    this.#publish();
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
    return this.#table.seats[PLAYER]!.hands[0]?.bet ?? 0;
  }

  get #most(): Cents {
    return mostToBet(this.#table.seats[PLAYER]!);
  }

  #placeBet(bet: Cents): void {
    if (this.#step !== 'bet' || bet === this.#bet) return;
    // A quick player doesn't wait for one chip to land before throwing the next.
    this.#stage.skip();
    const events: TableEvent[] = [];
    this.#act({ type: 'bet', seat: PLAYER, bet }, events);
    this.#stage.play(events);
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
    this.#stage.play(events);
    this.#publish();
  }

  get #isPlayersTurn(): boolean {
    return this.#table.turn?.seat === PLAYER;
  }

  /** One more thing is on the screen now. Everything that's counted, shown or said starts here. */
  #landed(event: TableEvent): void {
    show(this.#shown, event);
    follow(this.#count, this.#inOrder(event));
    followChecks(this.#checks, event);
    this.#announcer.hear(event, this.#shown);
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

  #afterHand(): void {
    const { judging, random, rules } = this.#options;
    const now: BetweenHands = {
      count: this.#count,
      cards: cardsLeft(this.#table),
      shuffleDue: this.#table.shuffleDue,
      judging,
    };
    const question =
      this.#checkRules && questionAfterHand(this.#checks, this.#checkRules, now, random);
    if (!question) {
      this.#nextHand();
      return;
    }
    putAway(this.#help);
    this.#check = { question, strip: stripFor(question, rules.decks), now, verdict: null };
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
    const events: TableEvent[] = [];
    this.#shuffle(events);
    this.#stage.play(events);
    this.#publish();
  }

  #openBets(): void {
    const table = this.#table;
    const { smallestBet } = table;
    const events: TableEvent[] = [];
    for (const seat of OTHER_SEATS) {
      const other = table.seats[seat];
      if (!other) continue;
      if (other.cash < smallestBet * 40) {
        this.#act({ type: 'change-cash', seat, change: smallestBet * OTHERS_CASH }, events);
      }
      this.#act({ type: 'bet', seat, bet: smallestBet * OTHERS_BET[seat]! }, events);
    }
    this.#step = this.#most < smallestBet ? 'broke' : 'bet';
    this.#view = this.#look();
    this.#say(
      this.#step === 'broke' ? 'You are out of chips.' : 'Place your bet.',
      ...AIDS.map((aid) => this.#aidInWords(aid)),
    );
    if (events.length > 0) this.#stage.play(events);
    this.#publish();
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
    this.#options.onNote?.(note);
  }

  #countForPlays() {
    return countForPlays(this.#options.playsBy, this.#count.running, this.#options.judging);
  }

  /** Says everything that has happened since last time, and then this. */
  #say(...words: string[]): void {
    for (const more of words) if (more) this.#announcer.add(more);
    const said = this.#announcer.take();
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
        return aids.trueCount === null ? '' : `True count ${signed(aids.trueCount)}.`;
      case 'bet advice':
        return aids.bet === null ? '' : `Advice: bet $${aids.bet / 100}.`;
      case 'play advice':
        if (aids.insurance) return `Advice: ${aids.insurance.best ? 'insure' : 'no insurance'}.`;
        if (aids.play === 'by the chart') return 'Advice: go by the chart.';
        return aids.play ? `Advice: ${[aids.play.best, ...aids.play.alsoRight].join(' or ')}.` : '';
    }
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
    const { playsBy, judging, betTable } = this.#options;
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
        bet: shows('bet advice') ? bestBet(table, PLAYER, running, betTable) : null,
        play:
          advice && playing
            ? (adviseOnPlay(table, running, playsBy, judging) ?? 'by the chart')
            : null,
        insurance: advice && insuring ? adviseOnInsurance(table, running, playsBy, judging) : null,
      },
      canAskFor: AIDS.filter(
        (aid) => (inPlay[aid] ?? true) && canAskFor(this.#help, aid, this.#checking),
      ),
      check: this.#check && {
        question: this.#check.question,
        strip: this.#check.strip,
        verdict: this.#check.verdict,
      },
      says: this.#says,
    };
  }
}
