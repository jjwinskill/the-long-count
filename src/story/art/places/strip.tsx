import { Bulbs, Glow, Neon, Wash } from './bits.tsx';
import type { Place } from './place.ts';

const DARK = '#0a0620';
const PINK = '#ff4d8d';
const BLUE = '#4fd8ff';
const GOLD = '#ffc94d';

function PalmTree({ x, y, size, lean = 0 }: { x: number; y: number; size: number; lean?: number }) {
  const [topX, topY] = [x + lean, y - 420 * size];
  return (
    <g fill={DARK}>
      <path
        d={`M${x - 11 * size},${y}Q${x - 4 * size},${y - 220 * size} ${topX - 6 * size},${topY}h${12 * size}Q${x + 12 * size},${y - 220 * size} ${x + 11 * size},${y}Z`}
      />
      {[-172, -140, -104, -72, -38, -8, 22, 158].map((turn) => {
        const flip = Math.abs(turn) > 90 ? -1 : 1;
        const rise = Math.sin((Math.abs(turn) * Math.PI) / 180) * 74 * size * (turn > 0 ? -0.6 : 1);
        return (
          <path
            key={turn}
            d={`M${topX},${topY}q${flip * 70 * size},${-rise - 24 * size} ${flip * 146 * size},${-rise * 0.4 + 52 * size}q${-flip * 20 * size},${-14 * size} ${-flip * 40 * size},${-10 * size}l${flip * 6 * size},${26 * size}q${-flip * 26 * size},${-26 * size} ${-flip * 46 * size},${-24 * size}l${flip * 2 * size},${24 * size}q${-flip * 34 * size},${-38 * size} ${-flip * 68 * size},${-44 * size}z`}
          />
        );
      })}
      <path
        d={`M${x + 9 * size},${y - 20 * size}Q${x + 12 * size},${y - 220 * size} ${topX + 5 * size},${topY + 20 * size}`}
        stroke={PINK}
        strokeWidth={3 * size}
        fill="none"
        opacity={0.7}
      />
    </g>
  );
}

