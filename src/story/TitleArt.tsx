import { Figure } from './art/Figure.tsx';
import { filmGrain } from './art/grain.ts';
import type { Light } from './art/drawing.ts';
import { PEOPLE } from './art/people/index.ts';
import { Beam, Card, Glow, Wash } from './art/places/bits.tsx';
import { STAGE } from './art/places/place.ts';
import './Picture.css';

const LIGHT: Light = {
  ink: '#0d0709',
  rim: '#ffdf9e',
  paper: '#fbe6ba',
  shade: '#7a4a35',
  accent: '#e0452c',
  from: 1,
};

/** Cards in the air between the dealer and the lamp: low ones, which are the good news. */
const FLYING = [
  { x: 1002, y: 356, turn: -34, rank: '5', red: true },
  { x: 1074, y: 306, turn: -12, rank: '3' },
  { x: 1152, y: 300, turn: 10, rank: '6', red: true },
  { x: 1226, y: 338, turn: 32, rank: '4' },
] as const;

/** The picture behind the title: two at a table, and somebody much bigger on the wall. */
export function TitleArt() {
  return (
    <div className="picture title-art" data-move="still" aria-hidden="true">
      <div className="picture-layer">
        <svg viewBox={`0 0 ${STAGE.width} ${STAGE.height}`} preserveAspectRatio="xMidYMin slice">
          <Wash
            colors={[
              [0, '#2c0e0f'],
              [1, '#12080a'],
            ]}
          />
          <g transform="translate(-300 0)">
            <Glow
              x={1116}
              y={236}
              r={860}
              tall={0.74}
              colors={[
                [0, '#ffcf73', 1],
                [0.2, '#f59a42', 0.96],
                [0.46, '#c04a26', 0.8],
                [0.76, '#5c1c17', 0.4],
                [1, '#1a090b', 0],
              ]}
            />
            {/* The man who owns the building. */}
            <g transform="translate(1110 1096) scale(0.95)" opacity={0.5}>
              <Figure
                drawing={PEOPLE.calloway.poses.stand.draw()}
                light={{ ...LIGHT, ink: '#4a130f' }}
                facing="left"
                outline
              />
            </g>
            <Beam points="1066,86 1166,86 1560,740 672,740" color="#ffdf9e" strength={0.5} />
            <g transform="translate(800 800) scale(0.8)">
              <Figure drawing={PEOPLE.earl.poses.deal.draw()} light={LIGHT} facing="right" />
            </g>
            <g transform="translate(1424 800) scale(0.8)">
              <Figure
                drawing={PEOPLE.lorraine.poses.sit.draw()}
                light={{ ...LIGHT, from: -1 }}
                facing="left"
              />
            </g>
            {FLYING.map((card) => (
              <Card key={card.rank} {...card} w={58} flat={1} light="#fff0cd" dark={LIGHT.ink} />
            ))}
            <g className="life-sway" style={{ transformOrigin: '1116px -120px' }}>
              <path d="M1116,-120V6" stroke={LIGHT.ink} strokeWidth={6} />
              <path d="M1090,4h52l60,72H1030z" fill={LIGHT.ink} />
              <path d="M1142,4l60,72" stroke={LIGHT.rim} strokeWidth={3} opacity={0.7} />
              <ellipse cx={1116} cy={77} rx={86} ry={9} fill="#fff1c4" />
              <circle cx={1116} cy={82} r={18} fill="#fffaf0" />
            </g>
            <path d="M60,470H2140V900H-60Z" fill="#150a0b" />
            <clipPath id="title-table">
              <path d="M60,470H2140V900H-60Z" />
            </clipPath>
            <g clipPath="url(#title-table)">
              <Glow
                x={1116}
                y={520}
                r={640}
                tall={0.22}
                colors={[
                  [0, '#2f8f63', 1],
                  [0.5, '#1c5a40', 0.8],
                  [1, '#150a0b', 0],
                ]}
              />
            </g>
            <path d="M60,470H2140" stroke={LIGHT.rim} strokeWidth={4} />
            <Card x={1070} y={498} turn={-8} rank="K" light="#fff0cd" dark={LIGHT.ink} w={52} />
            <Card x={1132} y={504} turn={11} rank="A" red light="#fff0cd" dark={LIGHT.ink} w={52} />
          </g>
        </svg>
      </div>
      <div className="picture-grain" style={{ backgroundImage: filmGrain() }} />
    </div>
  );
}
