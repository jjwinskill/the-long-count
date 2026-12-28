import { Fragment, useEffect, useState, type ReactNode } from 'react';
import type { Play } from '../../engine/events.ts';
import type { Cents } from '../../engine/money.ts';
import type { Aid, Aids } from '../../progress/aids.ts';
import { CHIPS } from '../../table/chips.ts';
import { moneyText, signed } from '../../table/words.ts';
import { ChipPicture } from './ChipPicture.tsx';
import { Key } from './Key.tsx';
import type { Sitting, View } from './sitting.ts';
import { adviceText, chipsToBetWith, PLAY_DETAILS, PLAY_NAMES, whyNotText } from './wording.ts';

/**
 * The parts that both layouts are made of. Each layout decides which ones it has, how big they
 * are and where they go.
 */
export interface ControlsProps {
  sitting: Sitting;
  view: View;
  aids: Aids;
  smallestBet: Cents;
  /** What the player gets for running out of chips. */
  stake: Cents;
  /** At the slowest pace, every card waits for the player. */
  tapping: boolean;
  onNext: () => void;
  /** Shows a line of explanation, or takes it away. */
  tell: (text: string | null) => void;
  /** The letters are only written on the buttons where there's a keyboard. */
  keys: boolean;
}

/** The keys that do the same as the buttons. T, W, O and K are for the heat levers. */
export const HOTKEYS = {
  hit: 'H',
  stand: 'S',
  double: 'D',
  split: 'P',
  insure: 'Y',
  decline: 'N',
  clear: 'Backspace',
  deal: 'Enter',
  'card values': 'V',
  'running count': 'C',
  'true count': 'X',
  'bet advice': 'A',
  'play advice': 'A',
  menu: 'M',
} as const;

export function PlayKey({ play, ...props }: { play: Play } & ControlsProps) {
  const { sitting, view, tell, keys } = props;
  const refusal = view.plays && view.plays[play];
  return (
    <Key
      look={`key-${play}`}
      hotkey={keys ? HOTKEYS[play] : undefined}
      detail={PLAY_DETAILS[play]}
      // While cards are moving it says nothing about why: that could give something away.
      whyNot={view.plays ? refusal && whyNotText(refusal) : ''}
      tell={tell}
      onPress={() => sitting.play(play)}
    >
      {PLAY_NAMES[play]}
    </Key>
  );
}

export function InsuranceKeys({ sitting, view, tell, keys }: ControlsProps) {
  const { insurance } = view;
  if (!insurance) return null;
  return (
    <>
      <Key
        look="key-decline"
        hotkey={keys ? HOTKEYS.decline : undefined}
        detail="Play on without it."
        tell={tell}
        onPress={() => sitting.insure(false)}
      >
        No insurance
      </Key>
      <Key
        look="key-insure"
        hotkey={keys ? HOTKEYS.insure : undefined}
        detail="Half your bet more. It pays 2 to 1 if the dealer has blackjack."
        whyNot={insurance.whyNot && whyNotText(insurance.whyNot)}
        tell={tell}
        onPress={() => sitting.insure(true)}
      >
        Insure <small>{moneyText(insurance.cost)}</small>
      </Key>
    </>
  );
}

export function ChipKeys({ count, ...props }: { count: number } & ControlsProps) {
  const { sitting, view, smallestBet, tell, keys } = props;
  const full = view.bet >= view.most;
  return chipsToBetWith(CHIPS, smallestBet, count).map((chip, index) => (
    <Key
      key={chip}
      look="key-chip"
      name={`Add ${moneyText(chip)}`}
      hotkey={keys ? String(index + 1) : undefined}
      detail={`Add ${moneyText(chip)} to your bet.`}
      whyNot={full ? 'That’s all you have.' : null}
      tell={tell}
      onPress={() => sitting.addChip(chip)}
    >
      <ChipPicture chip={chip} />
    </Key>
  ));
}

export function ClearKey({ sitting, view, tell, keys }: ControlsProps) {
  return (
    <Key
      look="key-clear"
      hotkey={keys ? '⌫' : undefined}
      detail="Take your bet back."
      whyNot={view.bet > 0 ? null : ''}
      tell={tell}
      onPress={() => sitting.clearBet()}
    >
      Clear
    </Key>
  );
}

/** Deals. Before there's a bet, it puts down the last one again. */
export function DealKey({ sitting, view, tell, keys }: ControlsProps) {
  const again = Math.min(view.lastBet, view.most);
  const same = view.bet === 0 && again > 0;
  return (
    <Key
      look="key-gold key-deal"
      hotkey={keys ? '⏎' : undefined}
      detail={same ? 'Bet the same as last time.' : 'Deal the next hand.'}
      whyNot={view.bet === 0 && !same ? 'Put a chip down first.' : null}
      tell={tell}
      onPress={() => (same ? sitting.betTheSame() : sitting.deal())}
    >
      {same ? (
        <>
          <small>Same bet</small> {moneyText(again)}
        </>
      ) : (
        'Deal'
      )}
    </Key>
  );
}

