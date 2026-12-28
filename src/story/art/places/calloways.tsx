import { Beam, Bulbs, Glow, Wash } from './bits.tsx';
import type { Place } from './place.ts';

const DARK = '#07050e';
const GOLD = '#f3c667';
const BRIGHT = '#ffeebc';

function Column({ x, w }: { x: number; w: number }) {
  const flip = x < 800 ? 1 : -1;
  return (
    <g>
      <path d={`M${x - w / 2},-120h${w}V640h${-w}z`} fill={DARK} />
      <path d={`M${x + flip * w * 0.42},-120V636`} stroke={GOLD} strokeWidth={5} opacity={0.95} />
      <path
        d={`M${x + flip * w * 0.2},-120V636M${x - flip * w * 0.02},-120V636`}
        stroke={GOLD}
        strokeWidth={3}
        opacity={0.3}
      />
      <path d={`M${x - w * 0.68},40h${w * 1.36}l${-w * 0.16},34h${-w * 1.04}z`} fill={DARK} />
      <path d={`M${x - w * 0.68},40h${w * 1.36}`} stroke={BRIGHT} strokeWidth={4} />
      <path d={`M${x - w * 0.68},640h${w * 1.36}v-34h${-w * 1.36}z`} fill={DARK} />
      <path d={`M${x - w * 0.68},606h${w * 1.36}`} stroke={GOLD} strokeWidth={4} />
    </g>
  );
}

/** Six hundred pounds of crystal, and one chain. */
function Chandelier() {
  const tiers = [
    { y: 118, half: 176, count: 13 },
    { y: 82, half: 120, count: 9 },
    { y: 50, half: 66, count: 5 },
  ];
  return (
    <g>
      <Glow
        x={800}
        y={96}
        r={420}
        tall={0.62}
        colors={[
          [0, '#fff4cf', 0.9],
          [0.4, '#f3c667', 0.4],
          [1, '#f3c667', 0],
        ]}
      />
      <path d="M800,-120V60" stroke={DARK} strokeWidth={9} />
      {tiers.map(({ y, half, count }) => (
        <g key={y}>
          <path
            d={`M${800 - half},${y}Q800,${y + 34} ${800 + half},${y}`}
            fill="none"
            stroke={DARK}
            strokeWidth={8}
          />
          {Array.from({ length: count }, (_, drop) => {
            const at = (drop / (count - 1)) * 2 - 1;
            const [x, top] = [800 + at * half, y + 17 * (1 - at * at)];
            return (
              <g key={drop}>
                <path
                  d={`M${x},${top}v18l-5,11 5,14 5,-14 -5,-11`}
                  fill={BRIGHT}
                  stroke={BRIGHT}
                  strokeWidth={1.5}
                />
                <circle cx={x} cy={top - 9} r={4.6} fill="#fffdf2" />
              </g>
            );
          })}
        </g>
      ))}
    </g>
  );
}

/** A table of players, small and far away, under a lamp of its own. */
function FarTable({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <Beam points="-26,-330 26,-330 190,0 -190,0" color={BRIGHT} strength={0.32} />
      <path d="M0,-560V-356" stroke={DARK} strokeWidth={5} />
      <path d="M-20,-360h40l26,32h-92z" fill={DARK} />
      <path d="M-150,0Q0,-34 150,0L132,30Q0,4 -132,30Z" fill="#1c6a58" />
      <path d="M-154,0Q0,-38 154,0" fill="none" stroke={GOLD} strokeWidth={5} />
      <path d="M-132,30Q0,4 132,30L104,70H-104Z" fill={DARK} />
      <path d="M-46,60h92l16,86h-124z" fill={DARK} />
    </g>
  );
}

