import { useId } from 'react';

/** Pieces that several places share. */

type Stop = readonly [at: number, color: string, opacity?: number];

const stops = (list: readonly Stop[]) =>
  list.map(([at, color, opacity]) => (
    <stop key={at} offset={at} stopColor={color} stopOpacity={opacity} />
  ));

/** The whole stage and a bit more, so that a slow push never shows an edge. */
export function Wash({ colors, down = true }: { colors: readonly Stop[]; down?: boolean }) {
  const id = useId();
  return (
    <>
      <linearGradient id={id} x2={down ? 0 : 1} y2={down ? 1 : 0}>
        {stops(colors)}
      </linearGradient>
      <rect x={-200} y={-120} width={2000} height={1000} fill={`url(#${id})`} />
    </>
  );
}

/** A round pool of light. */
export function Glow({
  x,
  y,
  r,
  tall = 1,
  colors,
  className,
}: {
  x: number;
  y: number;
  r: number;
  /** How high it is for its width. */
  tall?: number;
  colors: readonly Stop[];
  className?: string;
}) {
  const id = useId();
  return (
    <>
      <radialGradient id={id}>{stops(colors)}</radialGradient>
      <ellipse cx={x} cy={y} rx={r} ry={r * tall} fill={`url(#${id})`} className={className} />
    </>
  );
}

/** Light falling from a lamp, fading on the way down. */
export function Beam({
  points,
  color,
  strength = 0.5,
  className,
}: {
  points: string;
  color: string;
  strength?: number;
  className?: string;
}) {
  const id = useId();
  return (
    <>
      <linearGradient id={id} x2={0} y2={1}>
        {stops([
          [0, color, strength],
          [1, color, 0],
        ])}
      </linearGradient>
      <polygon points={points} fill={`url(#${id})`} className={className} />
    </>
  );
}

/** Writing in glass tubes: a haze, a tube and a hot white middle. */
export function Neon({
  children,
  x,
  y,
  size,
  color,
  font = 'Barlow Condensed',
  spacing = 0.06,
  className,
  turn = 0,
  anchor = 'middle',
}: {
  children: string;
  x: number;
  y: number;
  size: number;
  color: string;
  font?: 'Barlow Condensed' | 'Besley';
  spacing?: number;
  className?: string;
  turn?: number;
  anchor?: 'start' | 'middle';
}) {
  const text = (stroke: string, width: number, opacity: number, fill = 'none') => (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={`'${font}', sans-serif`}
      fontWeight={font === 'Besley' ? 700 : 600}
      fontSize={size}
      letterSpacing={size * spacing}
      stroke={stroke}
      strokeWidth={width}
      strokeLinejoin="round"
      fill={fill}
      opacity={opacity}
    >
      {children}
    </text>
  );
  return (
    <g className={className} transform={turn ? `rotate(${turn} ${x} ${y})` : undefined}>
      {text(color, size * 0.42, 0.1)}
      {text(color, size * 0.22, 0.18)}
      {text(color, size * 0.1, 0.9)}
      {text('#fff6e6', size * 0.022, 0.95, '#fff6e6')}
    </g>
  );
}

/** A line of light bulbs. */
export function Bulbs({
  from,
  to,
  count,
  r,
  color,
  className,
}: {
  from: readonly [number, number];
  to: readonly [number, number];
  count: number;
  r: number;
  color: string;
  className?: string;
}) {
  return (
    <g className={className}>
      {Array.from({ length: count }, (_, index) => {
        const at = count === 1 ? 0 : index / (count - 1);
        const x = from[0] + (to[0] - from[0]) * at;
        const y = from[1] + (to[1] - from[1]) * at;
        return (
          <g key={index}>
            <circle cx={x} cy={y} r={r * 2.4} fill={color} opacity={0.2} />
            <circle cx={x} cy={y} r={r} fill="#fff3d4" />
          </g>
        );
      })}
    </g>
  );
}

/** A playing card lying about, in stage units. */
export function Card({
  x,
  y,
  turn,
  w = 46,
  rank,
  red = false,
  light,
  dark,
  flat = 0.5,
}: {
  x: number;
  y: number;
  turn: number;
  w?: number;
  rank?: string;
  red?: boolean;
  light: string;
  dark: string;
  /** How much a card lying down is squashed. 1 is upright. */
  flat?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(1 ${flat}) rotate(${turn})`}>
      <rect
        x={-w / 2 + 3}
        y={-w * 0.7 + 4}
        width={w}
        height={w * 1.4}
        rx={w * 0.09}
        fill={dark}
        opacity={0.5}
      />
      <rect
        x={-w / 2}
        y={-w * 0.7}
        width={w}
        height={w * 1.4}
        rx={w * 0.09}
        fill={rank ? light : dark}
      />
      {rank ? (
        <text
          x={-w * 0.4}
          y={-w * 0.24}
          fontFamily="Besley, serif"
          fontWeight={700}
          fontSize={w * 0.46}
          fill={red ? '#b5202a' : dark}
        >
          {rank}
        </text>
      ) : (
        <rect
          x={-w / 2 + 4}
          y={-w * 0.7 + 4}
          width={w - 8}
          height={w * 1.4 - 8}
          rx={w * 0.05}
          fill="none"
          stroke={light}
          strokeWidth={2}
        />
      )}
    </g>
  );
}
