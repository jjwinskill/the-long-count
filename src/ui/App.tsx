import { ChosenTable } from './ChosenTable.tsx';
import { Demo } from './demo/Demo.tsx';
import { situationFrom, type Situation } from './situation.ts';
import './App.css';

const { search } = window.location;
const chosen = readSituation();

/** The table, with the name of the game in the corner, until there's a game around it. */
export function App() {
  return (
    <main className="app">
      {chosen instanceof Error ? (
        <p className="app-problem">{chosen.message}</p>
      ) : chosen ? (
        <ChosenTable situation={chosen} />
      ) : (
        <Demo search={search} />
      )}
      <h1>The Long Count</h1>
    </main>
  );
}

function readSituation(): Situation | Error | null {
  try {
    return situationFrom(search);
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}
