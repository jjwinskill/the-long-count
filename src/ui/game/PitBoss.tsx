import type { CSSProperties } from 'react';
import { limb, sliver } from '../../story/art/curve.ts';
import { ink, paint, type Drawing, type Part } from '../../story/art/drawing.ts';
import { Figure } from '../../story/art/Figure.tsx';
import { hand } from '../../story/art/hands.ts';
import { CROWD } from '../../story/art/crowd.ts';
import { PEOPLE } from '../../story/art/people/index.ts';
import { PLACES } from '../../story/art/places/index.ts';
import type { Stage } from '../../heat/heat.ts';
import type { Boss } from './pit-words.ts';
import './Pit.css';

/** How one stage is drawn, in a picture that's 1,000 high. */
interface Shot {
  /** How big they are. At 1, somebody six feet tall is as high as the picture. */
  size: number;
  /** How far they are from the edge that's nearest the player. */
  from: number;
  /** How far down their feet are, or else the middle of their face. */
  feet?: number;
  face?: number;
  /** Looking somewhere else. */
  away?: true;
}

/** Each is a different kind of picture, so that nobody has to compare sizes to tell them apart. */
const SHOTS: Readonly<Record<Stage, Shot>> = {
  elsewhere: { size: 0.6, from: 930, feet: 900, away: true },
  glancing: { size: 0.76, from: 640, feet: 975 },
  closer: { size: 1.32, from: 560, face: 350 },
  'at the table': { size: 2.15, from: 520, face: 470 },
  'on the phone': { size: 2.15, from: 520, face: 470 },
};

/** What each of them does at each stage. Only Gus has a drawing of his own with the phone. */
const POSES: Readonly<Record<Boss, Readonly<Record<Stage, () => Drawing>>>> = {
  dub: {
    // An arm out, telling somebody a joke.
    elsewhere: PEOPLE.dub.poses.door.draw,
    glancing: PEOPLE.dub.poses.stand.draw,
    closer: PEOPLE.dub.poses.stand.draw,
    'at the table': PEOPLE.dub.poses.loom.draw,
    'on the phone': () => withPhone(PEOPLE.dub.poses.stand.draw(), 30),
  },
  gus: {
    elsewhere: PEOPLE.gus.poses.lean.draw,
    glancing: PEOPLE.gus.poses.stand.draw,
    closer: PEOPLE.gus.poses.stand.draw,
    'at the table': PEOPLE.gus.poses.stand.draw,
    'on the phone': PEOPLE.gus.poses.phone.draw,
  },
  pruitt: {
    elsewhere: PEOPLE.pruitt.poses.write.draw,
    glancing: PEOPLE.pruitt.poses.stand.draw,
    closer: PEOPLE.pruitt.poses.stand.draw,
    'at the table': PEOPLE.pruitt.poses.write.draw,
    'on the phone': () => withPhone(PEOPLE.pruitt.poses.stand.draw(), 0),
  },
};

/** Where each of them works. */
const ROOMS = { dub: PLACES.club, gus: PLACES.reno, pruitt: PLACES.calloways } as const;

/** The part of each room that's behind them. It's far off and dark, and only there for the mood. */
const ROOM_VIEW = '700 150 860 420';

/** Puts a receiver to somebody's ear. They're only ever seen like this from the chest up. */
function withPhone(drawing: Drawing, wider: number): Drawing {
  const [x, y] = drawing.face;
  const ear = [x - 78 - wider, y + 6] as const;
  const at = (dx: number, dy: number) => `${ear[0] + dx},${ear[1] + dy}`;
  const phone: Part[] = [
    ink(limb(`${at(-96, 420)},96 ${at(-150, 210)},84 ${at(-34, 66)},60`)),
    paint('rim', sliver(`${at(-140, 380)} ${at(-188, 220)} ${at(-120, 120)}`, 11)),
    paint('shade', limb(`${at(4, -62)},44 ${at(-14, -20)},28 ${at(4, 50)},26 ${at(48, 92)},44`)),
    ...hand('fist', ear[0] - 40, ear[1] + 40, -62, false, 0.94),
  ];
  return { ...drawing, parts: [...drawing.parts, ...phone] };
}

interface PitBossProps {
  boss: Boss;
  stage: Stage;
  /** Which side of the picture the player is on. */
  player: 'left' | 'right';
  /** Who else is there: somebody with a drink, talking, or somebody big, waiting. */
  beside?: 'stranger' | 'heavy' | null;
}

/** The pit boss in the room behind the table. The words beside it say the same thing. */
export function PitBoss({ boss, stage, player, beside = null }: PitBossProps) {
  const { light, haze, back: Room } = ROOMS[boss];
  const { size, from, feet, face = 0, away } = SHOTS[stage];
  const drawing = POSES[boss][stage]();
  // Seen from the edge that the player is on, everything is measured to the other side.
  const out = player === 'right' ? -1 : 1;
  const looks = (player === 'right') !== Boolean(away) ? 'right' : 'left';
  const x = out * from - (looks === 'right' ? 1 : -1) * drawing.face[0] * size;
  const y = feet ?? face - drawing.face[1] * size;
  return (
    <div
      className="pit-picture"
      data-stage={stage.replaceAll(' ', '-')}
      data-player={player}
      style={{ '--ink': light.ink, '--haze': haze, '--rim': light.rim } as CSSProperties}
      aria-hidden="true"
    >
      <svg className="pit-room" viewBox={ROOM_VIEW} preserveAspectRatio="xMidYMid slice">
        <Room />
      </svg>
      <svg
        viewBox={player === 'right' ? '-1000 0 1000 1000' : '0 0 1000 1000'}
        preserveAspectRatio={player === 'right' ? 'xMaxYMax meet' : 'xMinYMax meet'}
      >
        <g className="pit-boss" style={{ transform: `translate(${x}px, ${y}px) scale(${size})` }}>
          {/* The receiver is as dark as a hatband. In that light it has to be brighter to be seen. */}
          <Figure
            drawing={drawing}
            light={stage === 'on the phone' ? { ...light, shade: light.paper } : light}
            facing={looks}
          />
        </g>
        {beside && (
          <g
            transform={
              player === 'right'
                ? 'translate(-190 1830) scale(1.5)'
                : 'translate(1250 2060) scale(2)'
            }
          >
            <Figure
              drawing={beside === 'heavy' ? CROWD.heavy() : CROWD.tourist()}
              light={light}
              facing={looks}
            />
          </g>
        )}
      </svg>
    </div>
  );
}
