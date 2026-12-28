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
 * For a phone held sideways. The plays are under the right thumb, with the two that are used most
 * in the corner, and what helps is at the edges where no hand gets in the way.
 */
export function PhoneControls({
  placement,
  note,
  group,
  ...props
}: ControlsProps & {
  placement: Placement;
  note: string | null;
  /** Where the focus goes when the buttons change. */
  group: React.Ref<HTMLDivElement>;
}) {
  const { view, tapping } = props;
  const { keptFree } = placement.layout;
  const [corner, column] = keptFree.plays as [Area, Area];
  const [aids] = keptFree.aids as [Area];
  const [advice] = keptFree.advice as [Area];
  const [cash] = keptFree.cash as [Area];
  const spot = (area: Area, look: string, children: React.ReactNode) => (
    <Spot placement={placement} area={area} look={look}>
      {children}
    </Spot>
  );

  return (
    <>
      <div role="group" aria-label="Your move" tabIndex={-1} ref={group} className="moves">
        {view.step === 'bet' && (
          <>
            {spot(corner, 'row chips', <ChipKeys {...props} count={3} />)}
            {spot(
              column,
              'column',
              <>
                <ClearKey {...props} />
                <DealKey {...props} />
              </>,
            )}
          </>
        )}
        {view.step === 'insurance' &&
          spot(
            corner,
            'row',
            <AfterTaps {...props}>
              <InsuranceKeys {...props} />
            </AfterTaps>,
          )}
        {view.step === 'broke' && spot(corner, 'row', <BuyInKey {...props} />)}
        {view.step === 'watch' && tapping && spot(corner, 'row', <NextKey {...props} />)}
        {(view.step === 'play' || (view.step === 'watch' && !tapping)) && (
          <>
            {spot(
              corner,
              'row big',
              <AfterTaps {...props}>
                <PlayKey {...props} play="stand" />
                <PlayKey {...props} play="hit" />
              </AfterTaps>,
            )}
            {spot(
              column,
              'column',
              <>
                <PlayKey {...props} play="split" />
                <PlayKey {...props} play="double" />
              </>,
            )}
          </>
        )}
      </div>
      {spot(
        aids,
        'column plates',
        <>
          <ValuesPlate {...props} />
          <RunningPlate {...props} />
          <TruePlate {...props} />
        </>,
      )}
      {spot(advice, 'column advice', <AdvicePlate {...props} />)}
      {spot(
        cash,
        'money',
        <>
          <Cash {...props} />
          <p className="note">{note}</p>
        </>,
      )}
    </>
  );
}