export function NextKey({ onNext, tell }: ControlsProps) {
  return (
    <Key look="key-gold key-next" detail="Show the next card." tell={tell} onPress={onNext}>
      Next card
    </Key>
  );
}

/** A little longer than the time between two quick taps, in thousandths of a second. */
const STILL_TAPPING = 350;

/**
 * At the slowest pace the player taps for every card. The tap after the last one mustn't land on a
 * play that has just appeared there, so "Next card" stays a moment longer.
 */
export function AfterTaps({ children, ...props }: { children: ReactNode } & ControlsProps) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setDone(true), STILL_TAPPING);
    return () => clearTimeout(timer);
  }, []);
  return done || !props.tapping ? children : <NextKey {...props} />;
}

export function BuyInKey({ sitting, stake, tell }: ControlsProps) {
  return (
    <Key
      look="key-gold key-buy-in"
      detail="You’re out of chips."
      tell={tell}
      onPress={() => sitting.buyIn()}
    >
      <small>Out of chips</small> Take {moneyText(stake)}
    </Key>
  );
}

/** One aid: what it says, a button to ask for it, or nothing when it's gone. */
function Plate({
  aid,
  name,
  detail,
  children,
  ...props
}: {
  aid: Aid;
  name: string;
  detail: string;
  /** What it says now. Null when it isn't showing. */
  children: ReactNode;
} & ControlsProps) {
  const { sitting, view, aids, tell, keys } = props;
  if (view.step === 'check' || aids[aid] === 'gone') return null;
  if (children !== null) {
    return (
      <p className={`plate plate-${aid.replace(' ', '-')}`}>
        <small>{name}</small> {children}
      </p>
    );
  }
  return (
    <Key
      look="key-ask"
      name={`Show ${name.toLowerCase()}`}
      hotkey={keys ? HOTKEYS[aid] : undefined}
      detail={detail}
      whyNot={view.canAskFor.includes(aid) ? null : ''}
      tell={tell}
      onPress={() => sitting.askFor(aid)}
    >
      <small>{name}</small>
      <b aria-hidden="true">?</b>
    </Key>
  );
}

const VALUES = [
  ['2–6', 1],
  ['7–9', 0],
  ['10–A', -1],
] as const;

export function ValuesPlate(props: ControlsProps) {
  return (
    <Plate {...props} aid="card values" name="Card values" detail="What each card counts.">
      {props.view.aids.cardValues ? (
        <span className="values">
          {VALUES.map(([cards, value]) => (
            <Fragment key={cards}>
              {cards} <i className={`value${value}`}>{signed(value)}</i>{' '}
            </Fragment>
          ))}
        </span>
      ) : null}
    </Plate>
  );
}

export function RunningPlate(props: ControlsProps) {
  const { running } = props.view.aids;
  return (
    <Plate
      {...props}
      aid="running count"
      name="Running count"
      detail="Every card since the shuffle, added up."
    >
      {running === null ? null : <b>{signed(running)}</b>}
    </Plate>
  );
}

export function TruePlate(props: ControlsProps) {
  const { trueCount } = props.view.aids;
  return (
    <Plate
      {...props}
      aid="true count"
      name="True count"
      detail="The running count divided by the decks left."
    >
      {trueCount === null ? null : <b>{signed(trueCount)}</b>}
    </Plate>
  );
}

/** Bet advice and play advice share a place, because only one of them is ever of use. */
export function AdvicePlate(props: ControlsProps) {
  const { step, aids } = props.view;
  if (step === 'broke') return null;
  if (step === 'bet') {
    return (
      <Plate {...props} aid="bet advice" name="Bet advice" detail="What to bet at this count.">
        {aids.bet === null ? null : <b>{moneyText(aids.bet)}</b>}
      </Plate>
    );
  }
  return (
    <Plate {...props} aid="play advice" name="Play advice" detail="What to do with this hand.">
      {playAdvice(props.view)}
    </Plate>
  );
}

function playAdvice({ step, aids: { play, insurance } }: View): ReactNode {
  if (insurance) {
    const words = insurance.eitherIsRight ? 'Either way' : insurance.best ? 'Insure' : 'No';
    return <b>{words}</b>;
  }
  if (play === 'by the chart') return <span>This one goes by the chart</span>;
  if (!play) return step === 'watch' ? '' : null;
  const { countPlay } = play;
  return (
    <>
      <b>{adviceText(play)}</b>
      {countPlay && (
        <small>
          {countPlay.total} against {countPlay.against}: stand from {signed(countPlay.from)}
        </small>
      )}
    </>
  );
}

export function Cash({ view }: ControlsProps) {
  return (
    <p className="cash">
      <small>Cash</small> {moneyText(view.cash)}
    </p>
  );
}
