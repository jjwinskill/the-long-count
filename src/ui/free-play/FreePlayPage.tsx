import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import type { LevelPace } from '../../progress/levels.ts';
import {
  clearNumbers,
  noNumbers,
  placeOf,
  USUAL_TABLE,
  type TableChoice,
} from '../../progress/free-play.ts';
import type { Found, SaveSlot } from '../../progress/save.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { ABOUT, Screen } from '../levels/Screen.tsx';
import type { Arrange } from '../levels/playthrough.ts';
import { useOthers } from '../levels/use-others.ts';
import { Careful } from '../Careful.tsx';
import { PlayerSettings } from '../PlayerSettings.tsx';
import { SettingsDialog } from '../SettingsDialog.tsx';
import { settings } from '../settings.ts';
import { StorySound } from '../StorySound.tsx';
import { ToTitle } from '../to-title.ts';
import { TryAgain } from '../TryAgain.tsx';
import type { FreeTableProps } from './FreeTable.tsx';
import { NumbersTable } from './NumbersTable.tsx';
import { Setup } from './Setup.tsx';
import {
  isInHand,
  isSameTable,
  losesBet,
  pickTable,
  Visit,
  waitingAt,
  type Free,
} from './visit.ts';
import {
  ABOUT_NUMBERS,
  ABOUT_PLAYS,
  backText,
  CLEARING,
  DAMAGED,
  LEAVES_A_BET,
  PLAYED_OUT,
  NEWER,
  OVER_A_NEWER_ONE,
  summaryText,
  TABLE_NOT_KEPT,
} from './words.ts';

// The table is by far the biggest thing to fetch, and it's fetched while a table is picked.
const fetchTable = () => import('./FreeTable.tsx');
const FreeTable = lazy(() =>
  fetchTable().then(
    ({ FreeTable }) => ({ default: FreeTable }),
    () => ({ default: TableNotThere }),
  ),
);

/** What's kept of Free Play for as long as the page is open, while the player is somewhere else. */
export interface Memory {
  /** One that the browser couldn't keep. */
  unsaved: Free | null;
  /** What was picked last, whether or not anybody has sat down there. */
  picked: TableChoice | null;
}

export interface FreePlayPageProps {
  /** Where it's kept. The same one for as long as the page is open: it knows what didn't fit. */
  slot: SaveSlot<Free>;
  memory: Memory;
  onMemory: (memory: Memory) => void;
  /** Settles every shoe and every question. By chance if it's null. */
  seed: number | null;
  firstShoe: Arrange | null;
  pace: LevelPace | null;
  reduceMotion: boolean | null;
  onLeave: () => void;
}

