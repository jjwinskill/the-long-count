import type { ReactNode } from 'react';
import type { Cents } from '../../engine/money.ts';
import { LEVERS, STAGES, type Lever } from '../../heat/heat.ts';
import { moneyText } from '../../table/words.ts';
import { HOTKEYS, type ControlsProps } from './controls.tsx';
import { Key } from './Key.tsx';
import type { View } from './sitting.ts';
import { HOLD_TO_READ, LEVER_DETAILS, LEVER_NAMES, NOT_NOW_WORDS } from './pit-words.ts';

/** A door, a hand that stays down, a chip, and a glass with an umbrella. */
const PICTURES: Readonly<Record<Lever, ReactNode>> = {
  'walk away': <path d="M5 21V3h9v5M14 16v5H3m7-9h11m-4-4 4 4-4 4" />,
  'sit out': <path d="M9 4v16M15 4v16" />,
  tip: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3.5V8m0 8v4.500M3.500 12H8m8 0h4.500" />
    </>
  ),
  drink: <path d="M5 9h14l-7 7zm7 7v5m-4 0h8M14 9l3-6M12.500 4.500q4.500-4 8 .800" />,
};

/** Whether it's high time to use one. They stand out then, and the words beside the picture say why. */
export function areUrgent({ heat }: View): boolean {
  return heat !== null && STAGES.indexOf(heat.stage) >= STAGES.indexOf('at the table');
}

/** For somebody who can't point at a button, until they've found out or don't need to know. */
export function hintAboutLevers({ heat, step }: View): string | null {
  if (!heat || heat.tried || step !== 'bet') return null;
  const needed = STAGES.indexOf(heat.stage) >= STAGES.indexOf('closer');
  return needed ? HOLD_TO_READ : null;
}

/** What a player can do about the pit boss. One this table doesn't have isn't there at all. */
export function LeverKeys({ only, ...props }: { only: readonly Lever[] } & ControlsProps) {
  const { sitting, view, tellAboutLevers, keys } = props;
  const { heat } = view;
  if (!heat) return null;
  return LEVERS.filter((lever) => only.includes(lever) && lever in heat.levers).map((lever) => {
    const notNow = heat.levers[lever] ?? null;
    return (
      <LeverKey
        key={lever}
        lever={lever}
        tip={heat.tip}
        whyNot={notNow && NOT_NOW_WORDS[notNow]}
        tell={tellAboutLevers}
        keys={keys}
        onPress={() => sitting.pull(lever)}
      />
    );
  });
}

/** One of them, at a table or in a lesson. */
export function LeverKey({
  lever,
  tip,
  whyNot,
  tell,
  keys,
  onPress,
}: {
  lever: Lever;
  /** What the dealer gets. Not said if it's 0. */
  tip: Cents;
  whyNot: string | null;
  tell: (text: string | null) => void;
  keys: boolean;
  onPress: () => void;
}) {
  return (
    <Key
      careful
      look={`key-lever key-${lever.replace(' ', '-')}`}
      hotkey={keys ? HOTKEYS[lever] : undefined}
      detail={LEVER_DETAILS[lever]}
      whyNot={whyNot}
      tell={tell}
      onPress={onPress}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {PICTURES[lever]}
      </svg>
      <span>
        {LEVER_NAMES[lever]}
        {lever === 'tip' && tip > 0 && ` ${moneyText(tip)}`}
      </span>
    </Key>
  );
}