function Back() {
  return (
    <>
      <Wash
        colors={[
          [0, '#1a1030'],
          [0.5, '#3a2350'],
          [0.8, '#1a1030'],
          [1, '#07050e'],
        ]}
      />
      <Glow
        x={800}
        y={270}
        r={860}
        tall={0.62}
        colors={[
          [0, '#ffeab0', 1],
          [0.18, '#f3c667', 0.95],
          [0.42, '#a56a45', 0.75],
          [0.75, '#4a2a55', 0.35],
          [1, '#1a1030', 0],
        ]}
      />
      {/* His own initial, eight feet high, where the clock would be. There is no clock. */}
      <circle cx={800} cy={236} r={92} fill={DARK} />
      <circle cx={800} cy={236} r={92} fill="none" stroke={GOLD} strokeWidth={7} />
      <circle cx={800} cy={236} r={76} fill="none" stroke={GOLD} strokeWidth={2.5} />
      <text
        x={799}
        y={283}
        textAnchor="middle"
        fontFamily="Besley, serif"
        fontWeight={700}
        fontSize={134}
        fill={GOLD}
      >
        C
      </text>
      {/* The balcony. Someone is always up there. */}
      <path d="M-200,356H560V384H-200ZM1040,356H1800V384H1040Z" fill={DARK} />
      <path d="M-200,357H560M1040,357H1800" stroke={GOLD} strokeWidth={4} />
      <path d="M-200,292H566M1034,292H1800" stroke={DARK} strokeWidth={9} />
      <path d="M-200,288H566M1034,288H1800" stroke={GOLD} strokeWidth={2.5} />
      {Array.from({ length: 48 }, (_, post) => {
        const x = -190 + post * 42;
        return x < 566 || x > 1034 ? (
          <path
            key={post}
            d={`M${x},296q-9,30 0,60M${x},296q9,30 0,60`}
            stroke={DARK}
            strokeWidth={4.5}
            fill="none"
          />
        ) : null;
      })}
      {/* The staircase, made for coming down slowly. */}
      <path d="M592,384H1008L1190,612H410Z" fill="#2a1836" />
      {Array.from({ length: 10 }, (_, step) => {
        const down = (step / 10) ** 0.92;
        const y = 384 + down * 228;
        const half = 208 + down * 182;
        return (
          <g key={step}>
            <path
              d={`M${800 - half},${y}H${800 + half}V${y + 7 + step * 0.7}H${800 - half}Z`}
              fill={GOLD}
              opacity={0.32 + step * 0.05}
            />
            <path
              d={`M${800 - half * 0.42},${y}H${800 + half * 0.42}V${y + 24}H${800 - half * 0.42}Z`}
              fill="#a3213a"
              opacity={0.95}
            />
            <path
              d={`M${800 - half * 0.42},${y}H${800 + half * 0.42}`}
              stroke="#ff8a8a"
              strokeWidth={2.5}
              opacity={0.7}
            />
          </g>
        );
      })}
      <path d="M566,292Q540,420 392,560V624H420V566Q560,430 594,300Z" fill={DARK} />
      <path d="M1034,292Q1060,420 1208,560V624H1180V566Q1040,430 1006,300Z" fill={DARK} />
      <path
        d="M566,292Q540,420 392,560M1034,292Q1060,420 1208,560"
        fill="none"
        stroke={GOLD}
        strokeWidth={5}
      />
      {/* A floor you can see yourself lose in. */}
      <path d="M-200,612H1800V900H-200Z" fill="#110b1f" />
      <path d="M410,612H1190L1420,900H180Z" fill={GOLD} opacity={0.16} />
      <path d="M636,612H964L1060,900H540Z" fill="#a3213a" opacity={0.55} />
      <FarTable x={236} y={560} size={0.72} />
      <FarTable x={1366} y={560} size={0.72} />
      <Chandelier />
      <Column x={96} w={104} />
      <Column x={1504} w={104} />
      <Bulbs from={[-160, 336]} to={[540, 336]} count={18} r={3} color={GOLD} />
      <Bulbs from={[1060, 336]} to={[1760, 336]} count={18} r={3} color={GOLD} />
    </>
  );
}

export const calloways: Place = {
  name: 'Calloway’s casino',
  light: {
    ink: '#07040d',
    rim: '#ffe6a3',
    paper: '#fff4d6',
    shade: '#7a5a6a',
    accent: '#d92b4b',
    from: 1,
  },
  haze: '#5a3a58',
  floor: 726,
  size: 0.61,
  back: Back,
  crowd: [
    { who: 'heavy', x: 232, y: 372, size: 0.19, far: 0.05, facing: 'right' },
    { who: 'suit', x: 1386, y: 372, size: 0.18, far: 0.1, facing: 'left' },
    { who: 'dealer', x: 236, y: 646, size: 0.29, far: 0.1, facing: 'left', behind: true },
    { who: 'dealer', x: 1366, y: 646, size: 0.29, far: 0.1, behind: true },
    { who: 'gown', x: 404, y: 668, size: 0.33, far: 0.24, facing: 'left' },
    { who: 'suit', x: 334, y: 672, size: 0.34, far: 0.22, facing: 'left' },
    { who: 'matron', x: 62, y: 676, size: 0.34, far: 0.2 },
    { who: 'suit', x: 1240, y: 670, size: 0.34, far: 0.24 },
    { who: 'gown', x: 1180, y: 666, size: 0.33, far: 0.26 },
    { who: 'tourist', x: 1552, y: 680, size: 0.35, far: 0.2, facing: 'left' },
  ],
};
