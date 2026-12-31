import { useRef, useState } from 'react';
import type { Kept } from '../../progress/save.ts';
import { NameScreen } from '../../story/NameScreen.tsx';
import { WayOn } from '../game/CountCheck.tsx';
import { RenoTestPage } from '../lessons/LessonPage.tsx';
import { StorySound } from '../StorySound.tsx';
import { ABOUT, Lines, Screen } from './Screen.tsx';
import {
  IS_A_GAME_NOW,
  NOT_SAVED,
  NOT_YET_RENO,
  RENO_BRINGS,
  RENO_FOR,
  RENO_TAKES,
} from './words.ts';

export interface BeginInRenoProps {
  /** Settles the decks. Asked for anew before every try, or somebody could write the last ones down. */
  drawSeed: () => number;
  reduceMotion: boolean | null;
  /**
   * Begins the game, for somebody who has passed, and says what came of saving it. Null if there's one
   * by now that wasn't there before: then nothing has been begun, because it would have taken that
   * one's place.
   */
  onBegin: (name: string) => Kept | null;
  /** Into the game that has been begun. */
  onGoOn: () => void;
  onLeave: () => void;
}

/**
 * For somebody who has played Hot Springs and has no saved game any more: what beginning in Reno is,
 * their name, and the test. The name comes first, so that whoever passes has a game at that very
 * moment, and closing the page can't take it away again.
 */
export function BeginInReno({
  drawSeed,
  reduceMotion,
  onBegin,
  onGoOn,
  onLeave,
}: BeginInRenoProps) {
  const [screen, setScreen] = useState<'offer' | 'name' | 'test' | 'failed' | 'taken' | 'not kept'>(
    'offer',
  );
  const [name, setName] = useState('');
  const [tried, setTried] = useState({ times: 0, seed: 0 });
  const begun = useRef<Kept | null>(null);
  const toTheTest = () => {
    // With a seed in the address it's always the same one, and then each try still has its own decks.
    setTried({ times: tried.times + 1, seed: drawSeed() + tried.times });
    setScreen('test');
  };
  if (screen === 'test') {
    return (
      <RenoTestPage
        key={tried.times}
        seed={tried.seed}
        reduceMotion={reduceMotion}
        onPassed={() => {
          begun.current = onBegin(name);
        }}
        onPass={() => {
          if (begun.current === 'kept') onGoOn();
          else setScreen(begun.current === null ? 'taken' : 'not kept');
        }}
        onFail={() => setScreen('failed')}
        onLeave={onLeave}
      />
    );
  }
  const toTheTitle = (
    <WayOn quiet onClick={onLeave}>
      To the title
    </WayOn>
  );
  return (
    <>
      {screen === 'offer' && (
        <Screen
          place="reno"
          above="Been to Hot Springs?"
          title="Begin in Reno"
          reduceMotion={reduceMotion}
          next={
            <>
              {toTheTitle}
              <WayOn focus about={ABOUT} onClick={() => setScreen('name')}>
                Take the test
              </WayOn>
            </>
          }
        >
          <Lines title="Who it’s for" lines={RENO_FOR} />
          <Lines title="The test" lines={RENO_TAKES} />
          <Lines title="What you bring" lines={RENO_BRINGS} />
        </Screen>
      )}
      {screen === 'name' && (
        <NameScreen
          name={name}
          back={{ name: 'To the title', onBack: onLeave }}
          reduceMotion={reduceMotion}
          onName={(typed) => {
            setName(typed);
            toTheTest();
          }}
        />
      )}
      {screen === 'failed' && (
        <Screen
          place="reno"
          above="Begin in Reno"
          title="Not yet"
          reduceMotion={reduceMotion}
          next={
            <>
              {toTheTitle}
              <WayOn focus about={ABOUT} onClick={toTheTest}>
                Try again
              </WayOn>
            </>
          }
        >
          {NOT_YET_RENO.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </Screen>
      )}
      {screen === 'taken' && (
        <Screen
          place="reno"
          above="Two tabs"
          title="There’s a game here already"
          reduceMotion={reduceMotion}
          next={
            <WayOn focus about={ABOUT} onClick={onLeave}>
              To the title
            </WayOn>
          }
        >
          {IS_A_GAME_NOW.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </Screen>
      )}
      {screen === 'not kept' && (
        <Screen
          place="reno"
          above="Begin in Reno"
          title="You passed"
          reduceMotion={reduceMotion}
          next={
            <WayOn focus about={ABOUT} onClick={onGoOn}>
              On to Reno
            </WayOn>
          }
        >
          <p role="status">{NOT_SAVED}</p>
        </Screen>
      )}
      <StorySound place={screen === 'name' ? 'kitchen' : 'reno'} />
    </>
  );
}
