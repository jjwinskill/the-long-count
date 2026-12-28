import type { Drawing, Light, Paint, Part } from './drawing.ts';

/** An eyeshade is green wherever it goes. */
const GREEN = '#3f9b6a';

interface FigureProps {
  drawing: Drawing;
  light: Light;
  facing?: 'left' | 'right';
  /** All black, with nothing inside the outline. */
  outline?: boolean;
  /** How wide the rim of light is, in figure units. */
  rim?: number;
}

/** One person, standing with the middle of their feet at 0, 0. */
export function Figure({
  drawing,
  light,
  facing = 'right',
  outline = false,
  rim = 7,
}: FigureProps) {
  const turned = facing === 'left' ? -1 : 1;
  // Light from the left stays on the left of someone who has turned around.
  const side = light.from * turned;
  const color = (paint: Paint) => (outline ? light.ink : paint === 'glass' ? GREEN : light[paint]);

  return (
    <g transform={turned < 0 ? 'scale(-1 1)' : undefined}>
      {drawing.parts.map((part, index) => {
        const paint = part.paint ?? 'ink';
        if (outline && part.life === 'smoke') return null;
        return (
          <g key={index} className={part.life && !outline ? `life-${part.life}` : undefined}>
            {paint === 'ink' && !part.flat && !outline && (
              <g transform={`translate(${side * rim} ${-rim * 0.55})`}>
                <Mark part={part} color={light.rim} />
              </g>
            )}
            <Mark
              part={part}
              color={color(paint)}
              opacity={paint === 'glass' && !outline ? 0.78 : 1}
            />
          </g>
        );
      })}
    </g>
  );
}

function Mark({ part, color, opacity }: { part: Part; color: string; opacity?: number }) {
  return part.line ? (
    <path
      d={part.d}
      transform={part.at}
      fill="none"
      stroke={color}
      strokeWidth={part.line}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  ) : (
    <path d={part.d} transform={part.at} fill={color} opacity={opacity} />
  );
}
