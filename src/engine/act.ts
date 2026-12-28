import { points, type Card } from './card.ts';
import { isSoft, total } from './hand.ts';
import { blackjackWins, insuranceCost, insuranceWins, type Cents } from './money.ts';
import { SEATS, type Hand, type Seat, type Table } from './table.ts';
import { whoseTurn, whyNot, type Action, type Refusal } from './why-not.ts';
import type { Play, Result, Watch } from './events.ts';

/**
 * Does one thing at the table, then plays on until somebody has to decide something. Afterward,
 * `table.waitingFor` says what's needed next, and `table.turn` says from whom.
 *
 * An action the rules forbid changes nothing, and the reason comes back. Null means it was done.
 *
 * `watch` is told everything that happens, and must not call `act` itself. Leave it out and the
 * events are never made, which is what lets the simulator play the same rules at full speed.
 */
export function act(table: Table, action: Action, watch?: Watch): Refusal | null {
  const refusal = whyNot(table, action);
  if (refusal) return refusal;
  switch (action.type) {
    case 'shuffle':
      takeShoe(table, action.shoe, watch);
      break;
    case 'call-shuffle':
      table.shuffleDue = true;
      if (table.step === 'bets') table.waitingFor = 'shuffle';
      watch?.({ type: 'shuffle-called' });
      break;
    case 'sit':
      table.seats[action.seat] = { cash: action.cash, hands: [], insurance: null };
      watch?.({ type: 'seat-filled', seat: action.seat, cash: action.cash });
      break;
    case 'leave': {
      const seat = table.seats[action.seat]!;
      takeBackBet(seat);
      table.seats[action.seat] = null;
      watch?.({ type: 'seat-emptied', seat: action.seat, cash: seat.cash });
      break;
    }
    case 'change-cash': {
      const seat = table.seats[action.seat]!;
      const { change } = action;
      seat.cash += change;
      watch?.({ type: 'cash-changed', seat: action.seat, change, cash: seat.cash });
      break;
    }
    case 'bet': {
      const seat = table.seats[action.seat]!;
      const { bet } = action;
      takeBackBet(seat);
      if (bet > 0) {
        seat.cash -= bet;
        seat.hands = [newHand(bet)];
      }
      watch?.({ type: 'bet-placed', seat: action.seat, bet, cash: seat.cash });
      break;
    }
    case 'deal':
      table.step = 'dealing';
      watch?.({ type: 'round-started' });
      playOn(table, watch);
      break;
    case 'insure': {
      const seat = table.seats[action.seat]!;
      const insurance = action.take ? insuranceCost(seat.hands[0]!.bet) : 0;
      seat.insurance = insurance;
      seat.cash -= insurance;
      watch?.({ type: 'insurance-answered', seat: action.seat, insurance, cash: seat.cash });
      playOn(table, watch);
      break;
    }
    default:
      play(table, action.type, watch);
      playOn(table, watch);
  }
  return null;
}

function takeShoe(table: Table, shoe: readonly Card[], watch?: Watch): void {
  const midRound = table.step !== 'bets';
  table.shoe = shoe;
  table.next = 0;
  table.discards = 0;
  if (midRound) {
    // The dealer has shuffled the discard tray to finish this round, then shuffles properly.
    table.cutAt = 0;
    watch?.({ type: 'shuffled', cards: shoe.length, cutAfter: 0, faceUp: faceUpCards(table) });
    playOn(table, watch);
    return;
  }
  table.cutAt = Math.round(shoe.length * table.rules.dealtBeforeShuffle);
  table.shuffleDue = false;
  table.waitingFor = 'bets';
  watch?.({ type: 'shuffled', cards: shoe.length, cutAfter: table.cutAt, faceUp: [] });
  table.next = 1;
  table.discards = 1;
  watch?.({ type: 'burned' });
}

function play(table: Table, play: Play, watch?: Watch): void {
  const { seat: index, hand: place } = table.turn!;
  const { seat, hand } = whoseTurn(table);
  switch (play) {
    case 'hit':
      hand.cardOwed = true;
      break;
    case 'stand':
      hand.finished = true;
      break;
    case 'double':
      seat.cash -= hand.bet;
      hand.bet *= 2;
      hand.doubled = true;
      hand.cardOwed = true;
      break;
    case 'split': {
      seat.cash -= hand.bet;
      const second = newHand(hand.bet);
      second.cards.push(hand.cards.pop()!);
      second.cardOwed = true;
      hand.cardOwed = true;
      seat.hands.splice(place + 1, 0, second);
      break;
    }
  }
  watch?.({ type: 'played', seat: index, hand: place, play, bet: hand.bet, cash: seat.cash });
}

