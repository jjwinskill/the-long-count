import { shape } from '../curve.ts';
import { Beam, Card, Glow, Wash } from './bits.tsx';
import type { Place } from './place.ts';

const DARK = '#120a0c';
const RIM = '#ffdf9e';

interface Month {
  name: string;
  days: number;
  /** The weekday of the 1st, with Sunday as 0. */
  first: number;
  /** How many days Earl has crossed off. */
  crossed: number;
}

const MARCH: Month = { name: 'MARCH 1964', days: 31, first: 0, crossed: 4 };
/** The days that a scene is on: Saturday the 21st, and Saturday the 28th. */
const MID_MARCH: Month = { ...MARCH, crossed: 20 };
const LATE_MARCH: Month = { ...MARCH, crossed: 27 };
const APRIL: Month = { name: 'APRIL 1964', days: 30, first: 3, crossed: 0 };

function Calendar({ x, y, month }: { x: number; y: number; month: Month }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(1.5)`}>
      <rect x={4} y={5} width={112} height={138} fill={DARK} opacity={0.5} />
      <rect width={112} height={138} fill="#e8c78d" />
      <rect width={112} height={34} fill="#8f2f22" />
      <text
        x={56}
        y={25}
        textAnchor="middle"
        fontFamily="Barlow Condensed, sans-serif"
        fontWeight={600}
        fontSize={22}
        fill="#ffe9bd"
      >
        {month.name}
      </text>
      {Array.from({ length: month.days }, (_, day) => {
        const cell = day + month.first;
        const [left, top] = [15 + (cell % 7) * 13.8, 51 + Math.floor(cell / 7) * 19];
        return (
          <g key={day}>
            <rect x={left - 5} y={top - 6} width={10} height={12} fill="#7a4526" opacity={0.35} />
            {day < month.crossed && (
              <path
                d={`M${left - 5},${top - 6}l10,12m0,-12l-10,12`}
                stroke="#8f2f22"
                strokeWidth={2.4}
              />
            )}
          </g>
        );
      })}
    </g>
  );
}

function Back({ month }: { month: Month }) {
  return (
    <>
      <Wash
        colors={[
          [0, '#3a1518'],
          [0.55, '#5d2419'],
          [1, '#1c0b0e'],
        ]}
      />
      {/* Striped wallpaper. */}
      {Array.from({ length: 26 }, (_, stripe) => (
        <rect
          key={stripe}
          x={-180 + stripe * 76}
          y={-120}
          width={30}
          height={700}
          fill="#000"
          opacity={0.1}
        />
      ))}
      <Glow
        x={800}
        y={170}
        r={900}
        tall={0.62}
        colors={[
          [0, '#ffc766', 1],
          [0.22, '#f39a45', 0.95],
          [0.5, '#bd4f28', 0.75],
          [0.8, '#6a2219', 0.35],
          [1, '#3a1518', 0],
        ]}
      />
      {/* The window: blinds, and a cold moon on the other side of them. */}
      <g>
        <rect x={196} y={58} width={260} height={300} fill={DARK} />
        <rect x={208} y={70} width={236} height={276} fill="#27505c" />
        <circle cx={386} cy={132} r={30} fill="#d9efe2" />
        <path d="M208,346V262Q250,226 296,250T392,258T444,250V346Z" fill="#0f2630" />
        {Array.from({ length: 15 }, (_, slat) => (
          <g key={slat}>
            <rect x={206} y={68 + slat * 18.6} width={240} height={9.5} fill="#1b0f11" />
            <rect
              x={206}
              y={68 + slat * 18.6}
              width={240}
              height={1.8}
              fill="#9ed0c6"
              opacity={0.7}
            />
          </g>
        ))}
        <path d="M250,66V350M402,66V350" stroke="#1b0f11" strokeWidth={3} />
        <rect x={184} y={352} width={284} height={14} fill={DARK} />
        <rect x={184} y={351} width={284} height={3} fill={RIM} opacity={0.8} />
      </g>
      <Calendar x={1016} y={120} month={month} />
      {/* A shelf, with a radio, two cups and a jar of matchsticks. */}
      <g fill={DARK}>
        <rect x={510} y={214} width={180} height={9} />
        <rect x={514} y={136} width={112} height={78} rx={9} />
        <path d="M608,138L642,58" stroke={DARK} strokeWidth={4} />
        <circle cx={642} cy={58} r={4.5} />
        <rect x={644} y={186} width={24} height={28} rx={3} />
        <path d="M668,192q12,0 12,9t-12,9" fill="none" stroke={DARK} strokeWidth={5} />
      </g>
      <path d="M514,190V145q0,-9 9,-9h94" fill="none" stroke={RIM} strokeWidth={3} />
      <path
        d="M526,152h48M526,161h48M526,170h48M526,179h48M526,188h48M526,197h48"
        stroke="#8a4526"
        strokeWidth={4}
      />
      <circle cx={600} cy={166} r={16} fill="#ffcf7a" />
      <circle cx={600} cy={166} r={16} fill="none" stroke="#5b2a1c" strokeWidth={3} />
      <path d="M600,166l8,-9" stroke="#5b2a1c" strokeWidth={3} strokeLinecap="round" />
      <circle cx={592} cy={198} r={5} fill="#8a4526" />
      <circle cx={609} cy={198} r={5} fill="#8a4526" />
      <rect x={510} y={213} width={180} height={2.5} fill={RIM} opacity={0.8} />
      {/* The refrigerator, humming. */}
      <path d="M1196,740V98q0,-34 36,-34h152q36,0 36,34v642z" fill={DARK} />
      <path
        d="M1197,560V98q0,-33 36,-33h152"
        fill="none"
        stroke={RIM}
        strokeWidth={4}
        opacity={0.85}
      />
      <path d="M1198,244h220" stroke="#5b2a1c" strokeWidth={5} />
      <path
        d="M1224,166v48M1224,270v72"
        stroke={RIM}
        strokeWidth={6}
        strokeLinecap="round"
        opacity={0.8}
      />
      {/* A door that sticks. */}
      <rect x={1476} y={40} width={210} height={700} fill="#170c0e" />
      <path d="M1477,740V41" stroke={RIM} strokeWidth={3} opacity={0.45} />
      <circle cx={1502} cy={392} r={9} fill="#b0763a" />
      {/* A stove with the coffee on. */}
      <g fill={DARK}>
        <path d="M-120,740V398h274v342z" />
        <path d="M34,396l-10,-74h62l-10,74z" />
        <path d="M26,330l-34,16 30,14z" />
        <path d="M86,334q26,4 22,28t-28,22" fill="none" stroke={DARK} strokeWidth={8} />
        <path d="M44,322q11,-16 22,0z" />
      </g>
      <path d="M-120,397H154V740" fill="none" stroke={RIM} strokeWidth={4} opacity={0.6} />
      <path d="M84,324l-10,70" stroke={RIM} strokeWidth={4} opacity={0.8} />
      <g className="life-steam">
        <path
          d={shape('50,304 62,262 44,226 66,176 60,226 76,262 58,304')}
          fill="#ffdf9e"
          opacity={0.32}
        />
      </g>
    </>
  );
}

/** The light from the lamp, which falls behind whoever is sitting there. */
function Near() {
  return <Beam points="744,88 856,88 1420,740 180,740" color="#ffd98c" strength={0.42} />;
}

/** The table, seen from the chair nobody mentions, and the lamp above it. */
function Front({ month }: { month: Month }) {
  return (
    <>
      <g className="life-sway">
        <path d="M800,-120V18" stroke={DARK} strokeWidth={6} />
        <path d="M776,16h48l54,66H722z" fill={DARK} />
        <path d="M776,16l-54,66" stroke={RIM} strokeWidth={3} opacity={0.6} />
        <ellipse cx={800} cy={83} rx={78} ry={9} fill="#fff1c4" />
        <circle cx={800} cy={88} r={17} fill="#fffaf0" />
        <Glow
          x={800}
          y={92}
          r={170}
          colors={[
            [0, '#fff3cf', 0.85],
            [0.3, '#ffd98c', 0.35],
            [1, '#ffd98c', 0],
          ]}
        />
      </g>
      <path d="M150,452H1450L1760,760H-160Z" fill="#1d0d0d" />
      <clipPath id="kitchen-table">
        <path d="M150,452H1450L1760,760H-160Z" />
      </clipPath>
      <g clipPath="url(#kitchen-table)">
        <Glow
          x={800}
          y={500}
          r={690}
          tall={0.2}
          colors={[
            [0, '#ffce7a', 0.95],
            [0.45, '#d9722f', 0.7],
            [0.8, '#7a2a1b', 0.3],
            [1, '#1d0d0d', 0],
          ]}
        />
      </g>
      {/* An oilcloth in checks, for as far as the light goes. */}
      <g opacity={0.17} fill="#3a0f0c">
        {Array.from({ length: 15 }, (_, column) => {
          const [near, far] = [-160 + column * 128, 150 + column * 86.7];
          return <path key={column} d={`M${far},452h43L${near + 64},760h-64z`} />;
        })}
        {[462, 488, 524, 572, 634].map((y, row) => (
          <rect key={y} x={-160} y={y} width={1920} height={9 + row * 6} />
        ))}
      </g>
      <path d="M150,452H1450" stroke={RIM} strokeWidth={4} />
      {/* The cards, and the stakes: matchsticks. By April they've moved on. */}
      {month !== APRIL && (
        <>
          <Card x={640} y={478} turn={-14} rank="5" light="#fff0cd" dark={DARK} />
          <Card x={694} y={486} turn={9} rank="6" red light="#fff0cd" dark={DARK} />
          <Card x={930} y={480} turn={-6} light="#fff0cd" dark="#8f2f22" />
          {[0, 14, 31, 52, 70].map((turn, index) => (
            <g
              key={turn}
              transform={`translate(${470 + index * 13} ${484 + (index % 3) * 6}) rotate(${turn - 30})`}
            >
              <path d="M0,0h44" stroke="#f0cf95" strokeWidth={4} />
              <circle cx={46} cy={0} r={4} fill="#c0392b" />
            </g>
          ))}
        </>
      )}
      {/* Your chair. It's empty, and it's yours. */}
      <g fill="#0b0506">
        <path d="M560,760Q548,640 566,604Q584,582 700,578Q816,582 834,604Q852,640 840,760H806V640H594V760Z" />
        <path d="M594,676H806V704H594ZM640,640h20v120h-20zM690,640h20v120h-20zM740,640h20v120h-20z" />
      </g>
      <path
        d="M556,690Q552,628 566,604Q584,582 700,578Q816,582 834,604"
        fill="none"
        stroke={RIM}
        strokeWidth={3.5}
        opacity={0.75}
      />
      {/* An ashtray with a history. */}
      <ellipse cx={1120} cy={486} rx={54} ry={15} fill={DARK} />
      <ellipse cx={1120} cy={481} rx={54} ry={14} fill="#6b2c1d" />
      <ellipse cx={1120} cy={482} rx={40} ry={9} fill={DARK} />
      <path d="M1124,482l52,-15" stroke="#fff0cd" strokeWidth={7} strokeLinecap="round" />
      <path d="M1170,469l8,-2" stroke="#c98a4a" strokeWidth={7} strokeLinecap="round" />
      <path
        d="M1120,483l5,-1.5"
        stroke="#ff7a3c"
        strokeWidth={7}
        strokeLinecap="round"
        className="life-ember"
      />
      <g className="life-smoke">
        <path
          d={shape(
            '1118,474 1134,424 1116,374 1144,314 1126,254 1132,314 1126,374 1144,424 1126,474',
          )}
          fill="#ffe7b8"
          opacity={0.4}
        />
      </g>
    </>
  );
}

export const kitchen: Place = {
  name: 'Earl’s kitchen',
  light: {
    ink: '#0e080a',
    rim: RIM,
    paper: '#fbe6ba',
    shade: '#7a4a35',
    accent: '#d2452c',
    from: -1,
  },
  haze: '#5d2419',
  floor: 780,
  size: 0.8,
  back: () => <Back month={MARCH} />,
  near: Near,
  table: true,
  front: () => <Front month={MARCH} />,
  crowd: [],
};

/** The same room two weeks on, and three. Nothing but the calendar has changed. */
export const kitchenInMidMarch: Place = {
  ...kitchen,
  name: 'Earl’s kitchen, in the middle of March',
  back: () => <Back month={MID_MARCH} />,
};
export const kitchenInLateMarch: Place = {
  ...kitchen,
  name: 'Earl’s kitchen, at the end of March',
  back: () => <Back month={LATE_MARCH} />,
};

/** The same room a few weeks on, with another calendar and nothing on the table. */
export const kitchenInApril: Place = {
  ...kitchen,
  name: 'Earl’s kitchen, in April',
  back: () => <Back month={APRIL} />,
  front: () => <Front month={APRIL} />,
};
