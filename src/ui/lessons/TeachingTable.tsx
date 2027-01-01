import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { Play } from '../../engine/events.ts';
import type { Area } from '../../table/geometry.ts';
import type { Placement, TableScreen } from '../../table/table-screen.ts';
import { LEVERS, type Lever } from '../../heat/heat.ts';
import { placePile } from '../../table/tray.ts';
import { signed } from '../../table/words.ts';
import { CHIPS } from '../../table/chips.ts';
import { ChipKeys, ClearKey, HOTKEYS } from '../game/controls.tsx';
import { FlickedAnswer, TypedAnswer, type AnswerProps } from '../game/CountCheck.tsx';
import { Key } from '../game/Key.tsx';
import { LeverKey } from '../game/levers.tsx';
import { Pit } from '../game/Pit.tsx';
import { MuteKey } from '../game/MuteKey.tsx';
import { PLAYS } from '../game/sitting.ts';
import { NO_HIGHER, Spot } from '../game/Spot.tsx';
import { watchTaps } from '../game/taps.ts';
import { TurnPhone, useUpright } from '../game/TurnPhone.tsx';
import { useFocus } from '../game/use-focus.ts';
import {
  answerText,
  chipsToBetWith,
  decksText,
  nothingBet,
  PLAY_DETAILS,
  PLAY_NAMES,
} from '../game/wording.ts';
import { toggleMute, usePlace } from '../sound.ts';
import { Table } from '../Table.tsx';
import { CardPicture } from './CardPicture.tsx';
import { Decks } from './Decks.tsx';
import { PARTS, type Part } from './script.ts';
import { Teacher } from './Teacher.tsx';
import type { TaughtAt } from './table-for.ts';
import { TRIED, type Teaching, type TeachingView } from './teaching.ts';
import '../../story/fonts.css';
import '../App.css';
import '../game/Game.css';
import './Teaching.css';

/** Fast, because the words are read while the cards are dealt. */
const PACE = 'full';

const PART_NAMES: Readonly<Record<Part, string>> = { why: 'Why', show: 'How', try: 'Try it' };

/** Beside the player's cards, where the empty seats are. Nobody else sits here during a lesson. */
const WORDS: Readonly<Record<Placement['layout']['name'], Area>> = {
  phone: { x: 14, y: 112, w: 304, h: 278 },
  desktop: { x: 92, y: 250, w: 440, h: 400 },
};

/** With a pit boss there, everything he takes up has to be free: his own place, and the levers. */
const WORDS_BESIDE_HIM: Readonly<Record<Placement['layout']['name'], Area>> = {
  phone: { x: 70, y: 112, w: 256, h: 208 },
  desktop: WORDS.desktop,
};

/** On a phone, the strip needs more room than the corner has. It's below the other player's bet. */
const STRIP: Area = { x: 525, y: 256, w: 319, h: 134 };

/** What each card can count, in the order that's on the buttons, and the keys that say it. */
const VALUES = [
  { value: -1, hotkey: '-', keys: ['-', '−', '_'] },
  { value: 0, hotkey: '0', keys: ['0'] },
  { value: 1, hotkey: 'Plus', keys: ['+', '='] },
] as const;

interface SkipWords {
  name: string;
  detail: string;
  /** On the button itself, where there's hardly any room. */
  text: string;
}

const SKIP: SkipWords = {
  name: 'Skip this lesson',
  detail: 'You’ve seen it before.',
  text: 'Skip',
};

/** A table that somebody learns at: the cards, what's said about them, and what there is to press. */
export function TeachingTable({
  level,
  reduceMotion,
  onOpen,
  onSkip,
  skip = SKIP,
}: {
  level: TaughtAt;
  reduceMotion: boolean | null;
  /** The table is on the page. Whoever this returns runs the lesson. */
  onOpen: (screen: TableScreen) => Teaching;
  /** Null when it can't be skipped. */
  onSkip: (() => void) | null;
  /** What's on the button for that. */
  skip?: SkipWords;
}) {
  const [open, setOpen] = useState<{ screen: TableScreen; teaching: Teaching } | null>(null);
  const upright = useUpright();
  const view = useSyncExternalStore(
    open?.teaching.subscribe ?? never,
    () => open?.teaching.view ?? null,
  );
  useEffect(() => watchTaps(), []);
  usePlace(level.place);
  return (
    <main className="app">
      <div className={`game ${reduceMotion ? 'game-still' : ''}`} data-pace={PACE} inert={upright}>
        <Table
          rules={level.rules}
          pace={PACE}
          money={level.money}
          home={level.place === 'kitchen' || level.place === 'motel' ? level.place : null}
          reduceMotion={reduceMotion}
          cardValues={view?.cardValues ?? false}
          paused={upright}
          onOpen={(screen) => setOpen({ screen, teaching: onOpen(screen) })}
          onTap={() => open?.teaching.hurry()}
        >
          {open && view && (
            <Around
              {...open}
              level={level}
              view={view}
              paused={upright}
              onSkip={onSkip}
              skip={skip}
            />
          )}
        </Table>
      </div>
      {upright && <TurnPhone />}
    </main>
  );
}