/**
 * Carries the round on from wherever it is until somebody has to decide something, or the cards
 * run out. Each step returns false when it has to stop, and picks up where it left off next time.
 */
function playOn(table: Table, watch?: Watch): void {
  if (table.step === 'dealing') {
    if (!dealFirstCards(table, watch)) return;
    table.step = 'insurance';
  }
  if (table.step === 'insurance') {
    if (!askAboutInsurance(table, watch)) return;
    table.turn = null;
    table.step = dealerHasBlackjack(table, watch) ? 'dealer' : 'play';
    settleInsurance(table, watch);
  }
  if (table.step === 'play') {
    if (!playHands(table, watch)) return;
    table.turn = null;
    table.step = 'dealer';
  }
  if (!playDealer(table, watch)) return;
  settleHands(table, watch);
  clearTable(table, watch);
}

/** One card to every hand and one to the dealer, twice. The dealer's second is face down. */
function dealFirstCards(table: Table, watch?: Watch): boolean {
  const { seats, dealer } = table;
  for (let round = 0; round < 2; round++) {
    for (let seat = 0; seat < SEATS; seat++) {
      if (seats[seat]?.hands[0]?.cards.length !== round) continue;
      if (!dealToHand(table, seat, 0, watch)) return false;
    }
    if (dealer.cards.length === 0 && !dealToDealer(table, watch)) return false;
  }
  const card = takeCard(table);
  if (!card) return false;
  dealer.faceDown = card;
  watch?.({ type: 'dealer-dealt-face-down' });
  noticeCutCard(table, watch);
  return true;
}

function askAboutInsurance(table: Table, watch?: Watch): boolean {
  if (table.dealer.cards[0]!.rank !== 'A') return true;
  for (let index = 0; index < SEATS; index++) {
    const seat = table.seats[index];
    if (!seat || seat.hands.length === 0 || seat.insurance !== null) continue;
    table.waitingFor = 'insurance';
    table.turn = { seat: index, hand: 0 };
    watch?.({ type: 'insurance-offered', seat: index });
    return false;
  }
  return true;
}

/** Looks under an ace or a ten, and turns the card over if it makes blackjack. */
function dealerHasBlackjack(table: Table, watch?: Watch): boolean {
  const { cards, faceDown } = table.dealer;
  const showing = points(cards[0]!);
  if (showing < 10) return false;
  watch?.({ type: 'dealer-checked' });
  if (showing + points(faceDown!) !== 21) return false;
  turnOver(table, watch);
  return true;
}

function settleInsurance(table: Table, watch?: Watch): void {
  const won = table.step === 'dealer';
  for (let index = 0; index < SEATS; index++) {
    const seat = table.seats[index];
    if (!seat?.insurance) continue;
    const net = won ? insuranceWins(seat.insurance) : -seat.insurance;
    pay(table, seat, seat.insurance, net);
    seat.insurance = 0;
    watch?.({ type: 'insurance-settled', seat: index, net, cash: seat.cash });
  }
}

/** Every hand in turn, stopping at each one that has a choice. */
function playHands(table: Table, watch?: Watch): boolean {
  for (let index = 0; index < SEATS; index++) {
    const seat = table.seats[index];
    if (!seat) continue;
    for (let place = 0; place < seat.hands.length; place++) {
      const hand = seat.hands[place]!;
      if (hand.finished) continue;
      if (table.turn?.seat !== index || table.turn.hand !== place) {
        table.turn = { seat: index, hand: place };
        watch?.({ type: 'turn-started', seat: index, hand: place });
      }
      if (hand.cardOwed) {
        if (!dealToHand(table, index, place, watch)) return false;
        hand.cardOwed = false;
      }
      if (isBlackjack(seat, hand)) {
        settle(table, index, place, 'blackjack', watch);
      } else if (hasAChoice(seat, hand)) {
        table.waitingFor = 'play';
        return false;
      } else if (total(hand.cards) > 21) {
        settle(table, index, place, 'bust', watch);
      }
      hand.finished = true;
    }
  }
  return true;
}

function hasAChoice(seat: Seat, hand: Hand): boolean {
  if (hand.doubled || total(hand.cards) >= 21) return false;
  const splitAces = seat.hands.length > 1 && hand.cards[0]!.rank === 'A';
  return !splitAces;
}

