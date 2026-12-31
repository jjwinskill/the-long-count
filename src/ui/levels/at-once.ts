import { points, type Card } from '../../engine/card.ts';
import type { Play } from '../../engine/events.ts';
import { isSoft, total } from '../../engine/hand.ts';
import type { PlayGrade } from '../../counting/grade.ts';
import type { Note } from '../../progress/note.ts';
import type { ReportCard } from '../../progress/report-card.ts';
import { cardName } from '../lessons/teaching.ts';

/**
 * What's said right after a wrong play, at the levels where the chart is still being learned: what
 * was right, and why, in two short sentences. It's Earl's way of putting it, but it has to be true
 * whoever is dealing, because at the club the player only remembers it.
 *
 * It goes by the cards that the play was graded by, and those were all on the table. So there's
 * nothing in it about the count, the face-down card, or whatever comes next. `at-once.test.ts` plays
 * every hand there is and checks each reason by dealing it out.
 */
export function answerAtOnce(note: Note): string | null {
  if (note.type !== 'play' && note.type !== 'insurance') return null;
  if (note.grade.right) return null;
  if (note.type === 'insurance') return NO_INSURANCE;
  const { cards, dealer, best, notAllowed } = note.grade;
  const against = `${handName(cards, best)} against ${cardName(dealer)}`;
  // Or it would seem to be what's right for that hand on any other day.
  const instead = notAllowed ? `, as you can’t ${notAllowed.play} now` : '';
  return `${capital(against)}: ${best}${instead}. ${whyText(note.grade)}`;
}

/**
 * The same for the last wrong play of the hand that's on the table, which the report card has. So it's
 * still there after closing the page. Null if there hasn't been one in this hand.
 */
export function lastAnswer({ wrong, dealt }: Pick<ReportCard, 'wrong' | 'dealt'>): string | null {
  const last = wrong.at(-1);
  return last && last.hand === dealt ? answerAtOnce(last.note) : null;
}

const NO_INSURANCE =
  'Turn insurance down. It’s a side bet on a ten, and it doesn’t win often enough.';

/** What the player calls it: "a pair of 8s" when that's what matters, "soft 17", or "16". */
function handName(cards: readonly Card[], best: Play): string {
  if (best === 'split') return `a pair of ${pairOf(cards)}`;
  return `${isSoft(cards) ? 'soft ' : ''}${total(cards)}`;
}

/** "8s", "tens" and "aces", as in the lessons. */
function pairOf([card]: readonly Card[]): string {
  const worth = points(card!);
  if (worth === 11) return 'aces';
  return worth === 10 ? 'tens' : `${worth}s`;
}

/** Trouble for the dealer, as the lessons put it: they bust most often with one of these. */
const isWeak = (dealer: Card) => points(dealer) <= 6;

/**
 * One reason, which has to be so for this hand, and still has to be so when the player takes it for a
 * rule and goes by it the next time. So it names the hand, or how far the rule goes.
 */
function whyText({ cards, dealer, best, answer }: PlayGrade): string {
  const shows = cardName(dealer);
  const [sum, soft] = [total(cards), isSoft(cards)];
  const hand = handName(cards, best);
  if (best === 'split') return whySplit(cards);
  if (answer === 'split') return whyNoSplit(cards, dealer);
  switch (best) {
    case 'double':
      if (sum === 11) return 'Any ten makes it 21, so get twice the bet out there.';
      if (sum === 10) return `10 beats ${shows}, and any ten makes it 20.`;
      return `One card can’t bust ${hand}, and ${shows} is trouble for the dealer.`;
    case 'stand':
      if (soft) return `${capital(hand)} already wins more often than it loses there.`;
      if (sum >= 17) return 'Hard 17 or more always stands, because most cards bust it.';
      return `${capital(shows)} is trouble for the dealer, so stand on hard ${points(dealer) < 4 ? 13 : 12} or more.`;
    case 'hit':
      if (answer === 'double') return 'It isn’t strong enough for twice the bet.';
      if (sum <= 11) return 'One card can’t bust 11 or less, so never stop there.';
      if (soft && sum >= 18) return `${sum} isn’t enough there, and one card can’t bust it.`;
      if (soft) return `One card can’t bust it, and ${sum} only wins if the dealer busts.`;
      if (isWeak(dealer)) return 'Only a ten busts it, so 12 stands just against 4, 5 or 6.';
      return `${capital(shows)} doesn’t bust often, so hit until you have hard 17.`;
  }
}

function whySplit(cards: readonly Card[]): string {
  const pair = pairOf(cards);
  if (pair === 'aces') return 'With a ten, each of them makes 21.';
  if (pair === '8s') return 'Together they’re 16, and an 8 by itself is a better start.';
  return `Two hands that begin with ${cardName(cards[0]!)} do better there than one ${total(cards)}.`;
}

/** Somebody made two hands of a pair that's better as one. */
function whyNoSplit(cards: readonly Card[], dealer: Card): string {
  const [sum, pair] = [total(cards), pairOf(cards)];
  if (sum === 20) return 'You have 20 already, and two new hands won’t be as good.';
  if (sum === 10 || sum === 8) return `${sum} is a better start than two ${pair}.`;
  if (sum === 18 && points(dealer) === 7) return '18 is good enough against that, so leave it be.';
  return `One ${sum} loses less there than two ${pair}.`;
}

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);
