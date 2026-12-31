import { shape } from '../curve.ts';
import { Card, Glow, Neon, Wash } from './bits.tsx';
import type { Place } from './place.ts';

const DARK = '#0b0a14';
const RIM = '#ff9d8a';
const LAMP = '#ffd9a0';
const PINK = '#ff4f6d';
const TEAL = '#5fd6cf';

/** Two decks, squared up by somebody who does that without looking. */
function Deck({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-44,0v26l40,16v-26z" fill="#c9a184" />
      <path d="M-4,16v26l52,-14v-26z" fill="#f7dfc4" />
      {[6, 12, 18].map((down) => (
        <path
          key={down}
          d={`M-44,${down}l40,16l52,-14`}
          fill="none"
          stroke="#7a4a44"
          strokeWidth={1.6}
        />
      ))}
      <path d="M-44,0L6,-13L48,2L-4,16Z" fill="#8c2438" stroke="#f7dfc4" strokeWidth={2.5} />
    </g>
  );
}

function Back() {
  return (
    <>
      <Wash
        colors={[
          [0, '#141329'],
          [0.55, '#2b1c39'],
          [1, '#0d0b17'],
        ]}
      />
      {/* Wallpaper that was cheerful in 1951. */}
      <g fill="#000" opacity={0.14}>
        {Array.from({ length: 13 }, (_, column) =>
          Array.from({ length: 6 }, (_, row) => (
            <path
              key={`${column}-${row}`}
              d={`M${-150 + column * 150 + (row % 2) * 75},${-60 + row * 104}l26,34l-26,34l-26,-34z`}
            />
          )),
        )}
      </g>
      {/* What the sign outside does to the room. */}
      <Glow
        x={1130}
        y={220}
        r={860}
        tall={0.7}
        colors={[
          [0, '#ff6d7c', 0.95],
          [0.25, '#c43a5c', 0.8],
          [0.55, '#6b2550', 0.55],
          [1, '#141329', 0],
        ]}
      />
      {/* The window, with the blinds up: the sign, a parking lot, and hills with snow on them. */}
      <g>
        <rect x={866} y={36} width={470} height={318} fill={DARK} />
        <rect x={880} y={50} width={442} height={290} fill="#1b2a4d" />
        <path
          d={shape(
            '880,262* 952,196* 1004,232 1072,164* 1140,226 1196,190* 1322,256* 1322,340* 880,340*',
          )}
          fill="#101a33"
        />
        <path
          d="M932,214l20,-18l18,14l-14,4zM1048,186l24,-22l22,20l-18,2zM1178,204l18,-14l20,10l-16,6z"
          fill="#b9cbe6"
        />
        <path d="M880,308H1322V340H880Z" fill="#090d1c" />
        {/* Two cars, asleep. */}
        <path d="M902,316q4,-14 26,-15l12,-11h34l16,11q22,2 24,15z" fill={DARK} />
        <path d="M1206,318q4,-15 28,-16l12,-12h36l18,12q22,2 22,16z" fill={DARK} />
        <path d="M940,290h34M1246,290h36" stroke={RIM} strokeWidth={2.5} />
        {/* The pole and the sign. */}
        <path d="M1100,340V172" stroke={DARK} strokeWidth={12} />
        <rect x={994} y={76} width={212} height={104} rx={14} fill={DARK} />
        <Neon x={1100} y={132} size={52} color={PINK} spacing={0.12}>
          MOTEL
        </Neon>
        <Neon x={1100} y={167} size={24} color={TEAL} spacing={0.14} className="life-flicker">
          VACANCY
        </Neon>
        <path d="M1101,50V340" stroke={DARK} strokeWidth={7} />
        <rect x={850} y={346} width={502} height={16} fill={DARK} />
        <rect x={850} y={345} width={502} height={3} fill={RIM} opacity={0.9} />
      </g>
      {/* Curtains, held back with a cord. */}
      <g fill="#3b1430">
        <path d={shape('838,18* 900,18* 896,120 862,232 872,392* 826,392*')} />
        <path d={shape('1364,18* 1302,18* 1306,120 1340,232 1330,392* 1376,392*')} />
      </g>
      <path d="M826,20H1376" stroke={DARK} strokeWidth={9} strokeLinecap="round" />
      <path
        d="M896,22q-2,104 -33,210M1306,22q2,104 33,210"
        fill="none"
        stroke={RIM}
        strokeWidth={3}
        opacity={0.7}
      />
      {/* The door: a chain, a number, and a card with the rules of the house. */}
      <g>
        <rect x={-60} y={26} width={236} height={720} fill={DARK} />
        <rect x={-44} y={42} width={204} height={704} fill="#1d1526" />
        <path d="M160,746V42" stroke={RIM} strokeWidth={3} opacity={0.55} />
        <circle cx={136} cy={396} r={9} fill="#c98a5c" />
        <path
          d="M118,340q22,16 48,2"
          fill="none"
          stroke="#c98a5c"
          strokeWidth={4}
          strokeDasharray="5 4"
        />
        <rect x={30} y={152} width={62} height={80} rx={3} fill="#c9a184" opacity={0.75} />
        <path d="M40,170h42M40,182h42M40,194h30M40,206h36" stroke="#4a2b33" strokeWidth={3} />
      </g>
      {/* A lamp on a dresser, and a telephone that nobody has called yet. */}
      <Glow
        x={330}
        y={196}
        r={330}
        colors={[
          [0, LAMP, 0.95],
          [0.35, '#e08a4e', 0.5],
          [1, '#e08a4e', 0],
        ]}
      />
      <g fill={DARK}>
        <path d="M214,350H616V700H214Z" />
        <path d="M290,238H370L346,166H314Z" fill="#ffe7c0" />
        <path d="M324,238h12l4,70q18,8 22,42h-64q4,-34 22,-42z" />
        <path d="M470,350l10,-34q34,-14 68,0l10,34z" />
        <path d="M462,312q52,-34 104,0l-8,12q-6,-10 -20,-10h-48q-14,0 -20,10z" />
      </g>
      <circle cx={514} cy={334} r={11} fill="#5d3c40" />
      <path d="M214,350H616" stroke={LAMP} strokeWidth={4} opacity={0.85} />
      <path d="M214,440H616M214,530H616" stroke="#2e2136" strokeWidth={5} />
      <path d="M404,396h24M404,486h24" stroke={LAMP} strokeWidth={5} opacity={0.6} />
      {/* A suitcase on the bed. She hasn't unpacked, and she won't. */}
      <g>
        <path d="M1384,740V404q0,-20 24,-20h340v356z" fill={DARK} />
        <path
          d={shape('1330,740* 1330,508 1360,476 1500,470 1800,474* 1800,740*')}
          fill="#24162c"
        />
        <path
          d="M1332,560V508q0,-30 34,-32l140,-6"
          fill="none"
          stroke={RIM}
          strokeWidth={3}
          opacity={0.6}
        />
        <rect x={1412} y={392} width={214} height={86} rx={10} fill="#17101d" />
        <path
          d="M1484,392v-12q0,-10 10,-10h44q10,0 10,10v12"
          fill="none"
          stroke="#17101d"
          strokeWidth={9}
        />
        <path
          d="M1413,470v-68q0,-10 10,-10h190"
          fill="none"
          stroke={RIM}
          strokeWidth={3}
          opacity={0.8}
        />
        <path d="M1462,392v86M1576,392v86" stroke="#5d3c40" strokeWidth={6} />
      </g>
    </>
  );
}

