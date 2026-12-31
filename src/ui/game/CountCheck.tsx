import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import type { Rules } from '../../engine/rules.ts';
import type { Again, Question, Strip, Verdict } from '../../progress/count-check.ts';
import { signed } from '../../table/words.ts';
import { KeySign, useSince } from './Key.tsx';
import { NumberStrip } from './NumberStrip.tsx';
import type { Sitting, View } from './sitting.ts';
import { answerText, questionText, typedAnswer, verdictText } from './wording.ts';

interface CountCheckProps {
  sitting: Sitting;
  check: NonNullable<View['check']>;
  decks: Rules['decks'];
  /** A phone gets a strip to flick, and a desktop a box to type in. */
  typed: boolean;
  /** The settings are open, or the phone is upright, so nothing should go on by itself. */
  paused: boolean;
}

/** How long a right answer stays, in thousandths of a second. */
const LONG_ENOUGH_TO_READ = 1300;

/** Asks for the count between two hands, and goes through the cards again when it was wrong. */
export function CountCheck({ sitting, check, decks, typed, paused }: CountCheckProps) {
  const { question, strip, verdict } = check;
  const goOn = useEffectEvent(() => sitting.carryOn());
  const right = verdict?.grade.right ?? false;
  // Kept here, so that it's still there after the window has changed to the other layout.
  const [answer, setAnswer] = useState(0);

  useEffect(() => {
    if (!right || paused) return;
    const timer = setTimeout(goOn, LONG_ENOUGH_TO_READ);
    return () => clearTimeout(timer);
  }, [right, paused]);

  return (
    <section
      className={`check ${verdict ? (right ? 'check-right' : 'check-wrong') : ''}`}
      aria-labelledby="check-title"
    >
      <h2 id="check-title">{questionText(question)}</h2>
      {!verdict &&
        (typed ? (
          <TypedAnswer
            question={question}
            strip={strip}
            value={answer}
            onChange={setAnswer}
            onAnswer={(typed) => sitting.answer(typed)}
          />
        ) : (
          <FlickedAnswer
            question={question}
            strip={strip}
            value={answer}
            onChange={setAnswer}
            onAnswer={(picked) => sitting.answer(picked)}
          />
        ))}
      <div role="status" className="verdict">
        {verdict && <p>{verdictText(verdict, decks)}</p>}
      </div>
      {verdict && !right && (
        <CardsAgain verdict={verdict} paused={paused} onDone={() => sitting.carryOn()} />
      )}
      {right && (
        <WayOn focus onClick={() => sitting.carryOn()}>
          Next hand
        </WayOn>
      )}
    </section>
  );
}

/** Longer than between the two taps of a double tap, in thousandths of a second. */
const DOUBLE_TAP = 400;

/** A button that comes where another one was. The second half of a double tap isn't meant for it. */
export function WayOn({
  children,
  focus = false,
  quiet = false,
  about,
  onClick,
}: {
  children: ReactNode;
  focus?: boolean;
  /** For the one of two that most people don't want. */
  quiet?: boolean;
  /** The id of what a screen reader should say along with it, when it takes the focus. */
  about?: string;
  onClick: () => void;
}) {
  const since = useSince(true);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focus) button.current!.focus({ preventScroll: true });
  }, [focus]);
  return (
    <button
      ref={button}
      type="button"
      className={quiet ? 'key' : 'key key-gold'}
      aria-describedby={about}
      onClick={() => {
        if (performance.now() - since.current > DOUBLE_TAP) onClick();
      }}
    >
      {children}
    </button>
  );
}

export interface AnswerProps {
  question: Question;
  strip: Strip;
  value: number;
  onChange: (value: number) => void;
  onAnswer: (answer: number) => void;
}

/** For a phone: a strip of numbers, and a button that says which one it is. */
export function FlickedAnswer({ question, strip, value, onChange, onAnswer }: AnswerProps) {
  return (
    <>
      <NumberStrip question={question} strip={strip} value={value} onChange={onChange} />
      <button type="button" className="key key-gold" onClick={() => onAnswer(value)}>
        That’s it: {answerText(question, value)}
      </button>
    </>
  );
}

