import { useEffect, useState } from 'react';
import type { Placement, TableScreen } from '../table/table-screen.ts';
import type { Situation } from './situation.ts';
import { Table } from './Table.tsx';
import './ChosenTable.css';

/** Deals one chosen situation, then leaves it there to be looked at. */
export function ChosenTable({ situation }: { situation: Situation }) {
  const [screen, setScreen] = useState<TableScreen | null>(null);
  const { rules, before, events, pace, reduceMotion, still, areas } = situation;

  const deal = (open: TableScreen) => {
    open.showNow(before);
    open.play(events);
    if (still) open.skip();
    setScreen(open);
  };

  return (
    <div onPointerDown={() => screen?.tap()}>
      <Table rules={rules} pace={pace} reduceMotion={reduceMotion} onOpen={deal}>
        {areas && screen && <Areas screen={screen} />}
      </Table>
    </div>
  );
}

const NAMES = {
  plays: 'Hit, stand, double, split, and chips between hands',
  levers: 'Walk, sit out, tip, drink',
  aids: 'Count and decks left',
  cash: 'Cash',
  notes: 'The pit boss',
  menu: 'Menu',
};

/** Outlines the parts of the table that are kept free for the controls. */
function Areas({ screen }: { screen: TableScreen }) {
  const [placement, setPlacement] = useState<Placement>(screen.placement);
  useEffect(() => screen.onPlaced(setPlacement), [screen]);
  const { layout, scale, x, y } = placement;
  return Object.entries(layout.keptFree).flatMap(([name, areas]) =>
    areas.map((area, index) => (
      <div
        key={`${name}-${index}`}
        className="area"
        style={{
          left: area.x * scale + x,
          top: area.y * scale + y,
          width: area.w * scale,
          height: area.h * scale,
        }}
      >
        {index === 0 && NAMES[name as keyof typeof NAMES]}
      </div>
    )),
  );
}
