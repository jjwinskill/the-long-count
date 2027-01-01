import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { chanceOfGoingBroke } from '../../progress/going-broke.ts';
import { GRADES } from '../../progress/levels.ts';
import {
  aidsToBringBack,
  failedOn,
  gradesOf,
  isPassed,
  type GradeOnCard,
} from '../../progress/report-card.ts';
import { levelOf, montageFor, purseOf, wonAt, type Story } from '../../progress/story.ts';
import { amountText } from '../../table/words.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { ABOUT, Lines, Screen } from './Screen.tsx';
import {
  askedText,
  backText,
  brokeChanceText,
  failedText,
  FIRST_FEW,
  GRADE_NAMES,
  meantimeAfter,
  moneyAfter,
  notCountedText,
  percent,
  skillText,
  tallyText,
  wrongText,
} from './words.ts';

/** How a level went, and what that means for the player. */
export function ReportCard({
  story,
  note,
  onNext,
  reduceMotion,
}: {
  story: Readonly<Story>;
  /** That the game can't be saved, when it can't. */
  note: ReactNode;
  onNext: () => void;
  reduceMotion: boolean | null;
}) {
  const { card, lent, owes } = story;
  const level = levelOf(story);
  const passed = isPassed(card, level);
  const pays = passed ? montageFor(story) : 0;
  const why = passed
    ? [pays > 0 ? meantimeAfter(level.level).brings(amountText(pays)) : 'On to the next level.']
    : failedText(card, level);
  const wrong = <WentWrong story={story} />;
  return (
    <Screen
      place={level.place}
      above={`Level ${level.level}: ${level.skill}`}
      title={passed ? 'You passed' : 'Not this time'}
      reduceMotion={reduceMotion}
      note={note}
      sum={
        <div className="outcome">
          {why.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      }
      next={
        <WayOn focus about={ABOUT} onClick={onNext}>
          {passed ? 'Go on' : 'Try again'}
        </WayOn>
      }
    >
      <Grades story={story} />
      {/* Whoever has to try again needs these first. For anybody else they're a detail. */}
      {!passed && <Lines title="Next time" lines={backText(level, aidsToBringBack(card, level))} />}
      {!passed && wrong}
      <Lines
        title="Money"
        lines={moneyAfter(level, { won: wonAt(story), lent, has: purseOf(story), owes })}
      />
      {level.money === 'dollars' && <GoingBroke story={story} />}
      {passed && wrong}
    </Screen>
  );
}

function Grades({ story }: { story: Readonly<Story> }) {
  const { card, broughtBack } = story;
  const level = levelOf(story);
  const grades = gradesOf(card, level);
  // Nobody should have to wonder why a line has fewer than they remember.
  const notCounted = notCountedText(level, broughtBack);
  return (
    <>
      <ul className="grades" aria-label="Your grades">
        {GRADES.map((name) => {
          const grade = grades[name];
          if (!grade) return null;
          return (
            <Grade
              key={name}
              name={GRADE_NAMES[name]}
              grade={grade}
              mark={level.passMarks[name]!}
            />
          );
        })}
      </ul>
      {level.skillLines.length > 0 && (
        <section>
          <h2>The hard part: at least half of each right</h2>
          <ul className="skill-lines">
            {level.skillLines.map((line) => {
              const { right, asked } = card.skills[line];
              const enough = !failedOn(card, level).includes(line);
              return (
                <li key={line} className={asked === 0 ? 'unasked' : enough ? 'enough' : 'short'}>
                  {asked > 0 && <Enough enough={enough} />}
                  {skillText(line, level)}: {asked === 0 ? 'never came up' : `${right} of ${asked}`}
                </li>
              );
            })}
          </ul>
          {notCounted && <p className="fine-print">{notCounted}</p>}
        </section>
      )}
    </>
  );
}

function Grade({ name, grade, mark }: { name: string; grade: GradeOnCard; mark: number }) {
  return (
    <li className={grade.passed ? 'enough' : 'short'}>
      <h2>{name}</h2>
      <b>{percent(grade.share)}</b>
      <p>
        <Enough enough={grade.passed} />
        Needs {percent(mark)}
      </p>
      <p>{tallyText(grade)}</p>
    </li>
  );
}

/** What the sign in front of it says, for somebody who can't see it. */
function Enough({ enough }: { enough: boolean }) {
  return <span className="unseen">{enough ? 'Enough' : 'Not enough'}. </span>;
}

function WentWrong({ story }: { story: Readonly<Story> }) {
  const [all, setAll] = useState(false);
  const { wrong } = story.card;
  const level = levelOf(story);
  const asked = askedText(story.card);
  const shown = all ? wrong : wrong.slice(0, FIRST_FEW);
  return (
    <section>
      <h2>What went wrong</h2>
      {wrong.length + asked.length === 0 && <p>Nothing at all.</p>}
      {asked.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <ol className="wrong">
        {shown.map((one, index) => (
          <li key={index}>
            <span>Hand {one.hand}</span> {wrongText(one, level)}
          </li>
        ))}
      </ol>
      {shown.length < wrong.length && (
        <button type="button" className="the-rest" onClick={() => setAll(true)}>
          Show the other {wrong.length - shown.length}
        </button>
      )}
    </section>
  );
}

function GoingBroke({ story }: { story: Readonly<Story> }) {
  const [chance, setChance] = useState<number | null>(null);
  // Once the page is there, because with many different bets a slow phone needs a second or two.
  const workOut = useEffectEvent(() => {
    const { card, startedWith } = story;
    setChance(chanceOfGoingBroke(levelOf(story), card.staked, startedWith));
  });
  useEffect(() => {
    const soon = setTimeout(workOut, 60);
    return () => clearTimeout(soon);
  }, []);
  return (
    <section>
      <h2>Chance of going broke</h2>
      <p>
        <b className="broke-chance">{chance === null ? '…' : brokeChanceText(chance)}</b>, if you
        sat down here again with {amountText(story.startedWith)} and bet the way you did.
      </p>
    </section>
  );
}
