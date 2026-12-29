import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent } from 'react';
import { describePanel, speakerOf } from './describe.ts';
import { useReducedMotion } from './motion.ts';
import { Picture } from './Picture.tsx';
import type { Scene } from './read.ts';
import { answer, look, next, resume, type Bookmark } from './reader.ts';
import { isUpright, TurnYourPhone } from './TurnYourPhone.tsx';
import { Fitted, useFit, Words } from './Words.tsx';
import './story.css';

/**
 * How long a new line has to be up before anything moves on from it, in milliseconds. It's longer
 * than the gap in a double tap, so the second tap never skips a line.
 */
const LINE_SETTLES = 420;
/** Replies need longer: nobody should pick one with a tap that was meant for the line before. */
const REPLIES_SETTLE = 750;

interface ScenePlayerProps {
  scene: Scene;
  /** The player's name, as `tidyName` leaves it. */
  name: string;
  /** Where to pick it up: whatever `onMove` handed out last. The beginning if left out. */
  from?: unknown;
  /** Called with every new line. Keep the bookmark to carry on from here later. */
  onMove?: (bookmark: Bookmark) => void;
  /** The scene is over, played or skipped. Which of the two makes no difference to anything. */
  onDone: () => void;
  /** Shows a way out that isn't skipping. */
  onLeave?: () => void;
  /** Null follows the computer's own setting. */
  reduceMotion?: boolean | null;
  /** On top of a page that goes on underneath, and that has a `<main>` already. */
  inside?: boolean;
}

