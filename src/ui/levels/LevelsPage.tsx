import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { FREE_PLAY_UPGRADES } from '../../progress/free-play.ts';
import type { BestTime } from '../../progress/best-time.ts';
import { LAST_NIGHT } from '../../progress/levels.ts';
import { SaveSlot, type Found, type Kept } from '../../progress/save.ts';
import {
  FIRST_IN_RENO,
  isWaiting,
  levelOf,
  newStory,
  storyFromReno,
} from '../../progress/story.ts';
import { look, resume } from '../../story/reader.ts';
import { ScenePlayer } from '../../story/ScenePlayer.tsx';
import { SCENES } from '../../story/scenes.ts';
import { NameScreen } from '../../story/NameScreen.tsx';
import { Title } from '../../story/Title.tsx';
import { amountText } from '../../table/words.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { bestTime, trialTime, useBestTime } from '../best-time.ts';
import type { DeckPageProps } from '../deck/DeckPage.tsx';
import { shortTime } from '../deck/words.ts';
import type { FreePlayPageProps, Memory } from '../free-play/FreePlayPage.tsx';
import type { Free } from '../free-play/visit.ts';
import { PlayerSettings } from '../PlayerSettings.tsx';
import { settings, storage, useSettings } from '../settings.ts';
import { SettingsDialog } from '../SettingsDialog.tsx';
import { StorySound } from '../StorySound.tsx';
import { ToTitle } from '../to-title.ts';
import { TryAgain } from '../TryAgain.tsx';
import type { Asked } from './address.ts';
import { BeforeLevel } from './BeforeLevel.tsx';
import type { BeginInRenoProps } from './BeginInReno.tsx';
import { ComingNext } from './ComingNext.tsx';
import type { LessonsPageProps } from './LessonsPage.tsx';
import type { LevelTableProps } from './LevelTable.tsx';
import { Montage } from './Montage.tsx';
import { NoTable } from './NoTable.tsx';
import { partsFor, type Part } from './parts.ts';
import { cashIn, Playthrough, type Game, type SavedSeat } from './playthrough.ts';
import { ReportCard } from './ReportCard.tsx';
import { ABOUT, Screen } from './Screen.tsx';
import { useOthers } from './use-others.ts';
import { FREE_PLAY_NOT_SAVED, NOT_SAVED, startOverText } from './words.ts';

// The table is by far the biggest thing to fetch, and nobody needs it before they sit down.
const LevelTable = lazy(() =>
  import('./LevelTable.tsx').then(
    ({ LevelTable }) => ({ default: LevelTable }),
    () => ({ default: LevelNotThere }),
  ),
);

const LessonPage = lazy(() =>
  import('../lessons/LessonPage.tsx').then(
    ({ LessonPage }) => ({ default: LessonPage }),
    () => ({ default: NoTable }),
  ),
);

// Neither of these is needed to begin the Story, so the title doesn't wait for them.
const FreePlayPage = lazy(() =>
  import('../free-play/FreePlayPage.tsx').then(
    ({ FreePlayPage }) => ({ default: FreePlayPage }),
    () => ({
      default: ({ reduceMotion }: FreePlayPageProps) => <NotThere reduceMotion={reduceMotion} />,
    }),
  ),
);

const LessonsPage = lazy(() =>
  import('./LessonsPage.tsx').then(
    ({ LessonsPage }) => ({ default: LessonsPage }),
    () => ({
      default: ({ reduceMotion }: LessonsPageProps) => <NotThere reduceMotion={reduceMotion} />,
    }),
  ),
);

const BeginInReno = lazy(() =>
  import('./BeginInReno.tsx').then(
    ({ BeginInReno }) => ({ default: BeginInReno }),
    () => ({
      default: ({ reduceMotion }: BeginInRenoProps) => <NotThere reduceMotion={reduceMotion} />,
    }),
  ),
);

const DeckPage = lazy(() =>
  import('../deck/DeckPage.tsx').then(
    ({ DeckPage }) => ({ default: DeckPage }),
    () => ({
      default: ({ reduceMotion }: DeckPageProps) => <NotThere reduceMotion={reduceMotion} />,
    }),
  ),
);

function LevelNotThere({ through, reduceMotion }: LevelTableProps) {
  return <NoTable level={through.story.level} reduceMotion={reduceMotion} />;
}

/** The connection was gone just when something from the title was needed. */
function NotThere({ reduceMotion }: { reduceMotion: boolean | null }) {
  return (
    <Screen
      place="kitchen"
      above="The Long Count"
      title="This didn’t load"
      reduceMotion={reduceMotion}
      next={<TryAgain about={ABOUT} />}
    >
      <p>Check your connection. What’s saved is right where you left it.</p>
    </Screen>
  );
}

