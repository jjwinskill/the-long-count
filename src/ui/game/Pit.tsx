import { WayOn } from './CountCheck.tsx';
import type { Money } from '../../progress/levels.ts';
import { ENDING_TITLES, endingText, type Boss, type Ending } from './pit-words.ts';
import { PitBoss } from './PitBoss.tsx';
import type { View } from './sitting.ts';

/** What there is to see and hear from the pit, beside the table. */
export function Pit({
  heat,
  boss,
  player,
}: {
  heat: Pick<NonNullable<View['heat']>, 'stage' | 'nearlyOut' | 'words' | 'chatter'>;
  boss: Boss;
  /** Which side of it the player is on. */
  player: 'left' | 'right';
}) {
  const { stage, nearlyOut, words, chatter } = heat;
  let beside: 'stranger' | 'heavy' | null = null;
  if (chatter) beside = 'stranger';
  else if (nearlyOut) beside = 'heavy';
  return (
    <>
      <PitBoss boss={boss} stage={stage} player={player} beside={beside} />
      <p className={`pit-words ${chatter ? 'pit-chatter' : ''}`}>
        {chatter ? `“${chatter}”` : words}
      </p>
    </>
  );
}

/** The end of a sitting, and the way to the next table. */
export function Leaving({
  boss,
  over,
  money,
  button,
  note,
  onNext,
  elsewhere,
}: {
  boss: Boss;
  over: Ending;
  money?: Money | undefined;
  /** What's on the button. Another table if left out. */
  button?: string;
  /** Something to know about it. */
  note?: string | null;
  onNext: () => void;
  /** Another way on, for whoever doesn't want the same again. */
  elsewhere?: { button: string; onPress: () => void };
}) {
  const [what, ...rest] = endingText(boss, over, money);
  const thrownOut = over.how === 'thrown out';
  return (
    <section className={`leaving ${thrownOut ? 'thrown-out' : ''}`} aria-labelledby="leaving-title">
      {thrownOut && (
        <div className="leaving-picture">
          <PitBoss boss={boss} stage="at the table" player="right" beside="heavy" />
        </div>
      )}
      <div className="leaving-words">
        <h2 id="leaving-title">{ENDING_TITLES[over.how]}</h2>
        <p>{what}</p>
        {rest.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {note && <p>{note}</p>}
        <WayOn focus onClick={onNext}>
          {button ?? (thrownOut ? 'Come back another night' : 'Another table')}
        </WayOn>
        {elsewhere && (
          <WayOn quiet onClick={elsewhere.onPress}>
            {elsewhere.button}
          </WayOn>
        )}
      </div>
    </section>
  );
}
