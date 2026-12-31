import { useState } from 'react';
import { NameScreen } from '../../story/NameScreen.tsx';
import { WayOn } from '../game/CountCheck.tsx';
import { RenoTestPage } from '../lessons/LessonPage.tsx';
import { StorySound } from '../StorySound.tsx';
import { ABOUT, Lines, Screen } from './Screen.tsx';
import { IS_A_GAME_NOW, NOT_YET_RENO, RENO_BRINGS, RENO_FOR, RENO_TAKES } from './words.ts';

export interface BeginInRenoProps {
  /** Settles the decks of the first try. Every other one has others. */
  seed: number;
  reduceMotion: boolean | null;
  /**
   * Begins the game, for somebody who has passed. False if there's one by now that wasn't there
   * before: then nothing has been begun, because it would have taken that one's place.
   */
  onBegin: (name: string) => boolean;
  onLeave: () => void;
}

/**
 * For somebody who has played Hot Springs and has no saved game any more: what beginning in Reno is,
 * their name, and the test. The name comes first, so that whoever passes has a game at once, and
 * closing the page can't take it away again.
 */
export function BeginInReno({ seed, reduceMotion, onBegin, onLeave }: BeginInRenoProps) {
  const [screen, setScreen] = useState<'offer' | 'name' | 'test' | 'failed' | 'taken'>('offer');
  const [name, setName] = useState('');
  const [tries, setTries] = useState(0);
  if (screen === 'test') {
    return (
      <RenoTestPage
        key={tries}
        seed={seed + tries}
        reduceMotion={reduceMotion}
        onPass={() => {
          if (!onBegin(name)) setScreen('taken');
        }}
        onFail={() => {
          setTries(tries + 1);
          setScreen('failed');
        }}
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
            setScreen('test');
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
              <WayOn focus about={ABOUT} onClick={() => setScreen('test')}>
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
      <StorySound place={screen === 'name' ? 'kitchen' : 'reno'} />
    </>
  );
}