/**
 * Before there were settings for the whole game, a game kept its own word on the pit boss. Whoever
 * had switched them off back then doesn't have to do it again.
 */
function takeOverHeat(found: Found<Game>): void {
  const off = found.kind === 'game' && !found.game.settings.heat;
  if (off && !settings.has('heat')) settings.set({ heat: false });
}

/** Whether there's a game that a new one would take the place of, readable by this page or not. */
const isThere = ({ kind }: Found<Game>) => kind === 'game' || kind === 'newer';

/** For whoever tries out a level: there's nobody to ask for a name. */
const NOBODY = 'You';

/** A word that no other page has, so that a game knows whose it is. */
const me = Math.random().toString(36).slice(2);

/** The whole game: the title, then level after level. */
export function LevelsPage({ asked }: { asked: Asked }) {
  const [slot] = useState(() => {
    const made = new SaveSlot<Game>(storage(), asked.from === null ? 'game' : 'trial', me);
    takeOverHeat(made.look());
    return made;
  });
  const own = useSettings();
  /** What the address asks for comes first, because that's for trying something out. */
  const reduceMotion = asked.reduceMotion ?? own.reduceMotion;
  const [freeSlot] = useState(
    () => new SaveSlot<Free>(storage(), 'free-play', me, FREE_PLAY_UPGRADES),
  );
  const [freePlay, setFreePlay] = useState<Memory>({ unsaved: null, picked: null });
  /** A game that couldn't be saved, for as long as this page is open. */
  const [unsaved, setUnsaved] = useState<Game | null>(null);
  const look = () => slot.lookPast(unsaved);
  // Chance enters here and nowhere else: the seed settles every shoe and every question.
  const drawSeed = () => asked.seed ?? Math.floor(Math.random() * 2 ** 31);
  /** With a seed in the address it's always the same decks, and still each one is another. */
  const decks = useRef(0);
  const deckSeed = () => drawSeed() + (decks.current += 1);
  /** Whoever tries something out by the address knows what's coming, so it's none of their own times. */
  const time = asked.from === null && asked.seed === null ? bestTime : trialTime;
  const play = (story: Game) => new Playthrough(slot, story, asked.firstShoe, () => settings.all);
  const begin = (name: string) =>
    play(newStory<SavedSeat>({ name, seed: drawSeed() }, asked.from ?? 1));
  const carryOn = () => {
    const found = look();
    return found.kind === 'game' ? play(found.game) : null;
  };
  const [through, setThrough] = useState<Playthrough | null>(() => {
    if (asked.from === null) return null;
    // Trying out a level goes on where it was left, unless it's another level this time.
    const found = slot.look();
    if (found.kind === 'newer') return null;
    const same = found.kind === 'game' && found.game.from === asked.from;
    return same ? carryOn() : begin(NOBODY);
  });
  /** A game that somebody has just begun by passing the test for Reno. */
  const fromReno = useRef<Playthrough | null>(null);
  /** Where a page without a game begins. */
  const [opensAt, setOpensAt] = useState<'title' | 'free play'>(
    asked.freePlay ? 'free play' : 'title',
  );
  /** Back to the title, or on to Free Play. Somebody who's trying out a level begins it again. */
  const leave = (to: 'title' | 'free play' = 'title') => {
    setOpensAt(to);
    setUnsaved(through?.kept === 'not kept' ? structuredClone(through.story) : null);
    // One from a newer version is never written over without asking.
    const isNewer = slot.look().kind === 'newer';
    setThrough(asked.from === null || isNewer ? null : begin(NOBODY));
  };

  if (!through) {
    return (
      <Beginning
        asked={asked}
        opensAt={opensAt}
        freeSlot={freeSlot}
        freePlay={freePlay}
        onFreePlay={setFreePlay}
        look={look}
        isAt={(key) => slot.isAt(key) || freeSlot.isAt(key)}
        unsaved={unsaved}
        reduceMotion={reduceMotion}
        onCarryOn={() => {
          setUnsaved(null);
          setThrough(carryOn());
        }}
        onName={(name) => {
          setUnsaved(null);
          setThrough(begin(name));
        }}
        drawSeed={drawSeed}
        deckSeed={deckSeed}
        time={time}
        onReno={(name) => {
          // Asked for at the very last moment: another tab may have begun one during the test.
          if (isThere(look())) return null;
          const made = play(storyFromReno<SavedSeat>({ name, seed: drawSeed() }));
          // Whoever goes back to the title first finds it there, saved or not.
          if (made.kept === 'not kept') setUnsaved(structuredClone(made.story));
          fromReno.current = made;
          return made.kept;
        }}
        onGoOnInReno={() => {
          setUnsaved(null);
          setThrough(fromReno.current);
        }}
      />
    );
  }
  return (
    // Somebody who's trying out a level has no title to go to.
    <ToTitle value={asked.from === null ? () => leave() : null}>
      <Playing
        // Another game, or the same one after somebody else has played it, starts everything again.
        key={through.id}
        through={through}
        asked={{ ...asked, reduceMotion }}
        isAt={(key) => slot.isAt(key)}
        deckSeed={deckSeed}
        time={time}
        onTakeBack={() => {
          const back = carryOn();
          if (back) setThrough(back);
          else leave();
        }}
        onLeave={() => leave()}
        onFreePlay={() => leave('free play')}
      />
    </ToTitle>
  );
}

