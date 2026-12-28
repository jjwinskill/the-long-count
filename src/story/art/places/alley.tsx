import { limb, shape } from '../curve.ts';
import { Beam, Glow, Wash } from './bits.tsx';
import type { Place } from './place.ts';

const DARK = '#03090b';
const MIST = '#c9f2de';
const WARM = '#ffb765';

/** Bricks on a wall that runs away from us, lit by whatever is at the far end. */
function Bricks({ left }: { left: boolean }) {
  const rows = 22;
  // From the edge of the stage to the far corner, in depth.
  const x = (depth: number) => (left ? -200 + 800 * depth : 1800 - 790 * depth);
  const y = (row: number, depth: number) => {
    const [near, far] = [-140 + (row / rows) * 1060, 96 + (row / rows) * 474];
    return near + (far - near) * depth;
  };
  return (
    <g fill={MIST}>
      {Array.from({ length: rows }, (_, row) =>
        Array.from({ length: 11 }, (_, brick) => {
          // Bricks get narrower with distance, and most of them are too dark to see.
          const depth = (at: number) => 1 - (1 - Math.min(1, at / 11.5)) ** 1.7;
          const from = depth(brick + (row % 2) * 0.5);
          const to = depth(brick + (row % 2) * 0.5 + 0.9);
          const lit = ((row * 7 + brick * 13 + (left ? 3 : 0)) % 5) / 5;
          return (
            <path
              key={`${row}-${brick}`}
              d={`M${x(from)},${y(row + 0.08, from)}L${x(to)},${y(row + 0.08, to)}L${x(to)},${y(row + 0.86, to)}L${x(from)},${y(row + 0.86, from)}Z`}
              opacity={0.02 + 0.13 * to * to * (0.4 + lit)}
            />
          );
        }),
      )}
    </g>
  );
}

function Can({ x, y, lid = 0 }: { x: number; y: number; lid?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-46,-128L-40,0Q0,14 40,0L46,-128Z" fill={DARK} />
      <g transform={`rotate(${lid} -46 -128)`}>
        <path d="M-54,-128Q0,-160 54,-128Q0,-114 -54,-128Z" fill={DARK} />
        <path d="M-12,-146q12,-14 24,0" fill="none" stroke={DARK} strokeWidth={6} />
        <path d="M-10,-146Q26,-146 54,-129" fill="none" stroke={MIST} strokeWidth={4} />
      </g>
      <path d="M44,-122L39,-4M24,-120L21,-2" stroke={MIST} strokeWidth={3.5} opacity={0.75} />
    </g>
  );
}

