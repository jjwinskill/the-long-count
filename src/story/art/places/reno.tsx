import { Beam, Bulbs, Glow, Neon, Wash } from './bits.tsx';
import type { Place } from './place.ts';

const DARK = '#140507';
const GOLD = '#ffd889';
const RED = '#ff5a36';

/** A slot machine: three windows, an arm, and a hunger. */
function Slot({ x, y, size, lit }: { x: number; y: number; size: number; lit: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-62,0V-250q0,-66 62,-66t62,66V0Z" fill={DARK} />
      <path d="M-62,-6V-250q0,-65 62,-65" fill="none" stroke={GOLD} strokeWidth={5} />
      <path d="M-44,-236q0,-52 44,-52t44,52Z" fill={lit} />
      <path d="M-26,-250l26,-28 26,28z" fill="#fff3d0" opacity={0.85} />
      <rect x={-48} y={-216} width={96} height={56} rx={5} fill="#fff0c8" />
      {/* A cherry, a bar and a bell. Very nearly something. */}
      <path
        d="M-38,-180q2,-22 12,-28M-26,-182q0,-16 0,-26"
        stroke="#2c6b3f"
        strokeWidth={3}
        fill="none"
      />
      <circle cx={-39} cy={-175} r={7} fill="#c22a2f" />
      <circle cx={-25} cy={-176} r={7} fill="#c22a2f" />
      <rect x={-13} y={-198} width={26} height={19} rx={2} fill={DARK} />
      <text
        x={0}
        y={-183}
        textAnchor="middle"
        fontFamily="Barlow Condensed, sans-serif"
        fontWeight={600}
        fontSize={16}
        fill="#fff0c8"
      >
        BAR
      </text>
      <path d="M22,-174h22q-5,-6 -5,-16t-6,-12t-6,12t-5,16z" fill="#e2a52c" />
      <circle cx={33} cy={-171} r={3.5} fill={DARK} />
      <path d="M-16,-216V-160M16,-216V-160" stroke={DARK} strokeWidth={4} />
      <rect x={-48} y={-146} width={96} height={12} rx={4} fill={lit} opacity={0.8} />
      <path d="M-40,-66H40L30,-34H-30Z" fill="#3a120d" stroke={GOLD} strokeWidth={3} />
      <path d="M62,-180h14V-262" fill="none" stroke={GOLD} strokeWidth={8} />
      <circle cx={76} cy={-272} r={13} fill={RED} />
    </g>
  );
}

/** A sign hung from the ceiling, with bulbs all the way around. */
function Sign({
  x,
  y,
  w,
  h,
  text,
  color,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  color: string;
}) {
  const [left, right, top, bottom] = [x - w / 2 + 12, x + w / 2 - 12, y + 12, y + h - 12];
  return (
    <g>
      <path
        d={`M${x - w * 0.36},-120V${y}M${x + w * 0.36},-120V${y}`}
        stroke={DARK}
        strokeWidth={5}
      />
      <rect x={x - w / 2} y={y} width={w} height={h} rx={10} fill={DARK} />
      <Bulbs
        from={[left, top]}
        to={[right, top]}
        count={Math.round(w / 26)}
        r={3.6}
        color={GOLD}
        className="life-chase"
      />
      <Bulbs
        from={[left, bottom]}
        to={[right, bottom]}
        count={Math.round(w / 26)}
        r={3.6}
        color={GOLD}
        className="life-chase"
      />
      <Neon x={x} y={y + h * 0.5 + h * 0.21} size={h * 0.56} color={color}>
        {text}
      </Neon>
    </g>
  );
}