/** For a desktop: a box to type in. */
export function TypedAnswer({ question, strip, value, onChange, onAnswer }: AnswerProps) {
  const [text, setText] = useState(() => written(value));
  const [problem, setProblem] = useState<string | null>(null);
  const touched = useRef(value !== 0);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    box.current!.focus();
    box.current!.select();
    // A click beside the box doesn't stop anyone from typing.
    const typing = (event: KeyboardEvent) => {
      if (document.activeElement === document.body && event.key !== 'Tab') box.current!.focus();
    };
    window.addEventListener('keydown', typing);
    return () => window.removeEventListener('keydown', typing);
  }, []);
  const write = (next: string) => {
    setText(next);
    setProblem(null);
    touched.current = true;
    onChange(typedAnswer(next, strip) ?? 0);
  };
  const step = (up: number) => {
    const now = typedAnswer(text, strip) ?? 0;
    const next = Math.min(strip.high, Math.max(strip.low, now + up * strip.step));
    write(written(next));
  };
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const answer = typedAnswer(text, strip);
        // Someone who was pressing Enter for the next card hasn't answered 0. That very press can
        // end up here, because the box takes the focus while the key is still down.
        const stray = !touched.current && document.activeElement === box.current;
        if (stray) setProblem('Type your answer first. If it’s 0, type 0.');
        else if (answer === null) setProblem(howTo(question));
        else {
          onAnswer(answer);
          // In a lesson it's asked again, and the next answer takes the place of this one.
          box.current?.select();
        }
      }}
    >
      <input
        ref={box}
        type="text"
        inputMode="text"
        autoComplete="off"
        aria-label="Your answer"
        aria-describedby="check-how"
        aria-invalid={problem !== null}
        value={text}
        maxLength={6}
        // Typing 0 over the 0 that's there changes nothing, but it's an answer.
        onInput={() => (touched.current = true)}
        onChange={({ target }) => write(target.value)}
        onKeyDown={(event) => {
          const up = { ArrowUp: 1, ArrowDown: -1 }[event.key];
          if (!up) return;
          event.preventDefault();
          step(up);
        }}
      />
      <button type="submit" className="key key-gold">
        That’s it <KeySign of="Enter" />
      </button>
      <p id="check-how" className={problem ? 'problem' : ''}>
        {problem ?? howTo(question)}
      </p>
    </form>
  );
}

function written(answer: number): string {
  return String(answer).replace('-', '−');
}

function howTo(question: Question): string {
  switch (question) {
    case 'decks left':
      return 'Type whole or half decks, like 1.5. The discard tray is still there to look at.';
    case 'true count':
      return 'Type a whole number. Round down: 2.5 is 2, and −1.5 is −2.';
    case 'running count':
      return 'Type a whole number, like 3 or −2.';
  }
}

/** A long shoe goes faster, so that it never takes much more than this to see it all. */
const LONGEST = 14_000;
const EACH_CARD = 450;

/** The cards one at a time with the count beside each, or only a way on when there are none. */
function CardsAgain({
  verdict: { again, question, grade },
  paused,
  onDone,
}: {
  verdict: Verdict;
  paused: boolean;
  onDone: () => void;
}) {
  const steps = again?.steps ?? [];
  const [shown, setShown] = useState(0);
  const row = useRef<HTMLOListElement>(null);
  const done = shown >= steps.length;

  useEffect(() => {
    if (done || paused) return;
    const wait = Math.min(EACH_CARD, LONGEST / steps.length);
    const timer = setTimeout(() => setShown(shown + 1), wait);
    return () => clearTimeout(timer);
  }, [shown, done, paused, steps.length]);

  useEffect(() => {
    row.current?.scrollTo({ top: row.current.scrollHeight });
  }, [shown]);

  // The cards have the focus while they come, so that a second Enter doesn't hurry them along.
  useEffect(() => row.current?.focus({ preventScroll: true }), []);

  return (
    <>
      {again && (
        <ol className="again" ref={row} tabIndex={0} aria-label="The cards again">
          <Start again={again} />
          {steps.slice(0, shown).map(({ card, value, running }, index) => (
            <li key={index} className={index === steps.length - 1 ? 'again-last' : ''}>
              <span className={/[♥♦]/.test(card.suit) ? 'again-card red' : 'again-card'}>
                {card.rank}
                <i>{card.suit}</i>
              </span>
              <span className={`again-value value${value}`}>{signed(value)}</span>
              <b>{signed(running)}</b>
            </li>
          ))}
        </ol>
      )}
      <WayOn
        key={done ? 'on' : 'all'}
        focus={done}
        onClick={() => (done ? onDone() : setShown(steps.length))}
      >
        {done ? 'Next hand' : 'Show them all'}
      </WayOn>
      {again && (
        <p className="again-said">
          {question === 'running count'
            ? `You said ${answerText(question, grade.answer)}. Each number is the count after that card.`
            : 'Each number is the running count after that card.'}
        </p>
      )}
    </>
  );
}

function Start({ again: { from, steps } }: { again: Again }) {
  if (steps.length === 0) return null;
  return (
    <li className="again-start">
      <span>From</span>
      <b>{signed(from)}</b>
    </li>
  );
}
