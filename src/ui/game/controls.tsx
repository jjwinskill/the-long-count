import { Fragment, type ReactNode } from 'react';
import type { Play } from '../../engine/events.ts';
import type { Cents } from '../../engine/money.ts';
import type { Aid } from '../../progress/aids.ts';
import type { Money } from '../../progress/levels.ts';
import { CHIPS } from '../../table/chips.ts';
import { amountText, moneyText, signed } from '../../table/words.ts';
import { ChipPicture } from './ChipPicture.tsx';
import { Key } from './Key.tsx';
import type { Answer } from './AtOnce.tsx';
import type { Boss } from './pit-words.ts';
import type { Sitting, View } from './sitting.ts';
import {
  adviceText,
  ASKING_COSTS,
  chipsToBetWith,
  decksText,
  nothingBet,
  PLAY_DETAILS,
  PLAY_NAMES,
  whyNotText,
} from './wording.ts';

/**
 * The parts that both layouts are made of. Each layout decides which ones it has, how big they
 * are and where they go.
 */
export interface ControlsProps {
  sitting: Sitting;
  view: View;
  smallestBet: Cents;
  money: Money | undefined;
  /** What the player gets for running out of chips. */
  stake: Cents;
  /** Who's in the pit. */
  boss: Boss;
  /** Whether asking for an aid costs something. */
  graded: boolean;
  /** What there is to say about the last play, for as long as its hand is on the table. */
  answer: Answer | null;
  /** At the slowest pace, every card waits for the player. */
  tapping: boolean;
  onNext: () => void;
  /** Shows a line of explanation, or takes it away. */
  tell: (text: string | null) => void;
  /** The same for the levers. On a desktop they're far from the other buttons. */
  tellAboutLevers: (text: string | null) => void;
  /** The letters are only written on the buttons where there's a keyboard. */
  keys: boolean;
}

/** Where a play that goes by the count turns, or null for every other one. */
export function countPlayText({ aids: { play } }: View): string | null {
  if (!play || play === 'by the chart' || !play.countPlay) return null;
  const { total, against, from } = play.countPlay;
  return `${total} against ${against}: stand from true ${signed(from)}`;
}

/** What it takes to put chips on the next hand, at a table and in a lesson. */
export interface BettingProps extends Pick<
  ControlsProps,
  'smallestBet' | 'money' | 'tell' | 'keys'
> {
  sitting: Pick<Sitting, 'addChip' | 'clearBet'>;
  view: Pick<View, 'bet' | 'most'>;
  /** The table is still being cleared, so there's no betting yet. That goes without saying. */
  waits?: boolean;
}

/** The keys that do the same as the buttons. */
export const HOTKEYS = {
  hit: 'H',
  stand: 'S',
  double: 'D',
  split: 'P',
  insure: 'Y',
  decline: 'N',
  clear: 'Backspace',
  deal: 'Enter',
  mute: 'Q',
  'card values': 'V',
  'running count': 'C',
  'true count': 'X',
  'bet advice': 'A',
  'play advice': 'A',
  menu: 'M',
  'walk away': 'W',
  'sit out': 'O',
  tip: 'T',
  drink: 'K',
} as const;

