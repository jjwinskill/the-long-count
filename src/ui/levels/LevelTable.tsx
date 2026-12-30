import { useState, useSyncExternalStore } from 'react';
import { levelOf, stakeAt } from '../../progress/story.ts';
import type { LevelPace } from '../../progress/levels.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { Seated } from '../game/Game.tsx';
import { SettingsDialog, WatchingChoice } from '../game/Settings.tsx';
import type { Playthrough } from './playthrough.ts';
import { amountText } from '../../table/words.ts';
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
  return (
    <main className="app">
      <Seated
        options={{ ...level, cash: stake, boss: through.boss }}
        place={level.place}
        pace={pace ?? level.pace}
        reduceMotion={reduceMotion}
        onOpen={(screen) => through.sitAt(screen)}
        onAgain={() => through.getUp()}
        menu={(close) => <LevelMenu {...{ through, leaving, onLeave }} onClose={close} />}
        level={{
          warning: through.kept === 'not kept' ? NOT_SAVED : isNews ? loan.text : null,
          next: ({ how }) => {
            const { isLevelOver, lost } = through.leaving;
            if (isLevelOver) return { button: 'See how you did', note: null };
            const button = how === 'thrown out' ? 'Come back another night' : 'Another table';
            return { button, note: goesOnText(lost) };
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
  leaving,
  onClose,
  onLeave,
}: {
  through: Playthrough;
  leaving: Leaving;
  onClose: () => void;
  onLeave: () => void;
}) {
  useSyncExternalStore(through.subscribe, through.changes);
  const { story } = through;
  const level = levelOf(story);
  return (
    <SettingsDialog title={`Level ${level.level}: ${level.skill}`} onClose={onClose}>
      <div className="settings-aids level-takes">
        <p>{progressText(story.card, level)}</p>
        <h3>To pass</h3>
        <ul>
          {marksText(level).map((line) => (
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
        {level.watched && (
          <WatchingChoice
            watching={story.settings.heat}
            onChange={(heat) => through.setHeat(heat)}
          />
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
    </SettingsDialog>
  );
}

/** A button that asks before it does anything. */
function Careful({ name, loses, onSure }: { name: string; loses: string; onSure: () => void }) {
  const [asks, setAsks] = useState(false);
  if (!asks) {
    return (
      <button type="button" className="key" onClick={() => setAsks(true)}>
        {name}
      </button>
    );
  }
  return (
    <div className="sure" role="group" aria-label={`${name}?`}>
      <p>{loses}</p>
      <button type="button" className="key" autoFocus onClick={() => setAsks(false)}>
        No, play on
      </button>
      <button type="button" className="key" onClick={onSure}>
        Yes, start over
      </button>
    </div>
  );
}