/** Before a game: the title, a last question before an old one is gone, and the name. */
function Beginning({
  asked,
  opensAt,
  freeSlot,
  freePlay,
  onFreePlay,
  look,
  isAt,
  unsaved,
  reduceMotion,
  onCarryOn,
  onName,
  drawSeed,
  deckSeed,
  time,
  onReno,
  onGoOnInReno,
}: {
  asked: Asked;
  opensAt: 'title' | 'free play';
  freeSlot: SaveSlot<Free>;
  /** What's kept of Free Play while the player is somewhere else. */
  freePlay: Memory;
  onFreePlay: (memory: Memory) => void;
  look: () => Found<Game>;
  isAt: (key: string | null) => boolean;
  /** The game that would be gone after closing the page, unless somebody has played on elsewhere. */
  unsaved: Game | null;
  reduceMotion: boolean | null;
  onCarryOn: () => void;
  onName: (name: string) => void;
  drawSeed: () => number;
  /** Settles one deck against the clock. */
  deckSeed: () => number;
  time: BestTime;
  /** Begins in Reno and says what came of saving it, or null if there's a game. */
  onReno: (name: string) => Kept | null;
  onGoOnInReno: () => void;
}) {
  const [found, setFound] = useState(look);
  const [screen, setScreen] = useState<
    'title' | 'sure' | 'name' | 'free play' | 'lessons' | 'reno' | 'deck'
  >(opensAt);
  const best = useBestTime(time);
  const [showsSettings, setShowsSettings] = useState(false);
  const [typed, setTyped] = useState('');
  /** The game that the player has agreed to lose. */
  const agreed = useRef<string | null>(null);
  // There may be a game now that wasn't there when this page was opened, or a later one.
  useOthers(isAt, () => setFound(look()));

  /** Nothing is ever written over that the player hasn't been asked about. */
  const startOver = (next: () => void) => {
    const now = look();
    setFound(now);
    if (isThere(now) && agreed.current !== JSON.stringify(now)) setScreen('sure');
    else next();
  };
  const toTheTitle = () => {
    setFound(look());
    setScreen('title');
  };
  if (screen === 'free play') {
    return (
      <ToTitle value={toTheTitle}>
        <Suspense fallback={<main className="screen" aria-busy="true" />}>
          <FreePlayPage
            slot={freeSlot}
            memory={freePlay}
            onMemory={onFreePlay}
            seed={asked.seed}
            firstShoe={asked.firstShoe}
            pace={asked.pace}
            reduceMotion={reduceMotion}
            onLeave={toTheTitle}
          />
        </Suspense>
      </ToTitle>
    );
  }
  if (screen === 'lessons' && found.kind === 'game') {
    return (
      <ToTitle value={toTheTitle}>
        <Suspense fallback={<main className="screen" aria-busy="true" />}>
          <LessonsPage reached={found.game.level} reduceMotion={reduceMotion} onDone={toTheTitle} />
        </Suspense>
      </ToTitle>
    );
  }
  if (screen === 'deck') {
    return (
      <ToTitle value={toTheTitle}>
        <Suspense fallback={<main className="screen" aria-busy="true" />}>
          <DeckPage
            drawSeed={deckSeed}
            time={time}
            reduceMotion={reduceMotion}
            inStory={false}
            onDone={toTheTitle}
          />
        </Suspense>
      </ToTitle>
    );
  }
  if (screen === 'reno') {
    return (
      <ToTitle value={toTheTitle}>
        <Suspense fallback={<main className="screen" aria-busy="true" />}>
          <BeginInReno
            drawSeed={drawSeed}
            reduceMotion={reduceMotion}
            onBegin={onReno}
            onGoOn={onGoOnInReno}
            onLeave={toTheTitle}
          />
        </Suspense>
      </ToTitle>
    );
  }
  if (screen === 'name') {
    return (
      <>
        <NameScreen
          name={typed}
          // Until there's a name, nothing has changed, and nobody should have to guess that.
          back={{
            name: isThere(found) ? 'Keep my game' : 'To the title',
            onBack: () => {
              agreed.current = null;
              toTheTitle();
            },
          }}
          reduceMotion={reduceMotion}
          onName={(name) => {
            setTyped(name);
            startOver(() => onName(name));
          }}
        />
        <StorySound place="kitchen" />
      </>
    );
  }
  if (screen === 'sure') {
    return (
      <>
        <Screen
          place="kitchen"
          above="Start over"
          title="From the very beginning?"
          reduceMotion={reduceMotion}
          next={
            <>
              <button
                type="button"
                className="key"
                onClick={() => {
                  agreed.current = JSON.stringify(found);
                  setScreen('name');
                }}
              >
                Start over
              </button>
              <WayOn focus about={ABOUT} onClick={() => setScreen('title')}>
                Keep my game
              </WayOn>
            </>
          }
        >
          <p>
            {found.kind === 'game'
              ? startOverText(
                  found.game.level,
                  cashIn(found.game),
                  found.game.owes,
                  // Once the next level has begun, whether or not its page has been read.
                  isWaiting({ ...found.game, step: 'lesson' }, asked.finished),
                )
              : 'There’s a game here that this page can’t read. A new one takes its place.'}
          </p>
        </Screen>
        <StorySound place="kitchen" />
      </>
    );
  }
  const free = freeSlot.lookPast(freePlay.unsaved);
  const isIt = <One,>(there: Found<One>, one: One | null) =>
    one !== null && there.kind === 'game' && there.game === one;
  // One of them is enough: it's the same browser, and there's little room here.
  const notKept = isIt(found, unsaved)
    ? NOT_SAVED
    : isIt(free, freePlay.unsaved)
      ? FREE_PLAY_NOT_SAVED
      : null;
  return (
    <>
      <Title
        reduceMotion={reduceMotion}
        onBegin={() => startOver(() => setScreen('name'))}
        onFreePlay={() => setScreen('free play')}
        deck={{ best: best === null ? null : shortTime(best), onDeck: () => setScreen('deck') }}
        onSettings={() => setShowsSettings(true)}
        // Going there and back would lose whatever only this page has.
        about={{ address: '?about', beside: notKept !== null || !time.isKept }}
        {...(found.kind === 'game' && { onLessons: () => setScreen('lessons') })}
        // Only for whoever has no game, and only once Reno is there.
        {...(!isThere(found) &&
          asked.finished >= FIRST_IN_RENO && {
            onReno: () => {
              const now = look();
              setFound(now);
              if (!isThere(now)) setScreen('reno');
            },
          })}
        {...(found.kind === 'game' && {
          carryOn: {
            name: found.game.name,
            onCarryOn: () => {
              const now = look();
              setFound(now);
              if (now.kind === 'game') onCarryOn();
            },
          },
        })}
      >
        {notKept && (
          <p className="title-note" role="status">
            {notKept}
          </p>
        )}
        {found.kind === 'damaged' && (
          <p className="title-note" role="status">
            Your saved game was damaged and can’t be read. You’ll have to begin again.
          </p>
        )}
        {found.kind === 'newer' && (
          <p className="title-note" role="status">
            Your game was saved by a newer version of this page. Reload the page to carry on.
          </p>
        )}
      </Title>
      {showsSettings && (
        <SettingsDialog title="Settings" onClose={() => setShowsSettings(false)}>
          <PlayerSettings />
        </SettingsDialog>
      )}
      <StorySound place="kitchen" />
    </>
  );
}

