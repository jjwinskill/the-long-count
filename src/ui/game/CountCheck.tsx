import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { Rules } from '../../engine/rules.ts';
import type { Again, Question, Verdict } from '../../progress/count-check.ts';
import { signed } from '../../table/words.ts';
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
  const title = useRef<HTMLHeadingElement>(null);
  const goOn = useEffectEvent(() => sitting.carryOn());
  const right = verdict?.grade.right ?? false;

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
      <h2 id="check-title" ref={title}>
        {questionText(question)}
      </h2>
      {!verdict &&
        (typed ? (
          <TypedAnswer check={check} onAnswer={(answer) => sitting.answer(answer)} />
        ) : (
          <FlickedAnswer
            question={question}
            strip={strip}
            onAnswer={(answer) => sitting.answer(answer)}
          />
        ))}
      <div role="status" className="verdict">
        {verdict && <p>{verdictText(verdict, decks)}</p>}
      </div>
      {verdict && !right && (
        <CardsAgain verdict={verdict} paused={paused} onDone={() => sitting.carryOn()} />
      )}
      {right && (
        <button type="button" className="key key-gold" autoFocus onClick={() => sitting.carryOn()}>
          Next hand
        </button>
      )}
    </section>
  );
}

type Asked = Pick<NonNullable<View['check']>, 'question' | 'strip'>;

function FlickedAnswer({
  question,
  strip,
  onAnswer,
}: Asked & { onAnswer: (answer: number) => void }) {
  const [value, setValue] = useState(0);
  return (
    <>
      <NumberStrip question={question} strip={strip} value={value} onChange={setValue} />
      <button type="button" className="key key-gold" onClick={() => onAnswer(value)}>
        That’s it: {answerText(question, value)}
      </button>
    </>
  );
}

function TypedAnswer({
  check: { question, strip },
  onAnswer,
}: {
  check: Asked;
  onAnswer: (answer: number) => void;
}) {
  const [text, setText] = useState('0');
  const [problem, setProblem] = useState<string | null>(null);
  const touched = useRef(false);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    box.current!.focus();
    box.current!.select();
  }, []);
  const step = (up: number) => {
    const now = typedAnswer(text, strip) ?? 0;
    const next = Math.min(strip.high, Math.max(strip.low, now + up * strip.step));
    setText(String(next).replace('-', '−'));
    setProblem(null);
    touched.current = true;
  };
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const answer = typedAnswer(text, strip);
        if (answer === null) setProblem(howTo(question));
        else onAnswer(answer);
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
        onChange={({ target }) => {
          setText(target.value);
          setProblem(null);
          touched.current = true;
        }}
        onKeyDown={(event) => {
          // Someone who was pressing Enter for the next card hasn't answered 0.
          if (event.key === 'Enter' && !touched.current) {
            event.preventDefault();
            setProblem('Type your answer first. If it’s 0, type 0.');
          }
          const up = { ArrowUp: 1, ArrowDown: -1 }[event.key];
          if (!up) return;
          event.preventDefault();
          step(up);
        }}
      />
      <button type="submit" className="key key-gold">
        That’s it <kbd aria-hidden="true">⏎</kbd>
      </button>
      <p id="check-how" className={problem ? 'problem' : ''}>
        {problem ?? howTo(question)}
      </p>
    </form>
  );
}

function howTo(question: Question): string {
  return question === 'decks left'
    ? 'Type whole or half decks, like 1.5. The discard tray is still there to look at.'
    : 'Type a whole number, like 3 or −2.';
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
      <button
        type="button"
        className="key key-gold"
        autoFocus
        onClick={() => (done ? onDone() : setShown(steps.length))}
      >
        {done ? 'Next hand' : 'Show them all'}
      </button>
      {again && question === 'running count' && (
        <p className="again-said">
          You said {answerText(question, grade.answer)}. Each number is the count after that card.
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