/** Free Play from the title and back to it: picking a table, playing there, and how it's gone. */
export function FreePlayPage(props: FreePlayPageProps) {
  const { slot, memory, onMemory, seed, firstShoe, pace, reduceMotion, onLeave } = props;
  const look = () => slot.lookPast(memory.unsaved);
  const [found, setFound] = useState(look);
  const [visit, setVisit] = useState<Visit | null>(null);
  const [screen, setScreen] = useState<'setup' | 'numbers'>('setup');
  const [showsSettings, setShowsSettings] = useState(false);
  const last = found.kind === 'game' ? found.game : null;
  const choice = memory.picked ?? last?.choice ?? USUAL_TABLE;
  // Another tab may have begun a table since, or left one.
  useOthers(
    (key) => slot.isAt(key),
    () => setFound(look()),
  );
  useEffect(() => void fetchTable().catch(() => {}), []);

  const open = (free: Free) => {
    onMemory({ unsaved: null, picked: null });
    const next = new Visit(slot, free, () => settings.all, firstShoe);
    setVisit(next);
    return next;
  };
  const sitDown = () => {
    // What's there now, and not what was there when this page was opened. If that's something to be
    // asked about first, and it wasn't when the button was drawn, the page says so now.
    const now = look();
    if (losesBy(now) !== losesBy(found)) {
      setFound(now);
      return;
    }
    // Chance enters here and nowhere else.
    const chance = seed ?? Math.floor(Math.random() * 2 ** 31);
    open(pickTable(choice, chance, now.kind === 'game' ? now.game : null));
  };
  const goBack = () => {
    const now = look();
    setFound(now);
    if (now.kind === 'game') {
      const back = open(now.game);
      // What was picked in the meantime is for another table, but for the help. That goes along.
      if (memory.picked) back.setHelp(memory.picked);
      // One that they had left already is behind them. It's the next one like it, with their chips.
      back.getUp();
    }
    // It can't be read any more, or it's gone. The setup screen says so, and has a way on.
    else setVisit(null);
  };
  /** Away from the table. It's kept as it is, by this page if the browser doesn't. */
  const getUp = () => {
    const unsaved = visit?.kept === 'not kept' ? (structuredClone(visit.free) as Free) : null;
    onMemory({ unsaved, picked: null });
    setVisit(null);
    setFound(slot.lookPast(unsaved));
    setScreen('setup');
  };

  if (visit) {
    const leave = () => {
      getUp();
      onLeave();
    };
    return (
      <ToTitle value={leave}>
        <Playing
          key={visit.id}
          visit={visit}
          isAt={(key) => slot.isAt(key)}
          pace={pace}
          reduceMotion={reduceMotion}
          onTakeBack={goBack}
          onPick={getUp}
          onLeave={leave}
        />
      </ToTitle>
    );
  }
  if (screen === 'numbers') {
    return (
      <>
        <Screen
          place={placeOf(choice)}
          above="Free Play"
          title="Your results"
          reduceMotion={reduceMotion}
          next={
            <WayOn focus about={ABOUT} onClick={() => setScreen('setup')}>
              Done
            </WayOn>
          }
        >
          <NumbersTable visit={last?.visit ?? null} altogether={last?.altogether ?? noNumbers()} />
          <p>{ABOUT_NUMBERS}</p>
          <p>{ABOUT_PLAYS}</p>
          {last && (
            <Careful
              {...CLEARING}
              onSure={() => {
                const now = look();
                if (now.kind !== 'game') return;
                clearNumbers(now.game, isInHand(now.game));
                const kept = slot.take(now.game);
                onMemory({ ...memory, unsaved: kept === 'not kept' ? now.game : null });
                setFound(now);
              }}
            />
          )}
        </Screen>
        <StorySound place={placeOf(choice)} />
      </>
    );
  }
  const summaries = { nothing: null, game: null, damaged: DAMAGED, newer: NEWER };
  const isPicked = memory.picked !== null && !(last && isSameTable(memory.picked, last.choice));
  const waiting = last && waitingAt(last);
  const here = waiting && !isPicked ? backText(choice, waiting) : summaryText(choice, waiting);
  return (
    <>
      <Setup
        choice={choice}
        onChange={(picked) => onMemory({ ...memory, picked })}
        onSitDown={sitDown}
        onBack={last ? goBack : null}
        isPicked={isPicked}
        summary={last && last === memory.unsaved ? TABLE_NOT_KEPT : (summaries[found.kind] ?? here)}
        loses={losesBy(found)}
        onNumbers={() => setScreen('numbers')}
        onSettings={() => setShowsSettings(true)}
        onLeave={onLeave}
        reduceMotion={reduceMotion}
      />
      {showsSettings && (
        <SettingsDialog title="Settings" onClose={() => setShowsSettings(false)}>
          <PlayerSettings />
        </SettingsDialog>
      )}
      <StorySound place={placeOf(choice)} />
    </>
  );
}

/** What sitting down at another table would take away, or null if that's nothing. */
function losesBy(found: Found<Free>): string | null {
  if (found.kind === 'newer') return OVER_A_NEWER_ONE;
  if (found.kind !== 'game' || !isInHand(found.game)) return null;
  return losesBet(found.game) ? LEAVES_A_BET : PLAYED_OUT;
}

/** At the table, for as long as no other tab has taken it over. */
function Playing({
  visit,
  isAt,
  onTakeBack,
  ...table
}: FreeTableProps & { isAt: (key: string | null) => boolean; onTakeBack: () => void }) {
  useSyncExternalStore(visit.subscribe, visit.changes);
  useOthers(isAt, () => visit.look());
  if (visit.kept === 'taken') {
    return (
      <Screen
        place={placeOf(visit.free.choice)}
        above="Two tabs"
        title="You’re playing somewhere else"
        reduceMotion={table.reduceMotion}
        next={
          <WayOn focus about={ABOUT} onClick={onTakeBack}>
            Play here instead
          </WayOn>
        }
      >
        <p>This table is open in another tab or window. It can only be played in one at a time.</p>
      </Screen>
    );
  }
  return (
    <Suspense fallback={<main className="screen" aria-busy="true" />}>
      <FreeTable key={visit.free.tables} visit={visit} {...table} />
    </Suspense>
  );
}

/** The connection was gone just when the table was needed. */
function TableNotThere({ visit, reduceMotion }: FreeTableProps) {
  return (
    <Screen
      place={placeOf(visit.free.choice)}
      above="Free Play"
      title="The table didn’t load"
      reduceMotion={reduceMotion}
      next={<TryAgain about={ABOUT} />}
    >
      <p>Check your connection. What’s saved is right where you left it.</p>
    </Screen>
  );
}
