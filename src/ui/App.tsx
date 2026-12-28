import { ChosenTable } from './ChosenTable.tsx';
import { Game } from './game/Game.tsx';
import { gameFrom } from './game/playing.ts';
import { situationFrom } from './situation.ts';
import './App.css';

const opened = read(window.location.search);

/** A table to play at, with the name of the game in the corner until there's a game around it. */
export function App() {
  return (
    <main className="app">
      {opened instanceof Error ? (
        <p className="app-problem">{opened.message}</p>
      ) : 'events' in opened ? (
        <ChosenTable situation={opened} />
      ) : (
        <Game game={opened} />
      )}
      <h1>The Long Count</h1>
    </main>
  );
}

/** What the address asks for: chosen cards to look at, or a table to play at. */
function read(search: string) {
  try {
    return situationFrom(search) ?? gameFrom(search, Math.random);
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}
