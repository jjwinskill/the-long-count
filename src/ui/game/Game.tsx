import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react';
import type { PlaceName } from '../../audio/recordings.ts';
import { CHIPS } from '../../table/chips.ts';
import type { Pace } from '../../table/pace.ts';
import type { Placement, TableScreen } from '../../table/table-screen.ts';
import { SettingsIcon } from '../SettingsIcon.tsx';
import { RIGHT_FOR_A_SPEED } from '../../progress/streak.ts';
import { sound, toggleMute, usePlace } from '../sound.ts';
import { Table } from '../Table.tsx';
import type { Answer } from './AtOnce.tsx';
import { HOTKEYS, type ControlsProps } from './controls.tsx';
import { CountCheck, type Run } from './CountCheck.tsx';
import { DesktopControls } from './DesktopControls.tsx';
import { LEVERS } from '../../heat/heat.ts';
import { Key, note } from './Key.tsx';
import { Leaving } from './Pit.tsx';
import { NOT_NOW_WORDS, type Ending } from './pit-words.ts';
import { PhoneControls } from './PhoneControls.tsx';
import { CHECK_CHOICES, nextTable, type Chosen, type Game as Setup } from './playing.ts';
import { Settings } from './Settings.tsx';
import { PLAYS, Sitting, type SittingOptions, type View } from './sitting.ts';
import { Spot } from './Spot.tsx';
import { watchTaps } from './taps.ts';
import { TurnPhone, useUpright } from './TurnPhone.tsx';
import { useFocus } from './use-focus.ts';
import { useLeftoverPresses } from './use-leftover-presses.ts';
import { chipsToBetWith, newsText, whyNotText } from './wording.ts';
import { MuteKey } from './MuteKey.tsx';
import './Game.css';

/** The table to try things at. After one table there's always another. */
export function Game({ game }: { game: Setup }) {
  // Another table is the same one again, with what the player brings from the last.
  const [table, setTable] = useState({ number: 0, options: game.options });
  const { options } = table;
  const [chosen, setChosen] = useState<Chosen>({
    pace: game.pace,
    aids: options.aids,
    checks: game.checks,
    heat: options.heat,
  });
  const sitting = useRef<Sitting | null>(null);

  const change = (next: Chosen) => {
    if (next.aids !== chosen.aids) sitting.current?.setAids(next.aids);
    if (next.checks !== chosen.checks) sitting.current?.setChecks(CHECK_CHOICES[next.checks]);
    if (next.heat !== chosen.heat) sitting.current?.setHeat(next.heat);
    setChosen(next);
  };

  return (
    <Seated
      key={table.number}
      options={options}
      place={game.place}
      pace={chosen.pace}
      reduceMotion={game.reduceMotion}
      onOpen={(screen) => (sitting.current = new Sitting(options, screen))}
      menu={(close) => <Settings chosen={chosen} onChange={change} onClose={close} />}
      onAgain={({ view, remembered }) => {
        const brings = { cash: view.over!.cash, remembered };
        setTable({ number: table.number + 1, options: nextTable(game, chosen, brings) });
      }}
    />
  );
}

/** What a level adds around its table. */
export interface AroundLevel {
  /** Something that has to be known while playing, shown between two hands. */
  warning: string | null;
  /** Instead of a button that only gives more chips. */
  broke: (sitting: Sitting) => ReactNode;
  /** The same, but it has the whole window, and the table waits under it. Null if there's no such thing. */
  brokeScene: ((sitting: Sitting) => ReactNode) | null;
  /** Once the player has left the table: what's on the button, and what that means for the level. */
  next: (over: Ending) => { button: string; note: string | null };
  /** What there is to say about a play in the hand that's on the table, if anything. */
  answer: (view: View) => Answer | null;
  /** How the counts have gone, with the last answer in it. */
  run: () => Run;
}

/** What Free Play adds around its table. */
export interface AroundFreePlay {
  /** Something that has to be known while playing, shown between two hands. */
  warning: string | null;
  /** Once the player has left the table: what's on the button to the next one like it, and about it. */
  again: (over: Ending) => { button: string; note: string };
  /** Somewhere else to go than there. */
  elsewhere: { button: string; onPress: () => void };
}