/** Her table, from the chair that nobody asked you to take. */
function Front() {
  return (
    <>
      <path d="M150,452H1450L1760,760H-160Z" fill="#160d18" />
      <clipPath id="motel-table">
        <path d="M150,452H1450L1760,760H-160Z" />
      </clipPath>
      <g clipPath="url(#motel-table)">
        <Glow
          x={800}
          y={500}
          r={690}
          tall={0.2}
          colors={[
            [0, '#ffc89a', 0.85],
            [0.45, '#b4556a', 0.6],
            [0.8, '#4c2347', 0.35],
            [1, '#160d18', 0],
          ]}
        />
      </g>
      <path d="M150,452H1450" stroke={RIM} strokeWidth={4} />
      <Deck x={700} y={486} />
      <Deck x={820} y={486} />
      <Card x={952} y={486} turn={-8} rank="K" light="#ffe9d2" dark={DARK} />
      <Card x={574} y={484} turn={12} rank="4" red light="#ffe9d2" dark={DARK} />
      {/* An ashtray, and only one glass. */}
      <ellipse cx={1132} cy={488} rx={52} ry={14} fill={DARK} />
      <ellipse cx={1132} cy={483} rx={52} ry={13} fill="#5a2440" />
      <ellipse cx={1132} cy={484} rx={38} ry={8} fill={DARK} />
      <path d="M1136,484l48,-14" stroke="#ffe9d2" strokeWidth={6} strokeLinecap="round" />
      <path
        d="M1132,485l5,-1.5"
        stroke="#ff7a3c"
        strokeWidth={6}
        strokeLinecap="round"
        className="life-ember"
      />
      <g className="life-smoke">
        <path
          d={shape(
            '1130,476 1146,426 1128,376 1156,316 1138,256 1144,316 1138,376 1156,426 1138,476',
          )}
          fill="#ffd3c4"
          opacity={0.36}
        />
      </g>
      <path d="M404,430l7,62q22,9 44,0l7,-62z" fill="#ffd3c4" opacity={0.28} />
      <path d="M408,462l3,30q22,9 44,0l3,-30q-25,8 -50,0z" fill="#d98a4a" opacity={0.85} />
      <ellipse cx={433} cy={430} rx={29} ry={6} fill="none" stroke="#ffe9d2" strokeWidth={2.5} />
    </>
  );
}

export const motel: Place = {
  name: 'Lorraine’s motel room',
  light: {
    ink: '#09070f',
    rim: RIM,
    paper: '#ffe4cf',
    shade: '#6d3f55',
    accent: '#ff4f6d',
    from: 1,
  },
  haze: '#4a2148',
  floor: 780,
  size: 0.8,
  back: Back,
  table: true,
  front: Front,
  crowd: [],
};
