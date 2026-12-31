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
  const { cards, dealer, best } = note.grade;
  const what = `${handName(cards, best)} against ${cardName(dealer)}: ${best}.`;
  return `${what.charAt(0).toUpperCase()}${what.slice(1)} ${whyText(note.grade)}`;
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

function whyText({ cards, dealer, best, answer }: PlayGrade): string {
  const shows = cardName(dealer);
  const [sum, soft] = [total(cards), isSoft(cards)];
  switch (best) {
    case 'split':
      return whySplit(cards, dealer);
    case 'double':
      if (answer === 'split') return `${sum} is a better start than two ${pairOf(cards)}.`;
      if (sum >= 10 && !soft)
        return `Any ten makes it ${sum + 10}, so get twice the bet out there.`;
      return `One card can’t bust you, and ${shows} is trouble for the dealer.`;
    case 'stand':
      if (answer === 'split') return whyNoSplit(cards, dealer);
      if (soft) return 'One more card is more likely to hurt it than to help.';
      if (sum >= 17) return 'Most cards would bust you.';
      return `${capital(shows)} is trouble for the dealer, so let them take the next card.`;
    case 'hit':
      if (answer === 'split') return whyNoSplit(cards, dealer);
      if (answer === 'double') return 'It isn’t strong enough for twice the bet.';
      if (sum <= 11) return 'One card can’t bust you, so there’s no reason to stop.';
      if (soft && sum >= 18) return `${sum} isn’t enough, and one card can’t bust you.`;
      if (soft) return `One card can’t bust you, and ${sum} only wins if the dealer busts.`;
      if (isWeak(dealer)) return 'Only a ten busts you, so stand just against a 4, 5 or 6.';
      return `The dealer doesn’t bust often with ${shows}, so hit until you have 17.`;
  }
}

function whySplit(cards: readonly Card[], dealer: Card): string {
  const pair = pairOf(cards);
  if (pair === 'aces') return 'With a ten, each of them makes 21.';
  if (pair === '8s') return 'Together they’re 16, and an 8 by itself is a better start.';
  if (isWeak(dealer)) {
    return `${capital(cardName(dealer))} is trouble for the dealer, so get a second bet out there.`;
  }
  return `Two hands that begin with ${cardName(cards[0]!)} do better than one ${total(cards)}.`;
}

/** Somebody made two hands of a pair that's better as one. */
function whyNoSplit(cards: readonly Card[], dealer: Card): string {
  const [sum, shows] = [total(cards), cardName(dealer)];
  if (sum === 20) return 'You have 20 already, and two new hands won’t be as good.';
  if (sum === 10 || sum === 8) return `${sum} is a better start than two ${pairOf(cards)}.`;
  if (sum === 18 && points(dealer) === 7) return '18 is good enough against that, so leave it be.';
  return `Two bets against ${shows} is one too many.`;
}

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);