/** A 21 on the first two cards. After a split it's only a 21. */
function isBlackjack(seat: Seat, hand: Hand): boolean {
  return seat.hands.length === 1 && hand.cards.length === 2 && total(hand.cards) === 21;
}

/**
 * Turns over the face-down card, always, so that it can be counted. Then draws, but only if there's
 * a hand left to beat.
 */
function playDealer(table: Table, watch?: Watch): boolean {
  const { seats, dealer, rules } = table;
  if (dealer.faceDown) turnOver(table, watch);
  if (!seats.some((seat) => seat?.hands.some(({ result }) => result === null))) return true;
  for (;;) {
    const sum = total(dealer.cards);
    if (sum > 17 || (sum === 17 && !(rules.dealerHitsSoft17 && isSoft(dealer.cards)))) return true;
    if (!dealToDealer(table, watch)) return false;
  }
}

function settleHands(table: Table, watch?: Watch): void {
  const dealer = total(table.dealer.cards);
  for (let index = 0; index < SEATS; index++) {
    const seat = table.seats[index];
    if (!seat) continue;
    for (let place = 0; place < seat.hands.length; place++) {
      const hand = seat.hands[place]!;
      if (hand.result !== null) continue;
      const player = total(hand.cards);
      let result: Result = 'lose';
      if (dealer > 21 || player > dealer) result = 'win';
      else if (player === dealer) result = 'push';
      settle(table, index, place, result, watch);
    }
  }
}

function settle(table: Table, index: number, place: number, result: Result, watch?: Watch): void {
  const seat = table.seats[index]!;
  const hand = seat.hands[place]!;
  let net = -hand.bet;
  if (result === 'win') net = hand.bet;
  else if (result === 'push') net = 0;
  else if (result === 'blackjack') net = blackjackWins(hand.bet, table.rules.blackjackPays);
  hand.result = result;
  pay(table, seat, hand.bet, net);
  watch?.({ type: 'settled', seat: index, hand: place, result, net, cash: seat.cash });
}

/** Gives back what was staked, plus what it won or minus what it lost. The house pays or keeps it. */
function pay(table: Table, seat: Seat, staked: Cents, net: Cents): void {
  seat.cash += staked + net;
  table.house -= net;
}

function clearTable(table: Table, watch?: Watch): void {
  table.discards += table.dealer.cards.length;
  for (const seat of table.seats) {
    if (!seat) continue;
    for (const hand of seat.hands) table.discards += hand.cards.length;
    seat.hands = [];
    seat.insurance = null;
  }
  table.dealer.cards = [];
  table.step = 'bets';
  table.waitingFor = table.shuffleDue ? 'shuffle' : 'bets';
  watch?.({ type: 'round-over', discards: table.discards });
}

function dealToHand(table: Table, seat: number, hand: number, watch?: Watch): boolean {
  const card = takeCard(table);
  if (!card) return false;
  table.seats[seat]!.hands[hand]!.cards.push(card);
  watch?.({ type: 'card-dealt', seat, hand, card });
  noticeCutCard(table, watch);
  return true;
}

function dealToDealer(table: Table, watch?: Watch): boolean {
  const card = takeCard(table);
  if (!card) return false;
  table.dealer.cards.push(card);
  watch?.({ type: 'dealer-dealt', card });
  noticeCutCard(table, watch);
  return true;
}

function turnOver(table: Table, watch?: Watch): void {
  const card = table.dealer.faceDown!;
  table.dealer.cards.push(card);
  table.dealer.faceDown = null;
  watch?.({ type: 'dealer-turned-over', card });
}

/** The next card, or nothing when the shoe is empty. Then the table waits for a shuffle. */
function takeCard(table: Table): Card | undefined {
  const card = table.shoe[table.next];
  if (card) table.next += 1;
  else table.waitingFor = 'shuffle';
  return card;
}

/** The cut card shows as soon as the card in front of it is gone. This round is then the last. */
function noticeCutCard(table: Table, watch?: Watch): void {
  if (table.next !== table.cutAt) return;
  table.shuffleDue = true;
  watch?.({ type: 'cut-card-out' });
}

function faceUpCards(table: Table): Card[] {
  const hands = table.seats.flatMap((seat) => seat?.hands ?? []);
  return [...hands.flatMap(({ cards }) => cards), ...table.dealer.cards];
}

function takeBackBet(seat: Seat): void {
  seat.cash += seat.hands[0]?.bet ?? 0;
  seat.hands = [];
}

function newHand(bet: Cents): Hand {
  return { cards: [], bet, doubled: false, cardOwed: false, finished: false, result: null };
}