function Back() {
  return (
    <>
      <Wash
        colors={[
          [0, '#04100f'],
          [0.5, '#0f3338'],
          [1, '#03090b'],
        ]}
      />
      <Glow
        x={806}
        y={330}
        r={760}
        tall={0.72}
        colors={[
          [0, '#eafff0', 1],
          [0.16, '#b9ecd6', 0.95],
          [0.4, '#4f9c97', 0.75],
          [0.75, '#164247', 0.4],
          [1, '#0f3338', 0],
        ]}
      />
      {/* The street at the far end: a hotel on the hill, and one lamp. */}
      <path
        d="M590,470v-60h30v-46h26v-52h20v-30h34v30h22v52h30v40h24v-22h20v22h40v-60h16v-40h22v40h18v60h30v-30h44v30h40v66z"
        fill="#3f8783"
        opacity={0.6}
      />
      {[0, 1, 2, 3, 4, 5].map((lit) => (
        <rect
          key={lit}
          x={628 + ((lit * 53) % 210)}
          y={372 + ((lit * 29) % 60)}
          width={7}
          height={10}
          fill={WARM}
          opacity={0.9}
        />
      ))}
      <path
        d={shape('560,480 640,440 740,456 860,430 960,452 1060,430 1060,560 560,560')}
        fill="#1f5b5c"
        opacity={0.75}
      />
      <path d="M914,560V300q0,-26 -28,-26" fill="none" stroke="#0a2224" strokeWidth={7} />
      <circle cx={884} cy={284} r={13} fill="#fffbe8" />
      <Glow
        x={884}
        y={284}
        r={90}
        colors={[
          [0, '#fffbe8', 0.9],
          [1, '#fffbe8', 0],
        ]}
      />
      {/* Wet ground, shining all the way back. */}
      <path d="M590,548H1020L1800,900H-200Z" fill="#071a1d" />
      <path d="M690,548H926L1220,900H420Z" fill={MIST} opacity={0.2} />
      <path d="M760,548H862L960,900H660Z" fill={MIST} opacity={0.42} />
      {[
        [700, 610, 120],
        [960, 640, 90],
        [600, 700, 170],
        [1090, 720, 140],
        [820, 666, 80],
      ].map(([x, y, r]) => (
        <ellipse key={x} cx={x} cy={y} rx={r} ry={r! * 0.12} fill={MIST} opacity={0.3} />
      ))}
      {/* The walls. */}
      <path d="M-200,-140L602,92V566L-200,920Z" fill={DARK} />
      <path d="M1800,-140L1008,92V566L1800,920Z" fill={DARK} />
      <Bricks left />
      <Bricks left={false} />
      <path d="M602,92V566" stroke={MIST} strokeWidth={4} opacity={0.8} />
      <path d="M1008,92V566" stroke={MIST} strokeWidth={4} opacity={0.8} />
      {/* A fire escape. */}
      <g stroke={DARK} fill="none" strokeLinecap="square">
        <path
          d="M250,-60V212H640M250,164H640M640,164V212M300,164V212M360,164V212M420,164V212M480,164V212M540,164V212M596,164V212"
          strokeWidth={6}
        />
        <path d="M250,214H652" strokeWidth={13} />
        <path d="M600,212L420,-80M636,212L456,-80" strokeWidth={7} />
        {Array.from({ length: 9 }, (_, step) => (
          <path key={step} d={`M${600 - step * 20},${212 - step * 32}h36`} strokeWidth={6} />
        ))}
        <path d="M566,214V346M604,214V346M566,246H604M566,278H604M566,310H604" strokeWidth={6} />
      </g>
      <path d="M602,206H652M640,166V206" stroke={MIST} strokeWidth={3} />
      {/* The back door, and the bulb that's meant to make it safe. */}
      <Glow
        x={1216}
        y={250}
        r={300}
        colors={[
          [0, '#ffd9a0', 0.85],
          [0.3, '#e08a3c', 0.45],
          [1, '#e08a3c', 0],
        ]}
      />
      <path d="M1130,300L1322,276V716L1130,628Z" fill="#1c0f0a" />
      <path d="M1142,314L1310,294V694L1142,618Z" fill="#46200f" />
      <path d="M1130,300L1322,276" stroke={WARM} strokeWidth={5} />
      <path d="M1130,300V628" stroke={WARM} strokeWidth={3} opacity={0.7} />
      <path d="M1160,342L1290,328V452L1160,446Z" fill="#2b130b" />
      <circle cx={1158} cy={476} r={8} fill={WARM} />
      <path d="M1196,206h40l22,40h-84z" fill={DARK} />
      <path d="M1230,206q0,-24 40,-24" fill="none" stroke={DARK} strokeWidth={7} />
      <circle cx={1216} cy={250} r={14} fill="#fff6dc" />
      <Beam points="1186,250 1246,250 1390,760 1010,700" color={WARM} strength={0.4} />
      <text
        x={1226}
        y={398}
        textAnchor="middle"
        transform="rotate(-5 1226 398)"
        fontFamily="Barlow Condensed, sans-serif"
        fontWeight={600}
        fontSize={27}
        letterSpacing={2}
        fill="#d98a48"
      >
        KITCHEN
      </text>
      <Can x={420} y={690} />
      <Can x={318} y={724} lid={-24} />
      <g fill={DARK}>
        <path d="M1420,770V620H1580V770Z" />
        <path d="M1448,620V500H1590V620Z" />
      </g>
      <path
        d="M1421,770V621H1448M1449,620V501H1590M1421,694H1580M1449,560H1590"
        fill="none"
        stroke={WARM}
        strokeWidth={3.5}
        opacity={0.55}
      />
      {/* Hot Springs: the drains steam all year. */}
      {[
        [640, 470, 150, 1.1],
        [700, 330, 120, 1.2],
        [960, 480, 150, 1],
        [1000, 360, 110, 1.3],
      ].map(([x, y, r, tall]) => (
        <Glow
          key={x}
          x={x!}
          y={y!}
          r={r!}
          tall={tall}
          className="life-steam"
          colors={[
            [0, MIST, 0.4],
            [0.6, MIST, 0.16],
            [1, MIST, 0],
          ]}
        />
      ))}
      <path d={limb('560,606,8 660,604,10 760,606,8')} fill={DARK} />
      <path d="M570,603H750" stroke={MIST} strokeWidth={2.5} strokeDasharray="14 9" opacity={0.7} />
    </>
  );
}

export const alley: Place = {
  name: 'Behind the club in Hot Springs',
  light: {
    ink: '#03080a',
    rim: '#d4ffe9',
    paper: '#e2fff0',
    shade: '#35706e',
    accent: '#ff9a4d',
    from: 1,
  },
  haze: '#3c8581',
  floor: 668,
  size: 0.58,
  shadows: true,
  back: Back,
  crowd: [],
};
