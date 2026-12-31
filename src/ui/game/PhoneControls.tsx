import type { Area } from '../../table/geometry.ts';
import type { Placement } from '../../table/table-screen.ts';
import {
  AdvicePlate,
  BuyInKey,
  Cash,
  ChipKeys,
  ClearKey,
  countPlayText,
  DealKey,
  InsuranceKeys,
  NextKey,
  PlayKey,
  RunningPlate,
  TruePlate,
  ValuesPlate,
  type ControlsProps,
} from './controls.tsx';
import { AtOnce } from './AtOnce.tsx';
import { areUrgent, hintAboutLevers, LeverKeys } from './levers.tsx';
import { Dealer } from './Dealer.tsx';
import { hintToBet } from './wording.ts';
import { Pit } from './Pit.tsx';
import { NO_HIGHER, Spot } from './Spot.tsx';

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
  const { view, answer, tapping } = props;
  const { keptFree } = placement.layout;
  const [corner, column] = keptFree.plays as [Area, Area];
  const [aids] = keptFree.aids as [Area];
  const [advice] = keptFree.advice as [Area];
  const [cash] = keptFree.cash as [Area];
  const [leverColumn, leverCorner] = keptFree.levers as [Area, Area];
  const [pit] = keptFree.notes as [Area];
  const [beside] = keptFree.answer as [Area];
  // On the narrowest phones only two are big enough for a thumb.
  const chips = Math.min(3, Math.max(2, Math.floor((corner.w * placement.scale) / 45)));
  const least = new Map<Area, number>([
    [advice, NO_HIGHER.advice],
    [column, NO_HIGHER.column],
    [corner, NO_HIGHER.corner],
    [leverColumn, NO_HIGHER.levers],
  ]);
  const spot = (area: Area, look: string, children: React.ReactNode) => (
    <Spot placement={placement} area={area} look={look} noHigher={least.get(area) ?? 0}>
      {children}
    </Spot>
  );

  return (
    <>
      <div role="group" aria-label="Your move" tabIndex={-1} ref={group} className="moves">
        {view.step === 'bet' && (
          <>
            {spot(corner, 'row chips', <ChipKeys {...props} count={chips} />)}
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
        {view.step === 'insurance' && spot(corner, 'row', <InsuranceKeys {...props} />)}
        {view.step === 'broke' && spot(corner, 'row', <BuyInKey {...props} />)}
        {view.step === 'watch' && tapping && spot(corner, 'row', <NextKey {...props} />)}
        {(view.step === 'play' || (view.step === 'watch' && !tapping)) && (
          <>
            {spot(
              corner,
              'row big',
              <>
                <PlayKey {...props} play="stand" />
                <PlayKey {...props} play="hit" />
              </>,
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
          <p className="note">
            {note ??
              hintAboutLevers(view) ??
              hintToBet(view, props.money, true) ??
              countPlayText(view)}
          </p>
        </>,
      )}
      {/* In the same place, so one at a time. */}
      {answer
        ? spot(beside, 'answer', <AtOnce {...answer} />)
        : view.dealer && spot(pit, 'pit', <Dealer {...view.dealer} />)}
      {view.heat && (
        <>
          {spot(pit, 'pit', <Pit heat={view.heat} boss={props.boss} player="right" />)}
          {spot(
            leverColumn,
            `column levers ${areUrgent(view) ? 'urgent' : ''}`,
            <LeverKeys {...props} only={['walk away', 'sit out', 'tip']} />,
          )}
          {spot(
            leverCorner,
            `row levers ${areUrgent(view) ? 'urgent' : ''}`,
            <LeverKeys {...props} only={['drink']} />,
          )}
        </>
      )}
    </>
  );
}
