import type { Area } from '../../table/geometry.ts';
import type { Placement } from '../../table/table-screen.ts';
import {
  AdvicePlate,
  AfterTaps,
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
import { Spot } from './Spot.tsx';

/**
 * For a big window, with a mouse or a keyboard. Everything is in one bar below the table, each
 * button says which key does the same, and a line above them explains what's under the pointer.
 */
export function DesktopControls({
  placement,
  note,
  group,
  ...props
}: ControlsProps & {
  placement: Placement;
  note: string | null;
  group: React.Ref<HTMLDivElement>;
}) {
  const { view, tapping } = props;
  const { keptFree } = placement.layout;
  const [plays] = keptFree.plays as [Area];
  const [aids] = keptFree.aids as [Area];
  const [advice] = keptFree.advice as [Area];
  const [cash] = keptFree.cash as [Area];
  return (
    <>
      <Spot placement={placement} area={plays} look="bar">
        <p className="note">{note}</p>
        <div role="group" aria-label="Your move" tabIndex={-1} ref={group} className="moves row">
          {view.step === 'bet' && (
            <>
              <ChipKeys {...props} count={4} />
              <ClearKey {...props} />
              <DealKey {...props} />
            </>
          )}
          {view.step === 'insurance' && (
            <AfterTaps {...props}>
              <InsuranceKeys {...props} />
            </AfterTaps>
          )}
          {view.step === 'broke' && <BuyInKey {...props} />}
          {view.step === 'watch' && tapping && <NextKey {...props} />}
          {(view.step === 'play' || (view.step === 'watch' && !tapping)) && (
            <AfterTaps {...props}>
              <PlayKey {...props} play="hit" />
              <PlayKey {...props} play="stand" />
              <PlayKey {...props} play="double" />
              <PlayKey {...props} play="split" />
            </AfterTaps>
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
    </>
  );
}