/** A table with everything a player needs around it, for as long as they sit at it. */
export function Seated({
  options,
  place,
  pace,
  reduceMotion,
  onOpen,
  menu,
  onAgain,
  level,
  freePlay,
}: {
  options: Pick<SittingOptions, 'rules' | 'smallestBet' | 'money' | 'cash' | 'boss'>;
  place: PlaceName;
  pace: Pace;
  reduceMotion: boolean | null;
  /** The table is on the page. Whoever this returns is who plays at it. */
  onOpen: (screen: TableScreen) => Sitting;
  menu: (close: () => void) => ReactNode;
  /** The player has left this table, and wants to go on. */
  onAgain: (sitting: Sitting) => void;
  level?: AroundLevel;
  freePlay?: AroundFreePlay;
}) {
  const [open, setOpen] = useState<{ screen: TableScreen; sitting: Sitting } | null>(null);
  const [showsMenu, setShowsMenu] = useState(false);
  const upright = useUpright();
  const view = useSyncExternalStore(open?.sitting.subscribe ?? never, () => open?.sitting.view);
  const paused = showsMenu || upright;
  const scene = open && view?.step === 'broke' ? level?.brokeScene?.(open.sitting) : null;
  useLeftoverPresses(Boolean(scene));
  useEffect(() => watchTaps(), []);
  usePlace(place);

  return (
    <>
      <div
        className={`game ${reduceMotion ? 'game-still' : ''}`}
        data-pace={pace}
        inert={upright || Boolean(scene)}
      >
        <Table
          rules={options.rules}
          pace={pace}
          money={options.money}
          reduceMotion={reduceMotion}
          cardValues={view?.aids.cardValues}
          paused={paused}
          onOpen={(screen) => setOpen({ screen, sitting: onOpen(screen) })}
          onTap={() => open?.screen.tap()}
        >
          {open && view && (
            <Around
              {...open}
              options={options}
              view={view}
              pace={pace}
              paused={paused || Boolean(scene)}
              onMenu={() => setShowsMenu(true)}
              onAgain={() => onAgain(open.sitting)}
              level={level}
              freePlay={freePlay}
            />
          )}
        </Table>
        {showsMenu && !upright && menu(() => setShowsMenu(false))}
      </div>
      {scene}
      {/* A scene has a cover of its own. */}
      {upright && !scene && <TurnPhone />}
    </>
  );
}

const never = () => () => {};

interface AroundProps {
  screen: TableScreen;
  sitting: Sitting;
  options: Pick<SittingOptions, 'rules' | 'smallestBet' | 'money' | 'cash' | 'boss'>;
  view: View;
  pace: Pace;
  paused: boolean;
  onMenu: () => void;
  /** The player has left this table, and wants to go on. */
  onAgain: () => void;
  level?: AroundLevel | undefined;
  freePlay?: AroundFreePlay | undefined;
}

/** Everything around the table, in the layout that fits the window. */
function Around(props: AroundProps) {
  const { screen, sitting, options, view, pace, paused, onMenu, onAgain, level, freePlay } = props;
  const { rules, smallestBet, money, cash, boss } = options;
  const [placement, setPlacement] = useState<Placement>(screen.placement);
  const [shownNote, setNote] = useState<string | null>(null);
  const [leverNote, setLeverNote] = useState<string | null>(null);
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => screen.onPlaced(setPlacement), [screen]);
  const { layout, scale } = placement;
  const phone = layout.name === 'phone';
  useKeys(
    sitting,
    view,
    pace,
    paused,
    {
      next: () => screen.tap(),
      menu: onMenu,
      tell: setNote,
      tellAboutLevers: phone ? setNote : setLeverNote,
    },
    level !== undefined,
  );
  useFocus(group, view.step === 'play' || view.step === 'insurance' ? 'all' : 'gold', paused);

  // A streak is heard as well: one more chip for every right count in a row, and a handful for every
  // third. A right one by itself is as quiet as a wrong one.
  const isRight = view.check?.verdict?.grade.right ?? false;
  const inARow = isRight ? (level?.run().inARow ?? 0) : 0;
  useEffect(() => {
    if (inARow > 1) sound.play(inARow % RIGHT_FOR_A_SPEED === 0 ? 'chips spill' : 'chip lands');
  }, [inARow]);

  const [menu] = layout.keptFree.menu;
  let menuDetail = 'Dealing speed, aids and count checks';
  if (level) menuDetail = 'This level, its rules and your settings';
  else if (freePlay) menuDetail = 'The rules, your results, help and settings';
  const news = newsText(view) ?? (view.step === 'bet' ? (level ?? freePlay)?.warning : null);
  const shared: ControlsProps & {
    placement: Placement;
    note: string | null;
    leverNote: string | null;
    group: RefObject<HTMLDivElement | null>;
  } = {
    sitting,
    view,
    smallestBet,
    money,
    stake: cash,
    boss,
    graded: level !== undefined,
    answer: level?.answer(view) ?? null,
    tapping: pace === 'tap',
    onNext: () => screen.tap(),
    tell: setNote,
    tellAboutLevers: phone ? setNote : setLeverNote,
    keys: !phone,
    placement,
    note: shownNote,
    leverNote,
    group,
  };

  return (
    <div className={`around around-${layout.name}`} style={{ fontSize: 16 * scale }}>
      {view.over ? (
        <Leaving
          boss={boss}
          over={view.over}
          money={money}
          {...level?.next(view.over)}
          onNext={onAgain}
          {...(freePlay && { ...freePlay.again(view.over), elsewhere: freePlay.elsewhere })}
        />
      ) : level && view.step === 'broke' ? (
        level.brokeScene ? null : (
          level.broke(sitting)
        )
      ) : view.check ? (
        <CountCheck
          sitting={sitting}
          check={view.check}
          decks={rules.decks}
          typed={!phone}
          paused={paused}
          run={level?.run() ?? null}
        />
      ) : phone ? (
        <PhoneControls {...shared} />
      ) : (
        <DesktopControls {...shared} />
      )}
      {news && <p className="news">{news}</p>}
      <Spot placement={placement} area={menu!} look="column menu">
        <Key
          name="Settings"
          detail={`${menuDetail}${phone ? '' : ` (${HOTKEYS.menu})`}.`}
          tell={setNote}
          onPress={onMenu}
        >
          <SettingsIcon />
        </Key>
        <MuteKey keys={!phone} tell={setNote} />
      </Spot>
      {/* The only thing that's read out by itself. A new one each time, so that it's always heard. */}
      <div role="status" className="says">
        <p key={view.says.number}>{view.says.words}</p>
      </div>
    </div>
  );
}

