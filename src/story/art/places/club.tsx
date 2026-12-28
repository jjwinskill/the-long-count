import { Beam, Glow, Wash } from './bits.tsx';
import type { Place } from './place.ts';

const DARK = '#061311';
const GOLD = '#ffdc94';
const CORAL = '#e8674a';

/** One long leaf, hanging from its middle. */
function Frond({ x, y, turn, size }: { x: number; y: number; turn: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      {Array.from({ length: 13 }, (_, leaf) => {
        const along = 26 + leaf * 21;
        const long = 96 - Math.abs(leaf - 4) * 6.5;
        const sag = along * along * 0.0011;
        return (
          <path
            key={leaf}
            d={`M${along},${sag}q${long * 0.4},${-long * 0.02} ${long * 0.8},${long * 0.74}q${-long * 0.5},${-long * 0.34} ${-long * 0.9},${-long * 0.72}M${along},${sag}q${long * 0.4},${-long * 0.4} ${long * 0.98},${-long * 0.16}q${-long * 0.5},${-long * 0.02} ${-long * 0.92},${long * 0.18}`}
          />
        );
      })}
      <path d="M0,0Q150,8 310,112" fill="none" stroke="currentColor" strokeWidth={6} />
    </g>
  );
}

function Palm({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  return (
    <g fill={color} color={color}>
      {[-168, -142, -112, -78, -50, -24].map((turn) =>
        turn < -90 ? (
          <g key={turn} transform={`translate(${x * 2} 0) scale(-1 1)`}>
            <Frond x={x} y={y} turn={-180 - turn} size={size} />
          </g>
        ) : (
          <Frond key={turn} x={x} y={y} turn={turn} size={size} />
        ),
      )}
      <path
        d={`M${x - 12 * size},${y}q${-6 * size},${160 * size} ${2 * size},${330 * size}h${22 * size}q${6 * size},${-170 * size} ${-4 * size},${-330 * size}z`}
      />
      <path
        d={`M${x - 66 * size},${y + 300 * size}h${134 * size}l${-22 * size},${120 * size}h${-90 * size}z`}
      />
    </g>
  );
}

/** A paper lantern on a string. */
function Lantern({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <g>
      <Glow
        x={x}
        y={y}
        r={r * 4}
        colors={[
          [0, color, 0.5],
          [1, color, 0],
        ]}
      />
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.86} fill={color} />
      <ellipse cx={x} cy={y} rx={r * 0.55} ry={r * 0.86} fill="#fff3cf" opacity={0.7} />
      <path
        d={`M${x - r * 0.9},${y - r * 0.36}h${r * 1.8}M${x - r},${y}h${r * 2}M${x - r * 0.9},${y + r * 0.36}h${r * 1.8}`}
        stroke="#8a3a22"
        strokeWidth={1.6}
        opacity={0.6}
      />
      <rect x={x - r * 0.3} y={y - r} width={r * 0.6} height={r * 0.2} fill={DARK} />
    </g>
  );
}

