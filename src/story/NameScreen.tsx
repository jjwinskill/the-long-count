import { useId, useState } from 'react';
import { useReducedMotion } from './motion.ts';
import { letters, LONGEST_NAME, nameProblem, tidyName } from './name.ts';
import { Picture } from './Picture.tsx';
import { TurnYourPhone } from './TurnYourPhone.tsx';
import './story.css';
import './Title.css';

interface NameScreenProps {
  /** A name to start from, when it's being changed. */
  name?: string;
  /** For somebody who has changed their mind. */
  back?: { name: string; onBack: () => void };
  /** Called with a name that's ready to be shown and kept. */
  onName: (name: string) => void;
  reduceMotion?: boolean | null;
}

/** Earl asks what to call you. It's all the game ever asks. */
export function NameScreen({ name = '', back, onName, reduceMotion = null }: NameScreenProps) {
  const [typed, setTyped] = useState(name);
  const [problem, setProblem] = useState<string | null>(null);
  const still = useReducedMotion(reduceMotion);
  const id = useId();
  const count = letters(tidyName(typed)).length;

  return (
    <main className="story naming" data-motion={still ? 'reduced' : 'full'}>
      <Picture
        panel={{
          place: 'kitchen',
          shot: 'medium',
          people: [{ who: 'earl', pose: 'listen', at: 76, facing: 'left' }],
        }}
      />
      <form
        className="naming-card"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const wrong = nameProblem(typed);
          setProblem(wrong);
          if (wrong) document.getElementById(id)?.focus();
          else onName(tidyName(typed));
        }}
      >
        <h1>
          <label htmlFor={id}>“What do they call you?”</label>
        </h1>
        <div className="naming-row">
          <input
            id={id}
            type="text"
            value={typed}
            dir="auto"
            autoComplete="off"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            // The keyboard can go straight to work: there's one thing on the page to do.
            autoFocus
            aria-describedby={`${id}-note`}
            aria-invalid={problem !== null}
            onChange={(event) => {
              setTyped(event.target.value);
              setProblem(null);
            }}
          />
          <button type="submit" className="main-choice">
            That’s me
          </button>
        </div>
        <p
          id={`${id}-note`}
          className="naming-note"
          data-problem={problem ? '' : undefined}
          role="status"
        >
          {problem ? (
            <>
              <span aria-hidden="true">✕ </span>
              {problem}
            </>
          ) : count > LONGEST_NAME - 6 ? (
            `${count} of ${LONGEST_NAME} letters`
          ) : (
            `${LONGEST_NAME} letters or fewer. A first name will do.`
          )}
        </p>
      </form>
      {back && (
        <button type="button" className="naming-back" onClick={back.onBack}>
          {back.name}
        </button>
      )}
      <TurnYourPhone />
    </main>
  );
}
