import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Rules } from '../../engine/rules.ts';
import { AID_SETTINGS, AIDS } from '../../progress/aids.ts';
import {
  ASKS,
  CHIPS_TO_BEGIN,
  DECKS,
  OTHERS,
  placeOf,
  RULES_FROM,
  SMALLEST_BETS,
  withRulesFrom,
  type OwnRules,
  type TableChoice,
} from '../../progress/free-play.ts';
import { Picture } from '../../story/Picture.tsx';
import { amountText } from '../../table/words.ts';
import { Choice } from '../Choice.tsx';
import { WayOn } from '../game/CountCheck.tsx';
import { KeySign } from '../game/Key.tsx';
import { TurnPhone, useUpright } from '../game/TurnPhone.tsx';
import { SettingsIcon } from '../SettingsIcon.tsx';
import { PaceChoice, WatchingChoice } from '../PlayerSettings.tsx';
import { PICTURED } from '../pictured.ts';
import { AID_NAMES, AIDS_ABOUT, ASK_NAMES, SETTING_NAMES } from './choices.ts';
import { costText, goodCountText, RULES_NAMES, rulesText, watchingText } from './words.ts';
import '../../story/fonts.css';
import '../game/Game.css';
import '../levels/levels.css';
import './free-play.css';

const GROUPS = ['Table', 'Rules', 'Help'] as const;
type Group = (typeof GROUPS)[number];

const DECK_NAMES = { 1: '1', 2: '2', 4: '4', 6: '6' } as const;
const OTHERS_NAMES = { 0: '0', 1: '1', 2: '2', 3: '3', 4: '4' } as const;

const YES_NO = ['yes', 'no'] as const;
const SOFT_17 = { yes: 'Hits', no: 'Stands' } as const;
const DOUBLE_ON = ['any-two-cards', '10-or-11'] as const satisfies readonly Rules['doubleOn'][];
const DOUBLE_NAMES = { 'any-two-cards': 'Any two cards', '10-or-11': '10 or 11' } as const;
const AFTER_SPLIT = { yes: 'Yes', no: 'No' } as const;
const PAYS = ['3-to-2', '6-to-5'] as const satisfies readonly Rules['blackjackPays'][];
const PAYS_NAMES = { '3-to-2': '3 to 2', '6-to-5': '6 to 5' } as const;

export interface SetupProps {
  choice: TableChoice;
  onChange: (choice: TableChoice) => void;
  /** Sits down at this table. */
  onSitDown: () => void;
  /** Back to the table from the last time. Null if there's none. */
  onBack: (() => void) | null;
  /** What there is to say about where the gold button leads. */
  summary: string;
  /** Whether the player has picked something since they were at that table. */
  isPicked: boolean;
  /** What would be lost by sitting down at another table, to be asked about first. Null if nothing. */
  loses: string | null;
  onNumbers: () => void;
  onSettings: () => void;
  onLeave: () => void;
  reduceMotion: boolean | null;
}

/**
 * Where a table is picked. There's always a good one already, so the way on works at once. A phone
 * gets one group of choices at a time, with the names of the groups under the left thumb. A desktop
 * has all of them side by side.
 */