const never = () => () => {};

function Around({
  level,
  screen,
  teaching,
  view,
  paused,
  onSkip,
  skip,
}: {
  level: TaughtAt;
  screen: TableScreen;
  teaching: Teaching;
  view: TeachingView;
  paused: boolean;
  onSkip: (() => void) | null;
  skip: SkipWords;
}) {
  const [placement, setPlacement] = useState<Placement>(screen.placement);
  const [note, setNote] = useState<string | null>(null);
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => screen.onPlaced(setPlacement), [screen]);
  const { layout, scale } = placement;
  const phone = layout.name === 'phone';
  const { who, title, part, at, of, words, sign, ready, score, running, decks, bets, keys } = view;
  const { trueCount, countPlays, trayMarks, pit } = view;
  const beside = pit ? WORDS_BESIDE_HIM : WORDS;
  // Only the way on is ever gold. When there's none, it's all of them together.
  useFocus(group, 'gold', paused);
  useKeys(teaching, view, level, paused, onSkip);

  const [corner, column] = layout.keptFree.plays as [Area, Area | undefined];
  const [menu] = layout.keptFree.menu;
  const [aids] = layout.keptFree.aids;
  const pressing = { level, teaching, view, tell: setNote, letters: !phone };
  return (
    <div
      className={`around around-${layout.name}`}
      style={{ fontSize: 16 * scale }}
      // A click leaves the keyboard where it was. Otherwise Enter would mute the sound again and not
      // go on, after somebody has clicked there.
      onMouseDown={(event) => event.preventDefault()}
    >
      {trayMarks && <TrayMarks placement={placement} decks={level.rules.decks} marks={trayMarks} />}
      <Spot placement={placement} area={beside[layout.name]} look="lesson">
        <section className="lesson-words" aria-labelledby="lesson-title">
          <header>
            <Teacher who={who} place={level.place} waits={!ready} />
            <div>
              <h1 id="lesson-title">{title}</h1>
              {part && (
                <ol className="lesson-parts" aria-label="Parts of this lesson">
                  {PARTS.map((one) => (
                    <li key={one} aria-current={one === part ? 'step' : undefined}>
                      {PART_NAMES[one]}
                    </li>
                  ))}
                </ol>
              )}
              {of > 0 && !score && (
                <p className="lesson-at">
                  {at + 1} of {of}
                </p>
              )}
            </div>
          </header>
          {/* A new one each time, so that it's always read out. */}
          <div role="status" className="lesson-says" data-sign={sign ?? undefined}>
            <p key={`${at} ${words}`}>{words}</p>
          </div>
          {keys.type === 'value' && ready && (
            // Two or three are out by then, and none of them looks any different from the others.
            <p className="lesson-card">{keys.card}</p>
          )}
          {decks && <Decks {...decks} />}
          {bets && (
            <ul className="lesson-score lesson-bets" aria-label="What to bet at each count">
              {bets.map(({ count, bet }) => (
                <li key={count}>
                  <span>{count}</span> <b>{bet}</b>
                </li>
              ))}
            </ul>
          )}
          {countPlays && (
            <ul
              className="lesson-score lesson-bets"
              aria-label="The true count each play begins at"
            >
              {countPlays.map(({ hand, from }) => (
                <li key={hand}>
                  <span>{hand}</span> <b>{from}</b>
                </li>
              ))}
            </ul>
          )}
          {score && (
            <ul className="lesson-score" aria-label="How each part went">
              {score.map(({ name, right, of, enough = right === of }) => (
                <li key={name} className={enough ? 'enough' : 'short'}>
                  <span>{name}</span> <b>{`${right} of ${of}`}</b>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Spot>
      {phone ? (
        <PhoneKeys
          {...pressing}
          placement={placement}
          corner={corner}
          column={column!}
          group={group}
        />
      ) : (
        <Spot placement={placement} area={corner} look="bar">
          <p className="note">{note}</p>
          <div role="group" aria-label="Your move" tabIndex={-1} ref={group} className="moves row">
            <Keys {...pressing} plays={['hit', 'stand', 'double', 'split']} />
          </div>
        </Spot>
      )}
      {(running !== null || trueCount !== null) && (
        // Where they are at the table, and under the same names. On a phone the words are below them.
        <Spot
          placement={placement}
          area={phone ? { ...aids!, h: WORDS.phone.y - 6 - aids!.y } : aids!}
          look={`${phone ? 'column' : 'row'} plates`}
        >
          {running !== null && (
            <p className="plate plate-running-count">
              <small>Running count</small> <b>{signed(running)}</b>
            </p>
          )}
          {trueCount !== null && (
            <p className="plate plate-true-count">
              <small>True count</small> <b>{signed(trueCount)}</b>
            </p>
          )}
        </Spot>
      )}
      {pit && (
        <Spot placement={placement} area={layout.keptFree.notes[0]!} look="pit">
          <Pit heat={{ ...pit, nearlyOut: null }} boss="gus" player={phone ? 'right' : 'left'} />
        </Spot>
      )}
      {pit && <Levers {...pressing} placement={placement} />}
      <Spot placement={placement} area={menu!} look="column menu">
        <MuteKey keys={!phone} tell={setNote} />
        {onSkip && (
          <Key
            name={skip.name}
            detail={skip.detail}
            look="key-skip"
            hotkey={phone ? undefined : 'Escape'}
            tell={setNote}
            onPress={onSkip}
          >
            {skip.text}
          </Key>
        )}
      </Spot>
      {phone && note && note !== TRIED && <p className="news lesson-note">{note}</p>}
    </div>
  );
}

/**
 * Where the pile in the discard tray reaches with so many decks in it. A real tray has no such marks,
 * so they're only there while somebody learns what to look for.
 */
function TrayMarks({
  placement: { layout, scale, x, y },
  decks,
  marks,
}: {
  placement: Placement;
  decks: TaughtAt['rules']['decks'];
  marks: readonly number[];
}) {
  const { bottom, card, full, x: middle } = placePile(layout.tray, decks, 0);
  return (
    <ul className="tray-marks" aria-label="Marks beside the discard tray">
      {marks.map((inTray) => (
        <li
          key={inTray}
          style={{
            left: x + (middle - card * 0.6) * scale,
            top: y + (bottom - (full * inTray) / decks) * scale,
            width: card * 1.2 * scale,
          }}
        >
          <span aria-hidden="true">{answerText('decks left', inTray)}</span>
          <span className="lesson-at">{decksText(inTray)}</span>
        </li>
      ))}
    </ul>
  );
}

/** The levers, each in its own place at the table. Only one of them is what the lesson is about. */
function Levers({
  teaching,
  view: { keys, ready },
  tell,
  letters,
  placement,
}: Pressing & { placement: Placement }) {
  const [first, second] = placement.layout.keptFree.levers as [Area, Area | undefined];
  const isAsked = keys.type === 'lever';
  const some = (only: readonly Lever[]) =>
    only.map((lever) => (
      <LeverKey
        key={lever}
        lever={lever}
        tip={isAsked ? keys.tip : 0}
        whyNot={isAsked && ready ? keys.whyNot[lever] : ''}
        tell={tell}
        keys={letters}
        onPress={() => teaching.pull(lever)}
      />
    ));
  const look = `levers ${isAsked && ready ? 'urgent' : ''}`;
  if (!second) {
    return (
      <Spot placement={placement} area={first} look={`row ${look}`}>
        {some(LEVERS)}
      </Spot>
    );
  }
  return (
    <>
      <Spot placement={placement} area={first} look={`column ${look}`} noHigher={NO_HIGHER.levers}>
        {some(['walk away', 'sit out', 'tip'])}
      </Spot>
      <Spot placement={placement} area={second} look={`row ${look}`}>
        {some(['drink'])}
      </Spot>
    </>
  );
}

interface Pressing {
  level: TaughtAt;
  teaching: Teaching;
  view: TeachingView;
  tell: (text: string | null) => void;
  /** The letters are only written on the buttons where there's a keyboard. */
  letters: boolean;
}

/** Under the right thumb, with the same button in the same place as at any table. */
function PhoneKeys({
  placement,
  corner,
  column,
  group,
  ...pressing
}: Pressing & {
  placement: Placement;
  corner: Area;
  column: Area;
  group: React.Ref<HTMLDivElement>;
}) {
  const { type } = pressing.view.keys;
  const isPlay = type === 'play';
  if (type === 'count' || type === 'bet') {
    return (
      <div
        role="group"
        aria-label="Your move"
        tabIndex={-1}
        ref={group}
        className="moves"
        // The strip is short here, so on a small phone the numbers move closer. Or the ones beside
        // the middle would be cut in half, and a −2 without its minus is a 2.
        style={{ '--number': `${Math.max(44, 60 * placement.scale)}px` } as CSSProperties}
      >
        {type === 'count' ? (
          <Spot placement={placement} area={STRIP} look="asks-count">
            <CountKeys {...pressing} />
          </Spot>
        ) : (
          <>
            <Spot placement={placement} area={corner} look="row chips" noHigher={NO_HIGHER.corner}>
              {/* On the narrowest phones only two are big enough for a thumb, as at any table. */}
              <BetChips
                {...pressing}
                count={Math.min(3, Math.max(2, Math.floor((corner.w * placement.scale) / 45)))}
              />
            </Spot>
            <Spot placement={placement} area={column} look="column" noHigher={NO_HIGHER.column}>
              <BetClear {...pressing} />
              <BetKey {...pressing} />
            </Spot>
          </>
        )}
      </div>
    );
  }
  return (
    <div role="group" aria-label="Your move" tabIndex={-1} ref={group} className="moves">
      <Spot
        placement={placement}
        area={corner}
        look={`row ${isPlay ? 'big' : `asks-${type}`}`}
        noHigher={NO_HIGHER.corner}
      >
        <Keys {...pressing} plays={['stand', 'hit']} />
      </Spot>
      {isPlay && (
        <Spot placement={placement} area={column} look="column" noHigher={NO_HIGHER.column}>
          <Keys {...pressing} plays={['split', 'double']} />
        </Spot>
      )}
    </div>
  );
}

/** The count that's asked for, given the same way as at the table. */
function CountKeys({ teaching, view: { keys, ready, at }, letters }: Pressing) {
  // While cards are on their way there's nothing to answer yet.
  if (keys.type !== 'count' || !ready) return null;
  const Answer = letters ? TypedAnswer : FlickedAnswer;
  // Another question starts at 0 again.
  const { question, strip } = keys;
  return <Answering key={at} {...{ Answer, question, strip, teaching }} />;
}

function Answering({
  Answer,
  question,
  strip,
  teaching,
}: Pick<AnswerProps, 'question' | 'strip'> & {
  Answer: (props: AnswerProps) => ReactNode;
  teaching: Teaching;
}) {
  const [value, setValue] = useState(0);
  return (
    <div className="lesson-count">
      <Answer
        question={question}
        strip={strip}
        value={value}
        onChange={setValue}
        onAnswer={(answer) => teaching.count(answer)}
      />
    </div>
  );
}

/** What the chips at the table need to know, from a lesson. */
function betting({ level, teaching, view: { keys, ready }, tell, letters }: Pressing) {
  const { bet, most } = keys.type === 'bet' ? keys : { bet: 0, most: 0 };
  return {
    sitting: teaching,
    view: { bet, most },
    waits: !ready,
    smallestBet: level.smallestBet,
    money: level.money,
    tell,
    keys: letters,
  };
}

function BetChips({ count, ...props }: Pressing & { count: number }) {
  return <ChipKeys {...betting(props)} count={count} />;
}

function BetClear(props: Pressing) {
  return <ClearKey {...betting(props)} />;
}

function BetKey({ level, teaching, view: { keys, ready }, tell, letters }: Pressing) {
  const isEmpty = keys.type !== 'bet' || keys.bet === 0;
  return (
    <Key
      look="key-gold key-deal"
      hotkey={letters ? HOTKEYS.deal : undefined}
      detail="Bet this much on the next hand."
      whyNot={ready ? (isEmpty ? nothingBet(level.money) : null) : ''}
      tell={tell}
      onPress={() => teaching.bet()}
    >
      Bet
    </Key>
  );
}

function Keys({ plays, ...pressing }: Pressing & { plays: readonly Play[] }): ReactNode {
  const { teaching, view, tell, letters } = pressing;
  const { keys, ready } = view;
  /** While cards are on their way, nothing says why it can't be pressed. */
  const off = (whyNot: string | null) => (ready ? whyNot : '');
  switch (keys.type) {
    case 'next':
      return (
        <Key
          careful
          look="key-gold key-next"
          hotkey={letters ? HOTKEYS.deal : undefined}
          detail="On to what’s next."
          whyNot={off(null)}
          tell={tell}
          onPress={() => teaching.next()}
        >
          {keys.name}
        </Key>
      );
    case 'play':
      return plays.map((play) => (
        <Key
          key={play}
          careful
          look={`key-${play}`}
          hotkey={letters ? HOTKEYS[play] : undefined}
          detail={PLAY_DETAILS[play]}
          whyNot={off(keys.whyNot[play])}
          tell={tell}
          onPress={() => teaching.play(play)}
        >
          {PLAY_NAMES[play]}
        </Key>
      ));
    case 'insurance':
      return (
        <>
          <Key
            careful
            look="key-decline"
            hotkey={letters ? HOTKEYS.decline : undefined}
            detail="Play on without it."
            whyNot={off(keys.whyNot.decline)}
            tell={tell}
            onPress={() => teaching.insure(false)}
          >
            No insurance
          </Key>
          <Key
            careful
            look="key-insure"
            hotkey={letters ? HOTKEYS.insure : undefined}
            detail="Half your bet more. It pays 2 to 1 if the dealer has blackjack."
            whyNot={off(keys.whyNot.take)}
            tell={tell}
            onPress={() => teaching.insure(true)}
          >
            Insure
          </Key>
        </>
      );
    case 'pick':
      return keys.picks.map(({ name, card, whyNot }, index) => (
        <Key
          key={name}
          careful
          look={card ? 'key-card' : 'key-pick'}
          name={card ? name : undefined}
          hotkey={letters ? String(index + 1) : undefined}
          detail={card ? `${name}.` : ''}
          whyNot={off(whyNot)}
          tell={tell}
          onPress={() => teaching.pick(index)}
        >
          {card ? (
            <>
              <CardPicture rank={card} />
              <span className="card-name">{name}</span>
            </>
          ) : (
            name
          )}
        </Key>
      ));
    case 'value':
      return VALUES.map(({ value, hotkey }) => (
        <Key
          key={value}
          careful
          look="key-value"
          hotkey={letters ? hotkey : undefined}
          detail={`It counts ${signed(value)}.`}
          whyNot={off(keys.tried.includes(value) ? TRIED : null)}
          tell={tell}
          onPress={() => teaching.call(value)}
        >
          {signed(value)}
        </Key>
      ));
    case 'lever':
      // They have a place of their own.
      return null;
    case 'count':
      return <CountKeys {...pressing} />;
    case 'bet':
      return (
        <>
          <BetChips {...pressing} count={4} />
          <BetClear {...pressing} />
          <BetKey {...pressing} />
        </>
      );
  }
}

/** The keys that do the same as the buttons, whatever has the focus. */
function useKeys(
  teaching: Teaching,
  view: TeachingView,
  level: TaughtAt,
  paused: boolean,
  onSkip: (() => void) | null,
) {
  const press = useEffectEvent((event: KeyboardEvent) => {
    const { key, target } = event;
    const enter = key === 'Enter' || key === ' ';
    if (event.repeat) {
      // Holding a key down must never go past something that hasn't been read.
      if (enter) event.preventDefault();
      return;
    }
    if (paused || event.ctrlKey || event.metaKey || event.altKey) return;
    const letter = key.toUpperCase();
    if (letter === HOTKEYS.mute) {
      toggleMute();
      return;
    }
    if (key === 'Escape') {
      onSkip?.();
      return;
    }
    const { keys } = view;
    switch (keys.type) {
      case 'next':
        // A button that has the focus gets this itself.
        if (enter && !(target as Element).closest('button')) {
          // Or the browser would press the button that's about to get the focus as well.
          event.preventDefault();
          teaching.next();
        }
        break;
      case 'play':
        for (const play of PLAYS) if (letter === HOTKEYS[play]) teaching.play(play);
        break;
      case 'insurance':
        if (letter === HOTKEYS.insure) teaching.insure(true);
        if (letter === HOTKEYS.decline) teaching.insure(false);
        break;
      case 'pick':
        if (/^[1-9]$/.test(key)) teaching.pick(Number(key) - 1);
        break;
      case 'value': {
        const said = VALUES.find(({ keys }) => (keys as readonly string[]).includes(key));
        if (said) teaching.call(said.value);
        break;
      }
      case 'lever':
        for (const lever of LEVERS) if (letter === HOTKEYS[lever]) teaching.pull(lever);
        break;
      case 'count':
        // The box to type in has the focus, and takes these itself.
        break;
      case 'bet': {
        const chip = chipsToBetWith(CHIPS, level.smallestBet, 4)[Number(key) - 1];
        // In some browsers it would also go back a page.
        if (key === 'Backspace') event.preventDefault();
        if (chip) teaching.addChip(chip);
        else if (key === 'Backspace' || key === 'Delete') teaching.clearBet();
        else if (enter && !(target as Element).closest('button')) {
          event.preventDefault();
          teaching.bet();
        }
        break;
      }
    }
  });
  // As soon as the buttons are there, so that no key is lost.
  useLayoutEffect(() => {
    const listener = (event: KeyboardEvent) => press(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
}