function Back() {
  return (
    <>
      <Wash
        colors={[
          [0, '#2b0a0d'],
          [0.45, '#7a1f17'],
          [0.75, '#4a1112'],
          [1, '#16060a'],
        ]}
      />
      <Glow
        x={800}
        y={330}
        r={1000}
        tall={0.5}
        colors={[
          [0, '#ffe39c', 1],
          [0.2, '#ffab4a', 0.9],
          [0.5, '#df4f27', 0.7],
          [0.8, '#7a1f17', 0.3],
          [1, '#2b0a0d', 0],
        ]}
      />
      {/* The ceiling, all bulbs, running away to the back of the room. */}
      {Array.from({ length: 6 }, (_, row) => {
        const depth = row / 5;
        const y = -34 + 250 * (1 - (1 - depth) ** 2.2);
        const spread = 1500 - 1160 * (1 - (1 - depth) ** 2.2);
        return (
          <Bulbs
            key={row}
            from={[800 - spread / 2, y]}
            to={[800 + spread / 2, y]}
            count={15}
            r={10 - depth * 7.4}
            color="#ffd889"
          />
        );
      })}
      {/* Smoke, in layers, like geology. */}
      {[
        [520, 300, 620, 0.09],
        [1080, 262, 700, 0.09],
        [800, 356, 900, 0.08],
      ].map(([x, y, r, tall]) => (
        <Glow
          key={y}
          x={x!}
          y={y!}
          r={r!}
          tall={tall}
          colors={[
            [0, '#ffe7b4', 0.34],
            [1, '#ffe7b4', 0],
          ]}
        />
      ))}
      <Sign x={360} y={64} w={300} h={104} text="KENO" color={RED} />
      <Sign x={800} y={40} w={210} h={128} text="21" color="#ffb52e" />
      <Sign x={1250} y={70} w={320} h={104} text="CRAPS" color={RED} />
      {/* The floor: a carpet chosen to hide things. */}
      <path d="M-200,560H1800V900H-200Z" fill="#2a0a0e" />
      <Glow
        x={800}
        y={580}
        r={980}
        tall={0.16}
        colors={[
          [0, '#e25a2c', 0.8],
          [1, '#2a0a0e', 0],
        ]}
      />
      {[1010, 1110, 1214, 1322, 1436, 1556, 1682].map((x, index) => (
        <Slot
          key={x}
          x={x}
          y={572 + index * 14}
          size={0.56 + index * 0.1}
          lit={index % 2 ? '#ff7a3a' : '#ffbd4a'}
        />
      ))}
      <Beam points="190,-60 270,-60 440,600 -10,600" color="#ffdf9c" strength={0.3} />
      <Beam points="620,-60 690,-60 820,600 480,600" color="#ffdf9c" strength={0.22} />
    </>
  );
}

function Middle() {
  return (
    <>
      <path d="M20,560Q230,520 440,560L418,602Q230,568 42,602Z" fill="#1f7a4d" />
      <path d="M14,560Q230,516 446,560" fill="none" stroke={GOLD} strokeWidth={5} />
      <path d="M38,600Q230,566 422,600L390,660H70Z" fill={DARK} />
      <path d="M160,650h140l24,110h-188z" fill={DARK} />
    </>
  );
}

export const reno: Place = {
  name: 'The Reno casino',
  light: {
    ink: '#120406',
    rim: '#ffdc93',
    paper: '#fff0cd',
    shade: '#9a4a33',
    accent: '#f0452c',
    from: -1,
  },
  haze: '#a63a22',
  floor: 730,
  size: 0.6,
  back: Back,
  middle: Middle,
  crowd: [
    // The back of the room.
    { who: 'cowhand', x: 566, y: 562, size: 0.25, far: 0.55 },
    { who: 'gown', x: 622, y: 556, size: 0.25, far: 0.55 },
    { who: 'bowler', x: 684, y: 566, size: 0.26, far: 0.5, facing: 'left' },
    { who: 'suit', x: 748, y: 560, size: 0.25, far: 0.55 },
    { who: 'matron', x: 806, y: 564, size: 0.26, far: 0.5 },
    { who: 'casual', x: 866, y: 566, size: 0.26, far: 0.5, facing: 'left' },
    { who: 'resort', x: 934, y: 562, size: 0.25, far: 0.55, facing: 'left' },
    // The game in progress. The dealer works away from the middle, where the cast stands.
    { who: 'dealer', x: 250, y: 676, size: 0.38, far: 0.12, facing: 'left', behind: true },
    { who: 'cowhand', x: 470, y: 672, size: 0.38, far: 0.26, facing: 'left' },
    { who: 'tourist', x: 36, y: 676, size: 0.39, far: 0.24 },
    // People at the machines.
    { who: 'bowler', x: 1016, y: 640, size: 0.37, far: 0.26 },
    { who: 'slots', x: 1358, y: 661, size: 0.36, far: 0.2, facing: 'left' },
    { who: 'matron', x: 1500, y: 706, size: 0.44, far: 0.1, facing: 'left' },
  ],
};