function Playing({
  through,
  asked,
  isAt,
  deckSeed,
  time,
  onTakeBack,
  onLeave,
  onFreePlay,
}: {
  through: Playthrough;
  asked: Asked;
  deckSeed: () => number;
  time: BestTime;
  isAt: (key: string | null) => boolean;
  onTakeBack: () => void;
  /** To the title, or to the beginning for somebody who's only trying out a level. */
  onLeave: () => void;
  onFreePlay: () => void;
}) {
  useSyncExternalStore(through.subscribe, through.changes);
  useOthers(isAt, () => through.look());

  const { heat } = useSettings();
  const { story, kept } = through;
  const { reduceMotion } = asked;
  const { place } = levelOf(story);
  const note = kept === 'not kept' && <NotKept />;
  const common = { story, reduceMotion, note, onNext: () => through.goOn() };
  if (kept === 'taken') {
    return (
      <Screen
        place={place}
        above="Two tabs"
        title="You’re playing somewhere else"
        reduceMotion={reduceMotion}
        next={
          <WayOn focus about={ABOUT} onClick={onTakeBack}>
            Play here instead
          </WayOn>
        }
      >
        <p>This game is open in another tab or window. It can only be played in one at a time.</p>
      </Screen>
    );
  }
  if (isWaiting(story, asked.finished)) {
    return (
      <>
        <ComingNext
          story={story}
          finished={asked.finished}
          kept={kept}
          note={note}
          reduceMotion={reduceMotion}
          onFreePlay={onFreePlay}
          onLeave={onLeave}
        />
        <StorySound place="road" />
      </>
    );
  }
  if (story.step === 'table') {
    return (
      <Suspense fallback={<main className="screen" aria-busy="true" />}>
        <LevelTable
          key={`${story.level} ${story.tables}`}
          through={through}
          pace={asked.pace}
          reduceMotion={reduceMotion}
          leaving={
            asked.from === null
              ? { name: 'Leave, and carry on later', loses: null }
              : {
                  name: `Begin again at level ${asked.from}`,
                  loses: 'You lose everything since then.',
                }
          }
          onLeave={onLeave}
        />
      </Suspense>
    );
  }

  const parts = partsFor(story, asked, heat);
  const part = parts[story.at.part];
  if (part) return <OnePart key={story.at.part} {...{ part, through, asked, deckSeed, time }} />;
  return (
    <>
      {story.step === 'lesson' && <BeforeLevel {...common} />}
      {story.step === 'report card' && <ReportCard {...common} />}
      {story.step === 'montage' && (
        <Montage {...common} isLast={isWaiting({ ...story, step: 'lesson' }, asked.finished)} />
      )}
      {story.step === 'the end for now' && (
        <Screen
          place={LAST_NIGHT.place}
          above="Calloway’s"
          title="That’s all for now"
          reduceMotion={reduceMotion}
          note={note}
          next={
            <WayOn focus about={ABOUT} onClick={onLeave}>
              {asked.from === null ? 'Back to the title' : 'From the top'}
            </WayOn>
          }
        >
          <p>You’ve passed every level there is. The last night isn’t built yet.</p>
          <p>
            You have {amountText(story.cash)}
            {story.owes > 0 && `, and you owe Earl ${amountText(story.owes)}`}.
          </p>
        </Screen>
      )}
      <StorySound place={place} />
    </>
  );
}

