import type { ReactNode } from 'react';
import { CROWD } from './art/crowd.ts';
import { mix, type Light } from './art/drawing.ts';
import { Figure } from './art/Figure.tsx';
import { filmGrain } from './art/grain.ts';
import { PEOPLE, type Pose } from './art/people/index.ts';
import { PLACES } from './art/places/index.ts';
import { Table, TABLE_HEIGHT } from './art/places/table.tsx';
import { STAGE, type Bystander, type Place } from './art/places/place.ts';
import type { LineScript, PanelScript, Standing } from './script.ts';
import './Picture.css';

/** How many times closer each shot is than the whole place. */
const ZOOM = { wide: 1, medium: 1.55, close: 2.5 };
/** The part of the stage that every window shows. A narrower one loses some of each side. */
const EDGE = 160;

interface PictureProps {
  panel: Pick<PanelScript, 'place' | 'people' | 'shot' | 'on' | 'move' | 'empty'>;
  /** What people do just now, instead of their pose. */
  doing?: LineScript['doing'];
}

/** One panel of a scene. It fills whatever it's put in, and keeps the heads in view. */
export function Picture({ panel, doing }: PictureProps) {
  const place: Place = PLACES[panel.place];
  const { light, back: Back, middle: Middle, near: Near, front: Front } = place;
  const crowd = panel.empty ? [] : place.crowd;
  const people = panel.people ?? [];
  const camera = frame(panel, place);
  const move = panel.move ?? 'closer';

  return (
    <div className="picture" data-move={move} aria-hidden="true">
      <div className="picture-layer picture-far">
        <Stage view={behind(camera)}>
          <Back />
          {crowd.map(
            (bystander, index) =>
              bystander.behind && <Extra key={index} bystander={bystander} place={place} />,
          )}
          {Middle && <Middle />}
          {crowd.map(
            (bystander, index) =>
              !bystander.behind && <Extra key={index} bystander={bystander} place={place} />,
          )}
        </Stage>
      </div>
      <div className="picture-layer picture-near">
        <Stage view={camera}>
          {Near && <Near />}
          {people.map((standing) => {
            const x = across(standing.at);
            return (
              <g key={standing.who} className={standing.enters && `enters-${standing.enters}`}>
                {place.shadows && (
                  <g
                    transform={`translate(${x} ${place.floor - 6}) skewX(${(STAGE.width / 2 - x) * 0.05}) scale(${place.size} ${-place.size * 0.42})`}
                    opacity={0.62}
                  >
                    <Figure
                      drawing={drawingOf(standing, doing?.[standing.who])}
                      light={light}
                      facing={facing(standing)}
                      outline
                    />
                  </g>
                )}
                <g transform={`translate(${x} ${place.floor}) scale(${place.size})`}>
                  <Figure
                    drawing={drawingOf(standing, doing?.[standing.who])}
                    light={light}
                    facing={facing(standing)}
                  />
                  <Face standing={standing} />
                </g>
              </g>
            );
          })}
          {people.some(isAtTable) && !place.table && (
            <Table top={place.floor - TABLE_HEIGHT * place.size} light={light} />
          )}
          {Front && <Front />}
        </Stage>
      </div>
      <div className="picture-grain" style={{ backgroundImage: filmGrain() }} />
    </div>
  );
}

/** Marks where a face is, unseen. Nothing may cover one, and a test looks for them. */
function Face({ standing }: { standing: Standing }) {
  const [x, y] = drawingOf(standing).face;
  const turned = facing(standing) === 'left' ? -1 : 1;
  return <circle data-face={standing.who} cx={x * turned} cy={y} r={75} fill="none" />;
}

function Stage({ view, children }: { view: View; children: ReactNode }) {
  return (
    <svg
      viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
      preserveAspectRatio="xMidYMin slice"
    >
      {children}
    </svg>
  );
}

function Extra({ bystander, place }: { bystander: Bystander; place: Place }) {
  const { who, x, y, size, far } = bystander;
  const fade = (color: string) => mix(color, place.haze, far);
  const { light } = place;
  const faded: Light = {
    ink: fade(light.ink),
    rim: fade(light.rim),
    paper: fade(light.paper),
    shade: fade(light.shade),
    accent: fade(light.accent),
    from: light.from,
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <Figure drawing={CROWD[who]()} light={faded} facing={bystander.facing ?? 'right'} />
    </g>
  );
}

interface View {
  x: number;
  y: number;
  width: number;
  height: number;
}

const across = (at: number) => EDGE + ((STAGE.width - EDGE * 2) * at) / 100;

const facing = ({ facing, at }: Standing) => facing ?? (at > 50 ? 'left' : 'right');

const posesOf = ({ who }: Standing): Readonly<Record<string, Pose>> => PEOPLE[who].poses;

const drawingOf = (standing: Standing, instead?: string) =>
  posesOf(standing)[instead ?? standing.pose]!.draw();

const isAtTable = (standing: Standing) => posesOf(standing)[standing.pose]!.atTable === true;

/** Where the camera looks: at the whole stage, or at somebody's face, a little above the middle. */
function frame(panel: PictureProps['panel'], place: Place): View {
  const zoom = ZOOM[panel.shot ?? 'wide'];
  const [width, height] = [STAGE.width / zoom, STAGE.height / zoom];
  const people = panel.people ?? [];
  const star = people.find(({ who }) => who === panel.on) ?? people[0];
  if (zoom === 1 || !star) return { x: 0, y: 0, width, height };
  const turned = facing(star) === 'left' ? -1 : 1;
  const { face } = drawingOf(star);
  const x = across(star.at) + face[0] * turned * place.size;
  const y = place.floor + face[1] * place.size;
  // Room to look into, in front of the face.
  const left = x - width * (0.5 - turned * 0.12);
  return {
    x: Math.min(STAGE.width + 60 - width, Math.max(-60, left)),
    y: Math.min(STAGE.height + 40 - height, Math.max(-60, y - height * 0.36)),
    width,
    height,
  };
}

/** What's behind the people is farther off, so it grows less when the camera comes closer. */
function behind(near: View): View {
  const share = 0.5;
  const zoom = 1 + (STAGE.width / near.width - 1) * share;
  const [width, height] = [STAGE.width / zoom, STAGE.height / zoom];
  const middle = near.x + near.width / 2;
  const top = near.height === STAGE.height ? 0 : near.y * share;
  return {
    x: STAGE.width / 2 + (middle - STAGE.width / 2) * share - width / 2,
    y: top,
    width,
    height,
  };
}