function Back() {
  return (
    <>
      <Wash
        colors={[
          [0, '#0a2b28'],
          [0.5, '#14504a'],
          [0.85, '#0b2f2c'],
          [1, '#061513'],
        ]}
      />
      {/* The bandstand: a shell, lit from inside. */}
      <Glow
        x={1010}
        y={420}
        r={720}
        tall={0.74}
        colors={[
          [0, '#ffe2a0', 1],
          [0.26, '#f2a257', 0.8],
          [0.6, '#3d7a63', 0.45],
          [1, '#14504a', 0],
        ]}
      />
      <g>
        <path d="M640,560A370,390 0 0 1 1380,560Z" fill="#0a2623" />
        <path d="M664,560A346,366 0 0 1 1356,560Z" fill="#f7c274" />
        {Array.from({ length: 11 }, (_, ray) => {
          const at = (part: number) => Math.PI * (1 - part / 11);
          const [from, to] = [at(ray + 0.06), at(ray + 0.94)];
          const point = (turn: number) =>
            `${1010 + Math.cos(turn) * 338},${560 - Math.sin(turn) * 358}`;
          return (
            <path
              key={ray}
              d={`M1010,560L${point(from)}A40,40 0 0 1 ${point(to)}Z`}
              fill={ray % 2 ? '#ec8f4f' : '#ffdb93'}
            />
          );
        })}
        <Glow
          x={1010}
          y={560}
          r={330}
          tall={0.8}
          colors={[
            [0, '#fff6d8', 0.95],
            [1, '#ffdb93', 0],
          ]}
        />
        <path d="M600,560H1420V612H600Z" fill={DARK} />
        <path d="M600,561H1420" stroke={GOLD} strokeWidth={4} />
        <path
          d="M620,586H1400"
          stroke={CORAL}
          strokeWidth={5}
          strokeDasharray="4 20"
          strokeLinecap="round"
        />
      </g>
      {/* Tall windows, with the bathhouse hill outside. */}
      {[60, 290].map((x) => (
        <g key={x}>
          <path d={`M${x},520V210q0,-90 82,-90t82,90V520Z`} fill={DARK} />
          <path d={`M${x + 12},510V212q0,-78 70,-78t70,78V510Z`} fill="#1d5f66" />
          <path d={`M${x + 12},510V420q40,-40 74,-26t66,-30V510Z`} fill="#0d3336" />
          {x > 100 && <circle cx={x + 104} cy={190} r={13} fill="#d9f3df" />}
          <path
            d={`M${x + 82},134V510M${x + 12},260H${x + 152}M${x + 12},385H${x + 152}`}
            stroke={DARK}
            strokeWidth={6}
          />
          <path d={`M${x - 22},520V150q34,20 30,130t-8,240Z`} fill="#8a3326" />
          <path d={`M${x + 186},520V150q-34,20 -30,130t8,240Z`} fill="#8a3326" />
          <path
            d={`M${x - 2},180q14,120 0,320M${x + 168},180q-14,120 0,320`}
            stroke={CORAL}
            strokeWidth={4}
            fill="none"
            opacity={0.8}
          />
        </g>
      ))}
      {/* Lanterns across the ceiling. */}
      <path d="M-120,30Q300,150 720,46T1720,40" fill="none" stroke={DARK} strokeWidth={4} />
      <Lantern x={60} y={92} r={26} color="#f6a14f" />
      <Lantern x={250} y={122} r={30} color="#ffd27d" />
      <Lantern x={446} y={124} r={26} color={CORAL} />
      <Lantern x={640} y={92} r={24} color="#ffd27d" />
      <Lantern x={1420} y={112} r={28} color="#f6a14f" />
      <Lantern x={1580} y={92} r={26} color={CORAL} />
      {/* The floor, polished for a crowd that stopped coming in the thirties. */}
      <path d="M-200,612H1800V900H-200Z" fill="#0c2a27" />
      <path d="M760,612H1260L1500,900H520Z" fill="#ffcf82" opacity={0.26} />
      {[640, 672, 712, 760].map((y) => (
        <path key={y} d={`M-200,${y}H1800`} stroke={GOLD} strokeWidth={2} opacity={0.1} />
      ))}
      {/* A twenty-one table in the corner, under its own lamp. */}
      <Beam points="236,300 324,300 520,612 40,612" color="#ffe3a4" strength={0.34} />
      <path d="M280,-120V262" stroke={DARK} strokeWidth={5} />
      <path d="M258,262h44l34,40h-112z" fill={DARK} />
      <ellipse cx={280} cy={303} rx={54} ry={6} fill="#fff1c4" />
    </>
  );
}

function Middle() {
  return (
    <>
      <path d="M90,556Q280,522 470,556L452,596Q280,566 108,596Z" fill="#1f7a5c" />
      <path d="M84,556Q280,518 476,556" fill="none" stroke={GOLD} strokeWidth={5} />
      <path d="M104,594Q280,566 456,594L420,640H140Z" fill={DARK} />
      <path d="M210,630h140l22,92h-184z" fill={DARK} />
    </>
  );
}

function Front() {
  return (
    <>
      <Palm x={-60} y={330} size={1.05} color="#040d0c" />
      <Palm x={1668} y={300} size={1.15} color="#040d0c" />
    </>
  );
}

export const club: Place = {
  name: 'Inside the club in Hot Springs',
  light: {
    ink: '#050f0e',
    rim: '#ffe3a6',
    paper: '#fff0cc',
    shade: '#4e7a63',
    accent: CORAL,
    from: 1,
  },
  haze: '#2f6353',
  floor: 716,
  size: 0.62,
  back: Back,
  middle: Middle,
  front: Front,
  crowd: [
    { who: 'bass', x: 900, y: 562, size: 0.3, far: 0.12 },
    { who: 'gown', x: 1074, y: 562, size: 0.3, far: 0.12, facing: 'left' },
    { who: 'dealer', x: 290, y: 664, size: 0.36, far: 0.1, behind: true },
    { who: 'resort', x: 1290, y: 690, size: 0.42, far: 0.3, facing: 'left' },
    { who: 'casual', x: 1180, y: 684, size: 0.41, far: 0.3 },
    { who: 'tourist', x: 1440, y: 700, size: 0.43, far: 0.22, facing: 'left' },
    { who: 'matron', x: 484, y: 676, size: 0.4, far: 0.3, facing: 'left' },
    { who: 'bowler', x: 84, y: 680, size: 0.4, far: 0.3 },
  ],
};
