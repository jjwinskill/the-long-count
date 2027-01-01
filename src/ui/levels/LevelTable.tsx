import { useEffect, useState, useSyncExternalStore } from 'react';
import { levelOf, stakeAt } from '../../progress/story.ts';
import { paceAfter } from '../../progress/streak.ts';
import type { LevelPace } from '../../progress/levels.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { TALK } from '../game/dealer-words.ts';
import { Seated } from '../game/Game.tsx';
import type { Playthrough } from './playthrough.ts';
import { amountText } from '../../table/words.ts';
import { lastAnswer } from './at-once.ts';
import { brokeScene } from './broke.ts';
import { BrokeScene } from './BrokeScene.tsx';
import { allRules } from './rules.ts';
import {
  goesOnText,
  helpText,
  loanText,
  marksText,
  moreMatchesText,
  NOT_SAVED,
  progressText,
} from './words.ts';
import { Careful } from '../Careful.tsx';
import { PlayerSettings, type LevelSpeed } from '../PlayerSettings.tsx';
import { SettingsDialog } from '../SettingsDialog.tsx';
import { useSettings } from '../settings.ts';
import '../App.css';
import './levels.css';

/** The button that leaves the level: what's on it, and what would be lost by it, if anything. */
export interface Leaving {
  name: string;
  loses: string | null;
}

export interface LevelTableProps {
  through: Playthrough;
  /** Instead of the level's own, for trying something out. */
  pace: LevelPace | null;
  reduceMotion: boolean | null;
  leaving: Leaving;
  onLeave: () => void;
}

/** The table a level is played at. Another table, or another try, is another one of these. */
export function LevelTable({ through, pace, reduceMotion, leaving, onLeave }: LevelTableProps) {
  useSyncExternalStore(through.subscribe, through.changes);
  const { story } = through;
  const level = levelOf(story);
  const stake = stakeAt(level);
  /** What Earl has just lent, until the next hand is dealt. */
  const [loan, setLoan] = useState<{ text: string; dealt: number } | null>(null);
  const isNews = loan !== null && loan.dealt === story.card.dealt;
  const scene = brokeScene(level.place, story.lent / stake);
  // Wherever it's changed: behind the button here, or in another tab.
  const { heat, talk, speedsUp } = useSettings();
  useEffect(() => through.follow({ heat, talk }), [through, heat, talk]);
  /** How fast it goes now. Asked for by its address it's always the same, for trying something out. */
  const now = pace ?? (speedsUp ? paceAfter(level, story.streak) : level.pace);
  return (
    <main className="app">
      <Seated
        options={{ ...level, cash: stake, boss: through.boss }}
        place={level.place}
        pace={now}
        reduceMotion={reduceMotion}
        onOpen={(screen) => through.sitAt(screen)}
        onAgain={() => through.getUp()}
        menu={(close) => (
          <LevelMenu
            {...{ through, leaving, onLeave }}
            speed={{ own: pace ?? level.pace, now }}
            onClose={close}
          />
        )}
        level={{
          warning: through.kept === 'not kept' ? NOT_SAVED : isNews ? loan.text : null,
          next: ({ how }) => {
            const { isLevelOver, lost } = through.leaving;
            if (isLevelOver) return { button: 'See how you did', note: null };
            const button = how === 'thrown out' ? 'Come back another night' : 'Another table';
            return { button, note: goesOnText(lost) };
          },
          answer: ({ inHand }) => {
            const words = level.answersAtOnce && inHand ? lastAnswer(story.card) : null;
            // In the kitchen he's the dealer. He's at the club too, and nobody may see that.
            return words === null ? null : { words, isRemembered: level.place !== 'kitchen' };
          },
          run: () => {
            const { streak } = story;
            const isFixed = pace !== null || !speedsUp;
            const [before, after] = [level.pace, paceAfter(level, streak)];
            return {
              ...streak,
              changed: isFixed ? null : streak.changed,
              goesFaster:
                !isFixed && before !== 'tap' && (after !== 'full' || streak.changed === 'faster'),
              isFull: after === 'full',
              dealer: TALK[level.level]?.name ?? 'The dealer',
            };
          },
          broke: (sitting) => (
            <section className="leaving" aria-labelledby="broke-title">
              <div className="leaving-words">
                <h2 id="broke-title">You’re out of matchsticks</h2>
                <p>{moreMatchesText(stake)}</p>
                <WayOn focus onClick={() => sitting.buyIn()}>
                  Play on
                </WayOn>
              </div>
            </section>
          ),
          brokeScene:
            scene === null
              ? null
              : (sitting) => {
                  const owed = story.owes + stake;
                  return (
                    <BrokeScene
                      scene={scene}
                      place={level.place}
                      loan={{
                        stake: amountText(stake),
                        owed: amountText(owed),
                        shuffled: sitting.isFreshDeck,
                      }}
                      name={story.name}
                      from={story.at.bookmark}
                      onMove={(bookmark) => through.setPlace(0, bookmark)}
                      onDone={() => {
                        setLoan({ text: loanText(stake, owed), dealt: story.card.dealt });
                        sitting.buyIn();
                      }}
                      reduceMotion={reduceMotion}
                    />
                  );
                },
        }}
      />
      <h1 className="level-name">Level {level.level}</h1>
    </main>
  );
}

/** Behind the settings button: what the level takes, how far it is, and the ways out of it. */
function LevelMenu({
  through,
  speed,
  leaving,
  onClose,
  onLeave,
}: {
  through: Playthrough;
  speed: LevelSpeed;
  leaving: Leaving;
  onClose: () => void;
  onLeave: () => void;
}) {
  useSyncExternalStore(through.subscribe, through.changes);
  const { heat } = useSettings();
  const { story } = through;
  const level = levelOf(story);
  return (
    <SettingsDialog title={`Level ${level.level}: ${level.skill}`} onClose={onClose}>
      <div className="settings-aids level-takes" data-part="help">
        <p>{progressText(story.card, level)}</p>
        <h3>To pass</h3>
        <ul>
          {marksText(level, heat, story.broughtBack).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <h3>Help</h3>
        <ul>
          {helpText(level, story.broughtBack).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
      <div className="settings-table">
        {/* From the first rule card on, they're one tap away, on top on every phone. */}
        {level.money === 'dollars' && (
          <div className="level-takes house-rules">
            <h3>The house rules</h3>
            <ul>
              {allRules(level).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        )}
        {leaving.loses ? (
          <Careful name={leaving.name} loses={leaving.loses} onSure={onLeave} />
        ) : (
          <button type="button" className="key" onClick={onLeave}>
            {leaving.name}
          </button>
        )}
        <Careful
          name="Start this level over"
          loses="You lose your grades so far, and the bet on a hand that’s being played."
          onSure={() => through.startLevelOver()}
        />
      </div>
      <PlayerSettings level={speed} />
    </SettingsDialog>
  );
}