export function PlayKey({ play, ...props }: { play: Play } & ControlsProps) {
  const { sitting, view, tell, keys } = props;
  const refusal = view.plays && view.plays[play];
  return (
    <Key
      careful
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

export function InsuranceKeys({ sitting, view, money, tell, keys }: ControlsProps) {
  const { insurance } = view;
  if (!insurance) return null;
  return (
    <>
      <Key
        careful
        look="key-decline"
        hotkey={keys ? HOTKEYS.decline : undefined}
        detail="Play on without it."
        tell={tell}
        onPress={() => sitting.insure(false)}
      >
        No insurance
      </Key>
      <Key
        careful
        look="key-insure"
        hotkey={keys ? HOTKEYS.insure : undefined}
        detail="Half your bet more. It pays 2 to 1 if the dealer has blackjack."
        whyNot={insurance.whyNot && whyNotText(insurance.whyNot)}
        tell={tell}
        onPress={() => sitting.insure(true)}
      >
        Insure <small>{moneyText(insurance.cost, money)}</small>
      </Key>
    </>
  );
}

export function ChipKeys({ count, ...props }: { count: number } & BettingProps) {
  const { sitting, view, waits = false, smallestBet, money, tell, keys } = props;
  const full = view.bet >= view.most;
  return chipsToBetWith(CHIPS, smallestBet, count).map((chip, index) => (
    <Key
      key={chip}
      look="key-chip"
      name={`Add ${amountText(chip, money)}`}
      hotkey={keys ? String(index + 1) : undefined}
      detail={`Add ${amountText(chip, money)} to your bet.`}
      whyNot={waits ? '' : full ? 'That’s all you have.' : null}
      tell={tell}
      onPress={() => sitting.addChip(chip)}
    >
      <ChipPicture chip={chip} money={money} />
    </Key>
  ));
}

export function ClearKey({
  sitting,
  view,
  tell,
  keys,
}: Omit<BettingProps, 'smallestBet' | 'money'>) {
  return (
    <Key
      look="key-clear"
      hotkey={keys ? HOTKEYS.clear : undefined}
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
export function DealKey({ sitting, view, money, tell, keys }: ControlsProps) {
  const again = Math.min(view.lastBet, view.most);
  const same = view.bet === 0 && again > 0;
  return (
    <Key
      look="key-gold key-deal"
      hotkey={keys ? HOTKEYS.deal : undefined}
      detail={same ? 'Bet the same as last time.' : 'Deal the next hand.'}
      whyNot={view.bet === 0 && !same ? nothingBet(money) : null}
      tell={tell}
      onPress={() => (same ? sitting.betTheSame() : sitting.deal())}
    >
      {same ? (
        <>
          <small>Same bet</small> {moneyText(again, money)}
        </>
      ) : (
        'Deal'
      )}
    </Key>
  );
}

export function NextKey({ onNext, tell }: ControlsProps) {
  return (
    <Key look="key-gold key-next" detail="See what comes next." tell={tell} onPress={onNext}>
      Next
    </Key>
  );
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
  const { sitting, view, graded, tell, keys } = props;
  if (view.step === 'check' || view.settings[aid] === 'gone') return null;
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
      detail={graded ? ASKING_COSTS : detail}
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
  const { trueCount, decksLeft } = props.view.aids;
  return (
    <Plate
      {...props}
      aid="true count"
      name="True count"
      detail="The running count divided by the decks left, rounded down."
    >
      {trueCount === null ? null : (
        <>
          <b>{signed(trueCount)}</b>
          {decksLeft !== null && <small className="plate-decks">{decksText(decksLeft)} left</small>}
        </>
      )}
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
        {aids.bet === null ? null : <b>{moneyText(aids.bet, props.money)}</b>}
      </Plate>
    );
  }
  return (
    <Plate {...props} aid="play advice" name="Play advice" detail="What to do with this hand.">
      {playAdvice(props.view, props.keys)}
    </Plate>
  );
}

function playAdvice(view: View, hasRoom: boolean): ReactNode {
  const { step, aids } = view;
  const { play, insurance } = aids;
  if (insurance) {
    const words = insurance.eitherIsRight ? 'Either way' : insurance.best ? 'Insure' : 'No';
    return <b>{words}</b>;
  }
  if (play === 'by the chart') return <span>This one goes by the chart</span>;
  if (!play) return step === 'watch' ? '' : null;
  // On a phone the reason goes beside the player's cash. Here it would lie on the button to split.
  const why = hasRoom && countPlayText(view);
  return (
    <>
      <b>{adviceText(play)}</b>
      {why && <small>{why}</small>}
    </>
  );
}

export function Cash({ view, money }: ControlsProps) {
  return (
    <p className="cash">
      <small>{money === 'matchsticks' ? 'Matchsticks' : 'Cash'}</small>{' '}
      {moneyText(view.cash, money)}
    </p>
  );
}