function NotKept() {
  return (
    <p className="not-kept" role="status">
      {NOT_SAVED}
    </p>
  );
}

/** While somebody watches a scene there's time to fetch what comes after it. */
function FetchTheTable() {
  // Without a connection it isn't there now, and then whoever needs it says so.
  useEffect(() => void import('../lessons/LessonPage.tsx').catch(() => {}), []);
  return null;
}

function OnePart({
  part,
  through,
  asked,
  deckSeed,
  time,
}: {
  part: Part;
  through: Playthrough;
  asked: Asked;
  deckSeed: () => number;
  time: BestTime;
}) {
  const { story } = through;
  const { reduceMotion } = asked;
  const [from] = useState(story.at.bookmark);
  const onMove = (bookmark: unknown) => through.setPlace(story.at.part, bookmark);
  const onDone = (known?: readonly string[]) => through.finishPart(story.at.part, known);
  if (!('scene' in part)) {
    const { triesBefore, level } = story;
    const onSkipLevel = () => through.skipLevel();
    const props = { level, bookmark: from, onMove, onDone, onSkipLevel, triesBefore, reduceMotion };
    return (
      <Suspense fallback={<main className="screen" aria-busy="true" />}>
        {'lesson' in part ? (
          <LessonPage {...props} lesson={part.lesson} />
        ) : (
          <part.screen {...props} drawSeed={deckSeed} time={time} />
        )}
      </Suspense>
    );
  }
  const scene = SCENES.get(part.scene);
  if (!scene) throw new Error(`There’s no scene called ${part.scene}.`);
  return (
    <>
      <FetchTheTable />
      <ScenePlayer
        scene={scene}
        name={story.name}
        reduceMotion={reduceMotion}
        from={from}
        onMove={onMove}
        onDone={() => onDone()}
      />
      <StorySound place={look(scene, resume(scene, story.at.bookmark)).panel.place} />
    </>
  );
}
