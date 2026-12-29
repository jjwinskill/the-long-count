import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import { CHIPS } from '../../table/chips.ts';
import type { Pace } from '../../table/pace.ts';
import type { Placement, TableScreen } from '../../table/table-screen.ts';
import { toggleMute, usePlace } from '../sound.ts';
import { Table } from '../Table.tsx';
import { HOTKEYS, type ControlsProps } from './controls.tsx';
import { CountCheck } from './CountCheck.tsx';
import { DesktopControls } from './DesktopControls.tsx';
import { LEVERS } from '../../heat/heat.ts';
import { Key } from './Key.tsx';
import { Leaving } from './Pit.tsx';
import { NOT_NOW_WORDS } from './pit-words.ts';
import { PhoneControls } from './PhoneControls.tsx';
import { CHECK_CHOICES, type Game as Setup } from './playing.ts';
import { Settings, type Chosen } from './Settings.tsx';
import { PLAYS, Sitting, type View } from './sitting.ts';
import { Spot } from './Spot.tsx';
import { watchTaps } from './taps.ts';
import { TurnPhone, useUpright } from './TurnPhone.tsx';
import { chipsToBetWith, whyNotText } from './wording.ts';
import { MuteKey } from './MuteKey.tsx';
import './Game.css';

/** A table with everything a player needs around it. */
export function Game({ game }: { game: Setup }) {
  const { reduceMotion } = game;
  // Another table is the same one again, with what the player brings from the last.
  const [table, setTable] = useState({ number: 0, options: game.options });
  const { options } = table;
  const [chosen, setChosen] = useState<Chosen>({
    pace: game.pace,
    aids: options.aids,
    checks: game.checks,
    heat: options.heat,
  });
  const [open, setOpen] = useState<{ screen: TableScreen; sitting: Sitting } | null>(null);
  const [menu, setMenu] = useState(false);
  const upright = useUpright();
  const view = useSyncExternalStore(open?.sitting.subscribe ?? never, () => open?.sitting.view);
  const paused = menu || upright;
  useEffect(() => watchTaps(), []);
  usePlace(game.place);

  const change = (next: Chosen) => {
    if (next.aids !== chosen.aids) open?.sitting.setAids(next.aids);
    if (next.checks !== chosen.checks) open?.sitting.setChecks(CHECK_CHOICES[next.checks]);
    if (next.heat !== chosen.heat) open?.sitting.setHeat(next.heat);
    setChosen(next);
  };

  const sitDownAgain = ({ sitting }: { sitting: Sitting }) => {
    setOpen(null);
    setTable({
      number: table.number + 1,
      options: {
        ...options,
        brings: sitting.view.over!.cash,
        remembered: sitting.remembered,
        aids: chosen.aids,
        checks: chosen.checks === game.checks ? game.options.checks : CHECK_CHOICES[chosen.checks],
        heat: chosen.heat,
      },
    });
  };

  return (
    <>
      <div className={`game ${reduceMotion ? 'game-still' : ''}`} inert={upright}>
        <Table
          key={table.number}
          rules={options.rules}
          pace={chosen.pace}
          reduceMotion={reduceMotion}
          cardValues={view?.aids.cardValues}
          paused={paused}
          onOpen={(screen) => setOpen({ screen, sitting: new Sitting(options, screen) })}
          onTap={() => open?.screen.tap()}
        >
          {open && view && (
            <Around
              {...open}
              game={game}
              view={view}
              chosen={chosen}
              paused={paused}
              onMenu={() => setMenu(true)}
              onAgain={() => sitDownAgain(open)}
            />
          )}
        </Table>
        {menu && !upright && (
          <Settings chosen={chosen} onChange={change} onClose={() => setMenu(false)} />
        )}
      </div>
      {upright && <TurnPhone />}
    </>
  );
}

const never = () => () => {};

interface AroundProps {
  screen: TableScreen;
  sitting: Sitting;
  game: Setup;
  view: View;
  chosen: Chosen;
  paused: boolean;
  onMenu: () => void;
  /** The player has left this table, and wants another. */
  onAgain: () => void;
}

