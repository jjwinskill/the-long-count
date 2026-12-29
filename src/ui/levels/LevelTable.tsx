import { useState, useSyncExternalStore } from 'react';
import { levelOf, stakeAt } from '../../progress/story.ts';
import type { LevelPace } from '../../progress/levels.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { Seated } from '../game/Game.tsx';
import { SettingsDialog, WatchingChoice } from '../game/Settings.tsx';
import type { Playthrough } from './playthrough.ts';
import { brokeText, GOES_ON, helpText, marksText, progressText } from './words.ts';
import '../App.css';
import './levels.css';

export interface LevelTableProps {
  through: Playthrough;
  /** Instead of the level's own, for trying something out. */
  pace: LevelPace | null;
  reduceMotion: boolean | null;
  /** What's on the button that leaves the level, and what it does. */
  leaving: string;
  onLeave: () => void;
}

/** The table a level is played at. Another table, or another try, is another one of these. */
export function LevelTable({ through, pace, reduceMotion, leaving, onLeave }: LevelTableProps) {
  const { story } = through;
  const level = levelOf(story);
  const stake = stakeAt(level);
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
          next: ({ how }) => {
            if (through.isLevelOver) return { button: 'See how you did', note: null };
            const button = how === 'thrown out' ? 'Come back another night' : 'Another table';
            return { button, note: GOES_ON };
          },
          broke: (sitting) => (
            <section className="leaving" aria-labelledby="broke-title">
              <div className="leaving-words">
                <h2 id="broke-title">
                  {level.money === 'matchsticks' ? 'You’re out of matchsticks' : 'You’re broke'}
                </h2>
                {brokeText(level, stake, story.owes).map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <WayOn focus onClick={() => sitting.buyIn()}>
                  Play on
                </WayOn>
              </div>
            </section>
          ),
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
  leaving: string;
  onClose: () => void;
  onLeave: () => void;
}) {
  useSyncExternalStore(through.subscribe, through.changes);
  const [sure, setSure] = useState(false);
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
        {level.watched && (
          <WatchingChoice
            watching={story.settings.heat}
            onChange={(heat) => through.setHeat(heat)}
          />
        )}
        <button type="button" className="key" onClick={onLeave}>
          {leaving}
        </button>
        {sure ? (
          <div className="sure" role="group" aria-label="Start this level over?">
            <p>You lose your grades so far, and the bet on a hand that’s being played.</p>
            <button type="button" className="key" autoFocus onClick={() => setSure(false)}>
              No, play on
            </button>
            <button type="button" className="key" onClick={() => through.startLevelOver()}>
              Yes, start over
            </button>
          </div>
        ) : (
          <button type="button" className="key" onClick={() => setSure(true)}>
            Start this level over
          </button>
        )}
      </div>
    </SettingsDialog>
  );
}