/** Plays a scene, one line at a time. */
export function ScenePlayer({
  scene,
  name,
  from,
  onMove,
  onDone,
  onLeave,
  reduceMotion = null,
  inside = false,
}: ScenePlayerProps) {
  const Page = inside ? 'section' : 'main';
  const [now, setNow] = useState(() => resume(scene, from));
  const still = useReducedMotion(reduceMotion);
  const moment = look(scene, now);
  const { panel, line, replies } = moment;
  const speaker = line && speakerOf(line);
  const words = useFit(`${line?.say} ${name} ${replies ? 'replies' : ''}`);
  const onward = useRef<HTMLButtonElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  /** Somebody is using a keyboard, so they need to see where it is. */
  const [keys, setKeys] = useState(false);
  /** Escape has been pressed once. A second one skips the scene, and anything else doesn't. */
  const [leaving, setLeaving] = useState(false);
  /**
   * When a press may start to count, and when this one started. Null when nothing was seen to be
   * pressed: some screen readers only send the click.
   */
  const settled = useRef(0);
  const pressed = useRef<number | null>(null);

  const moved = useEffectEvent(() => onMove?.(now));
  useEffect(() => {
    settled.current = performance.now() + (replies ? REPLIES_SETTLE : LINE_SETTLES);
    // The keyboard is always somewhere sensible. On a question it's beside the replies and not on
    // one, so that a key pressed too soon picks nothing.
    (replies ? choices : onward).current?.focus({ preventScroll: true });
    moved();
  }, [now, replies]);

  /** Runs this unless the press began before the player could have seen what it was for. */
  const deliberately = (act: () => void) => {
    const began = pressed.current ?? performance.now();
    pressed.current = null;
    // Whatever is under the cover of an upright phone can't be seen either.
    if (began >= settled.current && !isUpright()) act();
  };

  const goOn = () =>
    deliberately(() => {
      if (replies) return;
      const following = next(scene, now);
      if (following) setNow(following);
      else onDone();
    });

  const reply = (index: number) => deliberately(() => setNow(answer(scene, now, index)));

  const onKeyDown = (event: KeyboardEvent) => {
    const presses = event.key === 'Enter' || event.key === ' ';
    setKeys(true);
    // Holding a key down is one press, however long it lasts, so it reads one line.
    if (event.repeat) {
      pressed.current = 0;
      return;
    }
    pressed.current = performance.now();
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    setLeaving(event.key === 'Escape');
    if (event.key === 'Escape') {
      if (leaving) onDone();
    } else if (replies && /^[1-9]$/.test(event.key)) {
      if (replies[Number(event.key) - 1]) reply(Number(event.key) - 1);
    } else if (event.key === 'ArrowRight') goOn();
    else if (replies && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      step(choices.current, event.key === 'ArrowDown' ? 1 : -1);
    } else if (presses && !(event.target as HTMLElement).closest('button')) {
      event.preventDefault();
      goOn();
    }
  };

  // Keys work wherever the keyboard is, even after a click on nothing.
  const onAnyKey = useEffectEvent((event: globalThis.KeyboardEvent) =>
    onKeyDown(event as unknown as KeyboardEvent),
  );
  useEffect(() => {
    const listen = (event: globalThis.KeyboardEvent) => onAnyKey(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  return (
    <Page
      className="story scene"
      data-motion={still ? 'reduced' : 'full'}
      data-keys={keys ? '' : undefined}
      onPointerDownCapture={() => {
        pressed.current = performance.now();
      }}
      onClick={goOn}
    >
      <h1 className="unseen">{scene.title}</h1>
      <div className="scene-picture" key={moment.shot}>
        <Picture panel={panel} doing={line?.doing} />
      </div>
      <p className="unseen" aria-live="polite">
        {describePanel(panel, line?.doing)}
      </p>

      <div className="scene-foot" data-asking={replies ? '' : undefined}>
        <div
          className="scene-said"
          data-narrator={speaker ? undefined : ''}
          aria-live="polite"
          aria-atomic="true"
        >
          {line && (
            <>
              <p className="scene-speaker" aria-hidden="true">
                {speaker}
              </p>
              <div className="scene-line" ref={words} key={`${now.panel}.${now.step}`}>
                <p>
                  {/* Heard in one breath with the line. The name above it is only for the eye. */}
                  <span className="unseen">{speaker ?? 'Narrator'}: </span>
                  <Words text={line.say} name={name} />
                </p>
              </div>
            </>
          )}
        </div>

        {replies ? (
          <div
            className="scene-replies"
            role="group"
            aria-label="What do you say?"
            ref={choices}
            tabIndex={-1}
            key={`${now.panel}.${now.step}`}
          >
            {replies.map(({ say }, index) => (
              <button
                key={index}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  reply(index);
                }}
              >
                <kbd aria-hidden="true">{index + 1}</kbd>
                <Fitted words={say + name}>
                  <Words text={say} name={name} />
                </Fitted>
              </button>
            ))}
            <p className="scene-hint" aria-hidden="true">
              Press {replies.length === 2 ? '1 or 2' : '1, 2 or 3'}
            </p>
          </div>
        ) : (
          <button
            className="scene-onward"
            type="button"
            ref={onward}
            onClick={(event) => {
              event.stopPropagation();
              goOn();
            }}
          >
            <span>Next</span>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M6,3l8,7 -8,7" />
            </svg>
            <kbd aria-hidden="true">Space</kbd>
          </button>
        )}
      </div>

      <div className="scene-ways-out" onClick={(event) => event.stopPropagation()}>
        {onLeave && (
          <button type="button" onClick={onLeave}>
            Leave
          </button>
        )}
        <button type="button" onClick={onDone}>
          {leaving ? 'Again to skip' : 'Skip scene'} <kbd aria-hidden="true">Esc</kbd>
        </button>
      </div>
      <p className="unseen" role="status">
        {leaving && 'Press Escape again to skip the scene.'}
      </p>
      <TurnYourPhone />
    </Page>
  );
}

/** Moves the keyboard to the next or the previous button in a group. */
function step(group: HTMLElement | null, by: number): void {
  const buttons = [...(group?.querySelectorAll('button') ?? [])];
  const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const to = at < 0 ? (by > 0 ? 0 : buttons.length - 1) : at + by;
  buttons[(to + buttons.length) % buttons.length]?.focus();
}