export function Setup(props: SetupProps) {
  const { choice, onSitDown, onBack, summary, isPicked, loses } = props;
  const { onNumbers, onSettings, onLeave, reduceMotion } = props;
  const [group, setGroup] = useState<Group>('Table');
  const [asks, setAsks] = useState(false);
  // What would be lost can be over by now, in another tab. Then there's nothing left to ask.
  if (asks && loses === null) setAsks(false);
  // Going on where they were is what most people want, until they've picked something else.
  const goesBack = onBack !== null && (asks || !isPicked);
  const sitDown = () => (loses && !asks ? setAsks(true) : onSitDown());
  const goOn = goesBack ? onBack : sitDown;
  const upright = useUpright();
  const phone = usePhone();
  const panels: Record<Group, ReactNode> = {
    Table: <TableChoices {...props} />,
    Rules: <RulesChoices {...props} />,
    Help: <HelpChoices {...props} />,
  };
  return (
    <>
      <main
        className={`setup ${phone ? 'setup-phone' : 'setup-desktop'} ${reduceMotion ? 'screen-still' : ''}`}
        data-place={placeOf(choice)}
        inert={upright}
        // From any of the choices, because none of them has a use for it.
        onKeyDown={({ key, target, repeat }) => {
          if (key === 'Enter' && !repeat && target instanceof HTMLInputElement) goOn();
        }}
      >
        <div className="setup-picture">
          <Picture panel={{ place: PICTURED[placeOf(choice)], shot: 'wide', move: 'still' }} />
        </div>
        <header>
          <h1 id="setup-title">Free Play</h1>
          <button
            type="button"
            className="key setup-icon"
            aria-label="Settings"
            onClick={onSettings}
          >
            <SettingsIcon />
          </button>
        </header>
        {phone ? (
          <>
            <Tabs group={group} onChange={setGroup} />
            <Panel key={group} role="tabpanel" id="setup-panel" labelledBy={`setup-tab-${group}`}>
              {panels[group]}
            </Panel>
          </>
        ) : (
          GROUPS.map((one) => (
            <Panel key={one} labelledBy={`setup-group-${one}`} look={`panel-${one.toLowerCase()}`}>
              <h2 id={`setup-group-${one}`}>{one}</h2>
              {panels[one]}
            </Panel>
          ))
        )}
        <footer>
          <nav>
            <button type="button" className="key" onClick={onLeave}>
              To the title
            </button>
            <button type="button" className="key" onClick={onNumbers}>
              Your results
            </button>
          </nav>
          <p className="setup-summary" id="setup-summary" role="status">
            {asks ? loses : summary}
          </p>
          {onBack && (
            <WayOn quiet key={`other ${goesBack} ${asks}`} onClick={goesBack ? sitDown : onBack}>
              {asks ? 'Leave it' : goesBack ? 'New table' : 'Back to my table'}
            </WayOn>
          )}
          {!onBack && asks && (
            <WayOn quiet onClick={() => setAsks(false)}>
              No, wait
            </WayOn>
          )}
          <WayOn
            key={`on ${goesBack} ${asks}`}
            focus={!phone}
            about="setup-title setup-summary"
            onClick={goOn}
          >
            {goesBack ? 'Back to my table' : asks ? 'Sit down anyway' : 'Sit down'}
            {!phone && <KeySign of="Enter" />}
          </WayOn>
        </footer>
      </main>
      {upright && <TurnPhone />}
    </>
  );
}

/** A group of choices. In a low window it scrolls, and says so for as long as there's more. */
function Panel({
  children,
  labelledBy,
  look = '',
  ...rest
}: {
  children: ReactNode;
  labelledBy: string;
  look?: string;
  role?: string;
  id?: string;
}) {
  const panel = useRef<HTMLElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([last]) => setMore(!last!.isIntersecting), {
      root: panel.current,
    });
    seen.observe(end.current!);
    return () => seen.disconnect();
  }, []);
  return (
    <section ref={panel} className={`setup-panel ${look}`} aria-labelledby={labelledBy} {...rest}>
      {children}
      <div ref={end} className="setup-end" />
      {more && (
        <button
          type="button"
          className="setup-more"
          onClick={() => panel.current!.scrollBy({ top: 0.7 * panel.current!.clientHeight })}
        >
          More below
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 9l7 7 7-7" />
          </svg>
        </button>
      )}
    </section>
  );
}

/** The groups on a phone. The arrow keys go from one to the next, as between tabs anywhere. */
function Tabs({ group, onChange }: { group: Group; onChange: (group: Group) => void }) {
  return (
    <div className="setup-tabs" role="tablist" aria-orientation="vertical" aria-label="Choices">
      {GROUPS.map((one, at) => (
        <button
          key={one}
          type="button"
          role="tab"
          id={`setup-tab-${one}`}
          aria-selected={one === group}
          aria-controls="setup-panel"
          tabIndex={one === group ? 0 : -1}
          onClick={() => onChange(one)}
          onKeyDown={({ key, currentTarget }) => {
            const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[key];
            if (!by) return;
            const next = (at + by + GROUPS.length) % GROUPS.length;
            onChange(GROUPS[next]!);
            (currentTarget.parentElement!.children[next] as HTMLElement).focus();
          }}
        >
          {one}
        </button>
      ))}
    </div>
  );
}