/** The keys that do the same as the buttons, whatever has the focus. */
function useKeys(
  sitting: Sitting,
  view: View,
  pace: Pace,
  paused: boolean,
  to: {
    next: () => void;
    menu: () => void;
    tell: (text: string | null) => void;
    tellAboutLevers: (text: string | null) => void;
  },
  inLevel: boolean,
) {
  const press = useEffectEvent((event: KeyboardEvent) => {
    const { key, target } = event;
    const enter = key === 'Enter' || key === ' ';
    if (event.repeat) {
      // Holding a key down must never play a second hand, or type into an answer.
      if (enter || key.toUpperCase() === HOTKEYS.mute) event.preventDefault();
      return;
    }
    if (paused || event.ctrlKey || event.metaKey || event.altKey) return;
    const on = target instanceof Element ? target : null;
    const letter = key.toUpperCase();
    // Also while typing an answer, which is never a letter.
    if (letter === HOTKEYS.mute) {
      event.preventDefault();
      toggleMute();
      return;
    }
    if (on?.closest('input')) return;
    if (letter === HOTKEYS.menu) {
      to.menu();
      return;
    }
    // It takes a bet back. In some browsers it would also go back a page, and away from the table.
    if (key === 'Backspace') event.preventDefault();
    if (view.step === 'check') return;
    for (const aid of view.canAskFor) {
      if (letter === HOTKEYS[aid]) sitting.askFor(aid);
    }
    for (const lever of LEVERS) {
      const notNow = view.heat?.levers[lever];
      if (letter !== HOTKEYS[lever] || notNow === undefined) continue;
      note(to.tellAboutLevers, notNow && NOT_NOW_WORDS[notNow]);
      sitting.pull(lever);
    }
    // A button that has the focus gets these itself.
    const pressed = enter && !on?.closest('button');
    switch (view.step) {
      case 'watch':
        if (pressed && pace === 'tap') to.next();
        break;
      case 'bet': {
        const chip = chipsToBetWith(CHIPS, sitting.smallestBet, 4)[Number(key) - 1];
        if (chip) sitting.addChip(chip);
        else if (key === 'Backspace' || key === 'Delete') sitting.clearBet();
        else if (pressed) {
          if (view.bet > 0) sitting.deal();
          else sitting.betTheSame();
        }
        break;
      }
      case 'insurance':
        if (letter === HOTKEYS.insure) {
          const { whyNot } = view.insurance!;
          if (whyNot) note(to.tell, whyNotText(whyNot));
          else sitting.insure(true);
        } else if (letter === HOTKEYS.decline) sitting.insure(false);
        break;
      case 'play':
        for (const play of PLAYS) {
          if (letter !== HOTKEYS[play]) continue;
          const refusal = view.plays![play];
          note(to.tell, refusal && whyNotText(refusal));
          sitting.play(play);
        }
        break;
      case 'broke':
        // In a level there's something to read first, with a button of its own.
        if (pressed && !inLevel) sitting.buyIn();
        break;
    }
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => press(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
}
