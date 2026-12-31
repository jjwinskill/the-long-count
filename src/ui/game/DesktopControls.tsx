import type { Area } from '../../table/geometry.ts';
import type { Placement } from '../../table/table-screen.ts';
import {
  AdvicePlate,
  BuyInKey,
  Cash,
  ChipKeys,
  ClearKey,
  DealKey,
  InsuranceKeys,
  NextKey,
  PlayKey,
  RunningPlate,
  TruePlate,
  ValuesPlate,
  type ControlsProps,
} from './controls.tsx';
import { LEVERS } from '../../heat/heat.ts';
import { AtOnce } from './AtOnce.tsx';
import { areUrgent, LeverKeys } from './levers.tsx';
import { Dealer } from './Dealer.tsx';
import { hintToBet } from './wording.ts';
import { Pit } from './Pit.tsx';
import { Spot } from './Spot.tsx';

/**
 * For a big window, with a mouse or a keyboard. Everything is in one bar below the table, each
 * button says which key does the same, and a line above them explains what's under the pointer.
 */
export function DesktopControls({
  placement,
  note,
  leverNote,
  group,
  ...props
}: ControlsProps & {
  placement: Placement;
  note: string | null;
  leverNote: string | null;
  group: React.Ref<HTMLDivElement>;
}) {
  const { view, answer, tapping } = props;
  const { keptFree } = placement.layout;
  const [plays] = keptFree.plays as [Area];
  const [aids] = keptFree.aids as [Area];
  const [advice] = keptFree.advice as [Area];
  const [cash] = keptFree.cash as [Area];
  const [levers] = keptFree.levers as [Area];
  const [pit] = keptFree.notes as [Area];
  const [beside] = keptFree.answer as [Area];
  return (
    <>
      <Spot placement={placement} area={plays} look="bar">
        <p className="note">{note ?? hintToBet(view, props.money, false)}</p>
        <div role="group" aria-label="Your move" tabIndex={-1} ref={group} className="moves row">
          {view.step === 'bet' && (
            <>
              <ChipKeys {...props} count={4} />
              <ClearKey {...props} />
              <DealKey {...props} />
            </>
          )}
          {view.step === 'insurance' && <InsuranceKeys {...props} />}
          {view.step === 'broke' && <BuyInKey {...props} />}
          {view.step === 'watch' && tapping && <NextKey {...props} />}
          {(view.step === 'play' || (view.step === 'watch' && !tapping)) && (
            <>
              <PlayKey {...props} play="hit" />
              <PlayKey {...props} play="stand" />
              <PlayKey {...props} play="double" />
              <PlayKey {...props} play="split" />
            </>
          )}
        </div>
      </Spot>
      <Spot placement={placement} area={aids} look="row plates">
        <ValuesPlate {...props} />
        <RunningPlate {...props} />
        <TruePlate {...props} />
      </Spot>
      <Spot placement={placement} area={advice} look="row advice">
        <AdvicePlate {...props} />
      </Spot>
      <Spot placement={placement} area={cash} look="money">
        <Cash {...props} />
      </Spot>
      {/* In the same place, so one at a time. */}
      {answer ? (
        <Spot placement={placement} area={beside} look="answer">
          <AtOnce {...answer} />
        </Spot>
      ) : (
        view.dealer && (
          <Spot placement={placement} area={pit} look="pit">
            <Dealer {...view.dealer} />
          </Spot>
        )
      )}
      {view.heat && (
        <>
          <Spot placement={placement} area={pit} look="pit">
            <Pit heat={view.heat} boss={props.boss} player="left" />
          </Spot>
          <Spot
            placement={placement}
            area={levers}
            look={`row levers ${areUrgent(view) ? 'urgent' : ''}`}
          >
            <p className="lever-note">{leverNote}</p>
            <LeverKeys {...props} only={LEVERS} />
          </Spot>
        </>
      )}
    </>
  );
}
