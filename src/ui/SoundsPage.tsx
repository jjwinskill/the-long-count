import { useEffect, useRef, useState } from 'react';
import credits from 'virtual:sound-credits';
import { openSound } from '../audio/open.ts';
import { RECORDINGS, ROOMS, SOUNDS, TUNES, type Recording } from '../audio/recordings.ts';
import { kindOf } from '../audio/sound.ts';
import './SoundsPage.css';

// A player of its own that remembers nothing, so that muting the game doesn't mute this list.
const player = openSound(null);

const GROUPS = [
  { kind: 'table', name: 'Cards and chips' },
  { kind: 'room', name: 'Rooms' },
  { kind: 'music', name: 'Music' },
] as const;

/** How long before a room goes around again its join is played from, in seconds. */
const BEFORE_THE_JOIN = 4;

interface Playing {
  file: string;
  join: boolean;
}

/** Every recording by itself, for whoever has ears to judge them with. */
export function SoundsPage() {
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [inTheGame, setInTheGame] = useState(false);
  const [missing, setMissing] = useState<string | null>(null);
  const stop = useRef<() => void>(() => {});
  /** Goes up with every press, so that one that took long to fetch doesn't play over the next. */
  const turn = useRef(0);
  useEffect(() => () => stop.current(), []);

  const press = async (recording: Recording, join: boolean) => {
    const { file } = recording;
    stop.current();
    stop.current = () => {};
    const mine = ++turn.current;
    setMissing(null);
    if (playing?.file === file && playing.join === join) {
      setPlaying(null);
      return;
    }
    setPlaying({ file, join });
    const ended = () => {
      if (turn.current === mine) setPlaying(null);
    };
    const how = join ? { inTheGame, beforeTheJoin: BEFORE_THE_JOIN } : { inTheGame };
    const quiet = await player.listenTo(recording, how, ended);
    if (!quiet) {
      setMissing(file);
      ended();
    } else if (turn.current === mine) stop.current = quiet;
    else quiet();
  };

  return (
    <main className="sounds">
      <h1>Every sound in The Long Count</h1>
      <p>
        All of it was recorded by the people named here, who let everybody use it. Press one to hear
        it by itself. The same list is a file of its own, <a href="sounds/credits.md">credits.md</a>
        .
      </p>
      <p>
        <a href="./">To the game</a> <a href="?about">About it</a>
      </p>
      <fieldset>
        <legend>How loud</legend>
        <label>
          <input type="radio" checked={!inTheGame} onChange={() => setInTheGame(false)} /> Up close
        </label>
        <label>
          <input type="radio" checked={inTheGame} onChange={() => setInTheGame(true)} /> As loud as
          in the game
        </label>
      </fieldset>
      <p role="status" className="sounds-missing">
        {missing && `${missing} didn’t load.`}
      </p>
      {GROUPS.map(({ kind, name }) => (
        <section key={kind}>
          <h2>{name}</h2>
          <ul>
            {RECORDINGS.filter((recording) => kindOf(recording) === kind).map((recording) => {
              const { file } = recording;
              const on = (join: boolean) => playing?.file === file && playing.join === join;
              return (
                <li key={file} data-playing={playing?.file === file || undefined}>
                  <button type="button" onClick={() => void press(recording, false)}>
                    {on(false) ? 'Stop' : 'Play'} <code>{file}</code>
                  </button>
                  {'loop' in recording && (
                    <button type="button" onClick={() => void press(recording, true)}>
                      {on(true) ? 'Stop' : 'Play'} the join
                      <span className="sounds-unseen"> of {file}</span>
                    </button>
                  )}
                  <p>{whenHeard(recording)}.</p>
                  <Credits file={file} />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}

function whenHeard(recording: Recording): string {
  if ('plays' in recording) return SOUNDS[recording.plays].when;
  return 'room' in recording ? ROOMS[recording.room].when : TUNES[recording.tune].when;
}

function Credits({ file }: { file: string }) {
  return credits
    .filter(({ files }) => files.includes(file))
    .map(({ title, source, author, license, licenseLink, notes }) => (
      <p key={title} className="sounds-credit">
        <a href={source}>{title}</a> by {author}, <a href={licenseLink}>{license}</a>. {notes}.
      </p>
    ));
}
