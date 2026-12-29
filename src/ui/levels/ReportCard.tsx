import { useState } from 'react';
import { chanceOfGoingBroke } from '../../progress/going-broke.ts';
import { GRADES } from '../../progress/levels.ts';
import {
  aidsToBringBack,
  failedOn,
  gradesOf,
  isShown,
  type GradeOnCard,
} from '../../progress/report-card.ts';
import { levelOf, montageFor, purseOf, wonAt, type Story } from '../../progress/story.ts';
import { amountText } from '../../table/words.ts';
import { WayOn } from '../game/CountCheck.tsx';
import { Lines, Screen } from './Screen.tsx';
import {
  backText,
  brokeChanceText,
  failedText,
  GRADE_NAMES,
  moneyAfter,
  percent,
  SKILL_NAMES,
  tallyText,
  wrongText,
} from './words.ts';

/** How a level went, and what that means for the player. */
export function ReportCard({
  story,
  onNext,
  reduceMotion,
}: {
  story: Readonly<Story>;
  onNext: () => void;
  reduceMotion: boolean | null;
}) {
  const { card, lent, owes } = story;
  const level = levelOf(story);
  const grades = gradesOf(card, level);
  const failed = failedOn(card, level);
  const passed = failed.length === 0;
  const pays = passed ? montageFor(story) : 0;
  return (
    <Screen
      place={level.place}
      above={`Level ${level.level}: ${level.skill}`}
      title={passed ? 'You passed' : 'Not this time'}
      reduceMotion={reduceMotion}
      sum={
        <div className="outcome">
          <p>
            {!passed
              ? failedText(failed)
              : pays > 0
                ? `The weeks after this pay you ${amountText(pays)}.`
                : 'On to the next level.'}
          </p>
          {!passed && <p>{backText(level, aidsToBringBack(card, level))}</p>}
        </div>
      }
      next={
        <WayOn focus onClick={onNext}>
          {passed ? 'Go on' : 'Try again'}
        </WayOn>
      }
    >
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
          <h2>What this level is about: at least half of each, without asking</h2>
          <ul className="skill-lines">
            {level.skillLines.map((line) => {
              const { right, asked } = card.skills[line];
              return (
                <li key={line} className={isShown(card.skills[line]) ? 'enough' : 'short'}>
                  {SKILL_NAMES[line]}: {`${right} of ${asked} right`}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <Lines
        title="Money"
        lines={moneyAfter(level, { won: wonAt(story), lent, has: purseOf(story), owes })}
      />
      {level.money === 'dollars' && <GoingBroke story={story} />}
      <section>
        <h2>What went wrong</h2>
        {card.wrong.length === 0 ? (
          <p>Nothing at all.</p>
        ) : (
          <ol className="wrong">
            {card.wrong.map((one, index) => (
              <li key={index}>
                <span>Hand {one.hand}</span> {wrongText(one, level)}
              </li>
            ))}
          </ol>
        )}
      </section>
    </Screen>
  );
}

function GoingBroke({ story }: { story: Readonly<Story> }) {
  // Worked out once, because it can take a slow phone half a second.
  const [chance] = useState(() =>
    chanceOfGoingBroke(levelOf(story), story.card.staked, story.startedWith),
  );
  return (
    <section>
      <h2>Chance of going broke</h2>
      <p>
        <b className="broke-chance">{brokeChanceText(chance)}</b>, if you sat down here again with{' '}
        {amountText(story.startedWith)} and bet the way you did.
      </p>
    </section>
  );
}

function Grade({ name, grade, mark }: { name: string; grade: GradeOnCard; mark: number }) {
  return (
    <li className={grade.passed ? 'enough' : 'short'}>
      <h2>{name}</h2>
      <b>{percent(grade.share)}</b>
      <p>
        <span className="unseen">{grade.passed ? 'Enough' : 'Not enough'}. </span>
        Needs {percent(mark)}
      </p>
      <p>{tallyText(grade)}</p>
    </li>
  );
}