/** Four thousand pounds of tail fin. */
function Car({ x, y, size, flip = 1 }: { x: number; y: number; size: number; flip?: 1 | -1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size * flip} ${size})`}>
      <path
        d="M-300,-30Q-312,-70 -296,-96L-318,-134Q-270,-128 -214,-108L-150,-112Q-112,-170 -60,-174H40Q84,-170 128,-112Q230,-106 276,-86Q300,-70 298,-34L286,-22H-288Z"
        fill={DARK}
      />
      <path
        d="M-134,-114Q-104,-158 -62,-160H-22V-114ZM-8,-160H36Q70,-156 104,-114H-8Z"
        fill="#48307f"
      />
      <path
        d="M-318,-134Q-270,-128 -214,-108L128,-110Q230,-106 276,-86"
        fill="none"
        stroke={BLUE}
        strokeWidth={4}
      />
      <path d="M-290,-62H292" stroke="#e8d9ff" strokeWidth={5} opacity={0.75} />
      <circle cx={-186} cy={-26} r={36} fill="#05031a" />
      <circle cx={-186} cy={-26} r={17} fill="#8f83bf" />
      <circle cx={186} cy={-26} r={36} fill="#05031a" />
      <circle cx={186} cy={-26} r={17} fill="#8f83bf" />
      <path d="M-316,-128l10,34 14,-4 -8,-26z" fill="#ff3b4e" />
      <Glow
        x={-306}
        y={-108}
        r={60}
        colors={[
          [0, '#ff3b4e', 0.8],
          [1, '#ff3b4e', 0],
        ]}
      />
      <circle cx={288} cy={-66} r={12} fill="#fff8e0" />
      <Glow
        x={300}
        y={-66}
        r={120}
        colors={[
          [0, '#fff3cf', 0.85],
          [1, '#fff3cf', 0],
        ]}
      />
      <path d="M292,-66L760,-130V60Z" fill="#fff3cf" opacity={0.13} />
    </g>
  );
}

/** A star on a pole, with a burst of tubes around it. */
function Starburst({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g className="life-flicker">
      <Glow
        x={x}
        y={y}
        r={r * 2.6}
        colors={[
          [0, GOLD, 0.6],
          [1, GOLD, 0],
        ]}
      />
      {Array.from({ length: 16 }, (_, ray) => {
        const turn = (ray * Math.PI) / 8;
        const long = ray % 2 ? r * 0.68 : r * 1.2;
        const color = ray % 2 ? PINK : GOLD;
        return (
          <g key={ray} stroke={color} strokeLinecap="round">
            <path
              d={`M${x + Math.cos(turn) * r * 0.3},${y + Math.sin(turn) * r * 0.3}L${x + Math.cos(turn) * long},${y + Math.sin(turn) * long}`}
              strokeWidth={r * 0.1}
            />
            <circle
              cx={x + Math.cos(turn) * long * 1.12}
              cy={y + Math.sin(turn) * long * 1.12}
              r={r * 0.05}
              fill="#fff"
            />
          </g>
        );
      })}
      <circle cx={x} cy={y} r={r * 0.2} fill="#fff6dd" />
    </g>
  );
}

function Back() {
  return (
    <>
      <Wash
        colors={[
          [0, '#0d0a33'],
          [0.3, '#2c1561'],
          [0.52, '#7c2476'],
          [0.68, '#e0506a'],
          [0.78, '#ffa35c'],
          [0.79, '#120a2c'],
          [1, '#07041a'],
        ]}
      />
      {[
        [120, 60, 2.4],
        [420, 130, 1.8],
        [610, 40, 2.6],
        [770, 150, 1.8],
        [930, 70, 2.2],
        [1090, 30, 1.8],
        [1510, 90, 2.4],
        [310, 28, 1.6],
        [860, 24, 1.6],
      ].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#ffeccf" />
      ))}
      {/* Mountains, bare as knuckles. */}
      <path
        d="M-200,520L-60,430 40,470 150,380 260,440 380,404 500,470 640,420 760,474 900,392 1010,440 1120,410 1260,470 1400,398 1520,450 1800,400V600H-200Z"
        fill="#4c1a5c"
      />
      <path
        d="M-200,560L20,486 180,520 340,480 560,530 780,500 980,536 1200,496 1420,534 1800,500V620H-200Z"
        fill="#2a1048"
      />
      {/* Low roofs all the way down the road. */}
      <path
        d="M-200,540H120V508H300V536H470V520H640V546H760V528H860V548H1040V520H1180V600H-200Z"
        fill="#150a34"
      />
      {[-60, 20, 160, 210, 330, 420, 520, 590, 680, 800, 900, 980, 1080].map((x, index) => (
        <rect
          key={x}
          x={x}
          y={530 + (index % 3) * 8}
          width={20}
          height={8}
          fill={index % 2 ? GOLD : PINK}
          opacity={0.9}
        />
      ))}
      {/* A motel, for people who are only passing through. */}
      <g transform="translate(108 0)">
        <path d="M150,580V130h36V580Z" fill={DARK} />
        <path d="M60,150H330L300,262H60Z" fill={DARK} />
        <Neon x={186} y={234} size={84} color={BLUE}>
          MOTEL
        </Neon>
        <Bulbs
          from={[70, 162]}
          to={[314, 162]}
          count={13}
          r={3.4}
          color={GOLD}
          className="life-chase"
        />
        <rect x={84} y={280} width={168} height={50} fill={DARK} />
        <Neon x={168} y={317} size={34} color={PINK} className="life-flicker">
          NO VACANCY
        </Neon>
      </g>
      <g transform="translate(96 0)">
        <path d="M444,580V180h22V580Z" fill={DARK} />
        <Starburst x={455} y={164} r={72} />
        <path d="M388,300H524V350H388Z" fill={DARK} />
        <Neon x={456} y={338} size={38} color={GOLD}>
          DICE · 21
        </Neon>
      </g>
      {/* Calloway's. You can see it from Utah. */}
      <g>
        <path d="M940,600V210H1800V600Z" fill={DARK} />
        <path d="M966,-20L1026,-66 1086,-20V430H966Z" fill={DARK} />
        <path d="M966,430V-20L1026,-66 1086,-20V430" fill="none" stroke={PINK} strokeWidth={5} />
        <Bulbs
          from={[978, 6]}
          to={[978, 412]}
          count={19}
          r={3.8}
          color={GOLD}
          className="life-chase"
        />
        <Bulbs
          from={[1074, 6]}
          to={[1074, 412]}
          count={19}
          r={3.8}
          color={GOLD}
          className="life-chase"
        />
        {'CASINO'.split('').map((letter, index) => (
          <Neon key={index} x={1027} y={66 + index * 66} size={60} color={GOLD} spacing={0}>
            {letter}
          </Neon>
        ))}
        <path d="M1096,150H1450V304H1096Z" fill="#160a34" />
        <Neon x={1112} y={256} size={76} color={PINK} font="Besley" spacing={0} anchor="start">
          Calloway’s
        </Neon>
        <Bulbs
          from={[1106, 162]}
          to={[1440, 162]}
          count={18}
          r={3.6}
          color={GOLD}
          className="life-chase"
        />
        <Bulbs
          from={[1106, 292]}
          to={[1440, 292]}
          count={18}
          r={3.6}
          color={GOLD}
          className="life-chase"
        />
        <path d="M1096,340H1800V600H1096Z" fill="#2b1250" />
        {[1112, 1192, 1272, 1352, 1432, 1512, 1592, 1672].map((x) => (
          <rect key={x} x={x} y={364} width={60} height={226} fill="#ffcf70" opacity={0.85} />
        ))}
        <path d="M1084,332H1800V358H1084Z" fill={DARK} />
        <path d="M1084,333H1800" stroke={BLUE} strokeWidth={4} />
      </g>
      {/* The road and the sidewalk. */}
      <path d="M-200,584H1800V900H-200Z" fill="#100824" />
      <path d="M-200,586H1800" stroke={PINK} strokeWidth={3} opacity={0.6} />
      <path
        d="M-200,640H1800"
        stroke={GOLD}
        strokeWidth={4}
        strokeDasharray="70 46"
        opacity={0.5}
      />
      {[
        [300, BLUE],
        [552, GOLD],
        [1026, GOLD],
        [1270, PINK],
      ].map(([x, color]) => (
        <Glow
          key={x}
          x={Number(x)}
          y={640}
          r={190}
          tall={0.4}
          colors={[
            [0, String(color), 0.34],
            [1, String(color), 0],
          ]}
        />
      ))}
      <Car x={420} y={632} size={0.6} />
      <Car x={1000} y={618} size={0.46} flip={-1} />
      <path d="M-200,676H1800V900H-200Z" fill="#1b0d38" />
      <path d="M-200,677H1800" stroke="#ffb0c8" strokeWidth={3.5} opacity={0.8} />
      <PalmTree x={672} y={690} size={0.62} lean={-14} />
      <PalmTree x={900} y={684} size={0.66} lean={16} />
      <PalmTree x={-96} y={720} size={1.2} lean={14} />
    </>
  );
}

export const strip: Place = {
  name: 'The Las Vegas Strip',
  light: {
    ink: '#080419',
    rim: '#ffb3c9',
    paper: '#fff0e2',
    shade: '#6a4a9c',
    accent: '#ff3f6e',
    from: 1,
  },
  haze: '#45205f',
  floor: 728,
  size: 0.6,
  back: Back,
  crowd: [
    { who: 'suit', x: 1350, y: 692, size: 0.36, far: 0.12 },
    { who: 'gown', x: 1412, y: 694, size: 0.36, far: 0.12, facing: 'left' },
    { who: 'suit', x: 1530, y: 700, size: 0.38, far: 0.1, facing: 'left' },
    { who: 'tourist', x: 800, y: 696, size: 0.36, far: 0.3 },
    { who: 'resort', x: 868, y: 696, size: 0.36, far: 0.3 },
    { who: 'gown', x: 300, y: 706, size: 0.39, far: 0.24 },
    { who: 'suit', x: 216, y: 706, size: 0.39, far: 0.24 },
    { who: 'matron', x: 1130, y: 692, size: 0.35, far: 0.2, facing: 'left' },
  ],
};