/** Everything around the table, in the layout that fits the window. */
function Around({ screen, sitting, game, view, chosen, paused, onMenu, onAgain }: AroundProps) {
  const { rules, smallestBet, cash, boss } = game.options;
  const [placement, setPlacement] = useState<Placement>(screen.placement);
  const [note, setNote] = useState<string | null>(null);
  const [leverNote, setLeverNote] = useState<string | null>(null);
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => screen.onPlaced(setPlacement), [screen]);
  const { layout, scale } = placement;
  const phone = layout.name === 'phone';
  useKeys(sitting, view, chosen.pace, paused, {
    next: () => screen.tap(),
    menu: onMenu,
    tell: setNote,
    tellAboutLevers: phone ? setNote : setLeverNote,
  });
  useFocus(group, view, paused);

  const [menu] = layout.keptFree.menu;
  const props: ControlsProps & {
    placement: Placement;
    note: string | null;
    leverNote: string | null;
    group: RefObject<HTMLDivElement | null>;
  } = {
    sitting,
    view,
    aids: chosen.aids,
    smallestBet,
    stake: cash,
    boss,
    tapping: chosen.pace === 'tap',
    onNext: () => screen.tap(),
    tell: setNote,
    tellAboutLevers: phone ? setNote : setLeverNote,
    keys: !phone,
    placement,
    note,
    leverNote,
    group,
  };

  return (
    <div className={`around around-${layout.name}`} style={{ fontSize: 16 * scale }}>
      {view.over ? (
        <Leaving boss={boss} over={view.over} onNext={onAgain} />
      ) : view.check ? (
        <CountCheck
          sitting={sitting}
          check={view.check}
          decks={rules.decks}
          typed={!phone}
          paused={paused}
        />
      ) : phone ? (
        <PhoneControls {...props} />
      ) : (
        <DesktopControls {...props} />
      )}
      <Spot placement={placement} area={menu!} look="column menu">
        <Key
          name="Settings"
          detail={`Dealing speed, aids and count checks${phone ? '' : ` (${HOTKEYS.menu})`}.`}
          tell={setNote}
          onPress={onMenu}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h9m5 0h2M4 12h2m5 0h9M4 17h7m5 0h4" />
            <circle cx="15.5" cy="7" r="2.2" />
            <circle cx="8.5" cy="12" r="2.2" />
            <circle cx="13.5" cy="17" r="2.2" />
          </svg>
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
    if (view.step === 'check') return;
    for (const aid of view.canAskFor) {
      if (letter === HOTKEYS[aid]) sitting.askFor(aid);
    }
    for (const lever of LEVERS) {
      const notNow = view.heat?.levers[lever];
      if (letter !== HOTKEYS[lever] || notNow === undefined) continue;
      to.tellAboutLevers(notNow && NOT_NOW_WORDS[notNow]);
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
          if (whyNot) to.tell(whyNotText(whyNot));
          else sitting.insure(true);
        } else if (letter === HOTKEYS.decline) sitting.insure(false);
        break;
      case 'play':
        for (const play of PLAYS) {
          if (letter !== HOTKEYS[play]) continue;
          const refusal = view.plays![play];
          to.tell(refusal && whyNotText(refusal));
          sitting.play(play);
        }
        break;
      case 'broke':
        if (pressed) sitting.buyIn();
        break;
    }
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => press(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
}

/**
 * Buttons come and go. When the one that has the focus goes, the focus moves to the ones that are
 * there now. For a bet that's the Deal button. For a play it's all of them together, so that
 * pressing Enter once too often doesn't play a hand.
 */
function useFocus(group: RefObject<HTMLDivElement | null>, { step }: View, paused: boolean) {
  const last = useRef<Element | null>(null);
  const move = useEffectEvent(() => {
    if (paused || document.activeElement !== document.body) return;
    const all = group.current;
    const one = step === 'play' || step === 'insurance' ? null : all?.querySelector('.key-gold');
    (one instanceof HTMLElement ? one : all)?.focus({ preventScroll: true });
  });
  useEffect(() => {
    const focused = ({ target }: FocusEvent) => {
      last.current = target instanceof Element ? target : null;
    };
    // The first key that isn't for moving around: from now on there's a place to show.
    const pressed = ({ key }: KeyboardEvent) => {
      if (!last.current && key !== 'Tab') move();
    };
    window.addEventListener('focusin', focused);
    window.addEventListener('keydown', pressed);
    return () => {
      window.removeEventListener('focusin', focused);
      window.removeEventListener('keydown', pressed);
    };
  }, []);
  // Any change can take a button away. A player who left the buttons by themselves is left alone.
  useEffect(() => {
    if (last.current && !last.current.isConnected) move();
  });
}
