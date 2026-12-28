import type { Light } from '../drawing.ts';
import { mix } from '../drawing.ts';
import { Card, Glow } from './bits.tsx';
import { STAGE } from './place.ts';

/** How high a table is, in figure units. Everybody who sits is drawn to sit at one. */
export const TABLE_HEIGHT = 410;

/**
 * A twenty-one table along the front of a picture, for people who are sitting where there isn't one
 * already. `top` is where its far edge is on the stage.
 */
export function Table({ top, light }: { top: number; light: Light }) {
  const felt = '#1f7a52';
  const [middle, left, right] = [STAGE.width / 2, -260, STAGE.width + 260];
  const edge = `M${left},${top + 92}Q${middle},${top - 40} ${right},${top + 92}`;
  const rail = top + 176;
  return (
    <>
      <path d={`${edge}V1000H${left}Z`} fill={mix(felt, light.ink, 0.62)} />
      <clipPath id="twenty-one-table">
        <path d={`${edge}V1000H${left}Z`} />
      </clipPath>
      <g clipPath="url(#twenty-one-table)">
        <Glow
          x={middle}
          y={top + 70}
          r={760}
          tall={0.2}
          colors={[
            [0, mix(felt, light.rim, 0.24), 1],
            [0.55, felt, 0.75],
            [1, felt, 0],
          ]}
        />
      </g>
      <path d={edge} fill="none" stroke={light.rim} strokeWidth={4.5} />
      <Card x={660} y={top + 62} turn={-10} rank="9" light={light.paper} dark={light.ink} w={50} />
      <Card
        x={718}
        y={top + 68}
        turn={8}
        rank="7"
        red
        light={light.paper}
        dark={light.ink}
        w={50}
      />
      <Card
        x={930}
        y={top + 60}
        turn={-5}
        light={light.paper}
        dark={mix(light.accent, light.ink, 0.35)}
        w={50}
      />
      {/* Chips, in two piles that aren't yours yet. */}
      {[
        [1060, 5],
        [1112, 3],
      ].map(([x, high]) =>
        Array.from({ length: high! }, (_, chip) => (
          <g key={`${x}-${chip}`}>
            <ellipse cx={x} cy={top + 74 - chip * 8} rx={23} ry={7.5} fill={light.ink} />
            <ellipse
              cx={x}
              cy={top + 71 - chip * 8}
              rx={23}
              ry={7.5}
              fill={chip % 2 ? light.paper : light.accent}
            />
          </g>
        )),
      )}
      {/* The padded rail, on our side. */}
      <path
        d={`M${left},${rail + 60}Q${middle},${rail - 48} ${right},${rail + 60}V1000H${left}Z`}
        fill={light.ink}
      />
      <path
        d={`M${left},${rail + 60}Q${middle},${rail - 48} ${right},${rail + 60}`}
        fill="none"
        stroke={light.rim}
        strokeWidth={4}
        opacity={0.8}
      />
    </>
  );
}
