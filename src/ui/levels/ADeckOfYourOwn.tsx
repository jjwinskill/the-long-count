import { DeckPage } from '../deck/DeckPage.tsx';
import type { ScreenProps } from './parts.ts';

/**
 * Before level 4, after Earl has shown how it's done. It keeps nothing in the saved game: whatever
 * came of it, or whether it was skipped, the story goes on the same way.
 */
export function ADeckOfYourOwn({ drawSeed, reduceMotion, onDone }: ScreenProps) {
  return (
    <DeckPage inStory drawSeed={drawSeed} reduceMotion={reduceMotion} onDone={() => onDone()} />
  );
}
