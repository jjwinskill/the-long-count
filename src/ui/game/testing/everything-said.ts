import { LEVERS, STAGES } from '../../../heat/heat.ts';
import { BOSSES, HAPPENED_WORDS, pitText, type Boss, type Happened } from '../pit-words.ts';

/** What the player does to cool things down, or what comes with the pit boss already there. */
const NEVER_BRINGS_THEM_CLOSER: readonly (Happened | null)[] = [
  'sit out',
  'tip',
  'tip again',
  'drink',
  'drink again',
  'one more hand',
  'shuffle',
];

/** Everything that can be beside the picture, with who it's about. */
export function everythingSaid(): { boss: Boss; text: string }[] {
  return BOSSES.flatMap((boss) => {
    const texts = STAGES.flatMap((stage) =>
      [null, ...(Object.keys(HAPPENED_WORDS) as Happened[])].flatMap((happened) =>
        (['closer', 'back', null] as const)
          .filter((moved) => moved !== 'closer' || !NEVER_BRINGS_THEM_CLOSER.includes(happened))
          // A shuffle is news by itself.
          .filter((moved) => moved === null || happened !== 'shuffle')
          // Nobody comes back to the last stage: after it, it's over.
          .filter((moved) => moved !== 'back' || stage !== 'on the phone')
          .flatMap((moved) =>
            (['one more hand', 'this hand', null] as const).map((nearlyOut) =>
              pitText({ boss, stage, moved, nearlyOut, happened, levers: LEVERS }),
            ),
          ),
      ),
    );
    return [...new Set(texts)].map((text) => ({ boss, text }));
  });
}
