import { ANSWERS, type Answers, type Numbers } from '../../progress/free-play.ts';
import { shareText, wonText } from './words.ts';

const NAMES = { counts: 'Counts right', bets: 'Bets right', plays: 'Plays right' } as const;

/**
 * How it's gone: this visit, and altogether. Every share says how many answers it's from, and those
 * that had help on the table are on a line of their own.
 */
export function NumbersTable({
  visit,
  altogether,
}: {
  visit: Numbers | null;
  altogether: Numbers;
}) {
  const columns = visit ? [visit, altogether] : [altogether];
  return (
    <table className="numbers">
      <thead>
        <tr>
          <td />
          {visit && <th scope="col">This visit</th>}
          <th scope="col">Altogether</th>
        </tr>
      </thead>
      <tbody>
        <Row name="Hands" cells={columns.map(({ hands }) => hands.toLocaleString('en-US'))} />
        <Row name="Won or lost" cells={columns.map(({ won }) => wonText(won))} />
        {ANSWERS.map((kind) => (
          <tr key={kind}>
            <th scope="row">{NAMES[kind]}</th>
            {columns.map((numbers, at) => (
              <Shares key={at} {...numbers[kind]} />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Row({ name, cells }: { name: string; cells: readonly string[] }) {
  return (
    <tr>
      <th scope="row">{name}</th>
      {cells.map((cell, at) => (
        <td key={at}>
          <b>{cell}</b>
        </td>
      ))}
    </tr>
  );
}

function Shares({ alone, helped }: Answers) {
  return (
    <td>
      <b>{shareText(alone)}</b>
      {helped.asked > 0 && <small>With help: {shareText(helped)}</small>}
    </td>
  );
}