function TableChoices({ choice, onChange }: SetupProps) {
  const { decks, others, smallestBet } = choice;
  return (
    <>
      <Choice
        name="Decks"
        about="Fewer are easier to count"
        choices={DECKS}
        names={DECK_NAMES}
        value={decks}
        onChange={(next) => onChange({ ...choice, decks: next })}
      />
      <Choice
        name="Other players"
        about="More of them, more cards to count"
        choices={OTHERS}
        names={OTHERS_NAMES}
        value={others as (typeof OTHERS)[number]}
        onChange={(next) => onChange({ ...choice, others: next })}
      />
      <Choice
        name="Smallest bet"
        about={`You start with ${amountText(CHIPS_TO_BEGIN * smallestBet)}. There’s no maximum`}
        choices={SMALLEST_BETS}
        names={BET_NAMES}
        value={smallestBet}
        onChange={(next) => onChange({ ...choice, smallestBet: next })}
      />
      <PaceChoice about="Casino is the fastest. Tap waits for you" />
      <WatchingChoice about={watchingText(choice)} />
    </>
  );
}

const BET_NAMES = Object.fromEntries(SMALLEST_BETS.map((bet) => [bet, amountText(bet)])) as Record<
  (typeof SMALLEST_BETS)[number],
  string
>;

function RulesChoices({ choice, onChange }: SetupProps) {
  const { rulesFrom, own } = choice;
  const change = (rule: Partial<OwnRules>) => onChange({ ...choice, own: { ...own, ...rule } });
  const cost = costText(choice);
  return (
    <>
      <Choice
        name="House rules"
        about="A town’s rules and number of decks, or your own"
        choices={RULES_FROM}
        names={RULES_NAMES}
        value={rulesFrom}
        wide
        onChange={(from) => onChange(withRulesFrom(choice, from))}
      />
      {rulesFrom === 'own' ? (
        <>
          <Choice
            name="Blackjack pays"
            about="3 to 2 is a fair deal"
            choices={PAYS}
            names={PAYS_NAMES}
            value={own.blackjackPays}
            onChange={(blackjackPays) => change({ blackjackPays })}
          />
          {cost && (
            <p className="setup-cost" role="status">
              {cost}
            </p>
          )}
          <Choice
            name="Dealer on soft 17"
            about="That’s a 17 with an ace that counts as 11. Standing is better for you"
            choices={YES_NO}
            names={SOFT_17}
            value={own.dealerHitsSoft17 ? 'yes' : 'no'}
            onChange={(hits) => change({ dealerHitsSoft17: hits === 'yes' })}
          />
          <Choice
            name="Doubling"
            about="On anything, or only on a total of 10 or 11"
            choices={DOUBLE_ON}
            names={DOUBLE_NAMES}
            value={own.doubleOn}
            onChange={(doubleOn) => change({ doubleOn })}
          />
          <Choice
            name="Double after a split"
            about="Yes is better for you"
            choices={YES_NO}
            names={AFTER_SPLIT}
            value={own.doubleAfterSplit ? 'yes' : 'no'}
            onChange={(can) => change({ doubleAfterSplit: can === 'yes' })}
          />
        </>
      ) : (
        <ul className="setup-rules" aria-label="The rules">
          {rulesText(choice).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </>
  );
}

function HelpChoices({ choice, onChange }: SetupProps) {
  const { aids, asks } = choice;
  return (
    <>
      {AIDS.map((aid) => (
        <Choice
          key={aid}
          name={AID_NAMES[aid]}
          about={aid === 'bet advice' ? goodCountText(choice) : AIDS_ABOUT[aid]}
          choices={AID_SETTINGS}
          names={SETTING_NAMES}
          value={aids[aid]}
          onChange={(setting) => onChange({ ...choice, aids: { ...aids, [aid]: setting } })}
        />
      ))}
      <Choice
        name="Count checks"
        about="Between two hands: what’s the count?"
        choices={ASKS}
        names={ASK_NAMES}
        value={asks}
        wide
        onChange={(next) => onChange({ ...choice, asks: next })}
      />
    </>
  );
}

/** The same sizes at which the table changes its layout. */
const PHONE = '(max-width: 519.98px), (max-height: 519.98px)';

function usePhone(): boolean {
  return useSyncExternalStore(
    (changed) => {
      const query = window.matchMedia(PHONE);
      query.addEventListener('change', changed);
      return () => query.removeEventListener('change', changed);
    },
    () => window.matchMedia(PHONE).matches,
  );
}
