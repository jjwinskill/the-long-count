import { writeAt } from './address.ts';
import { Figure } from './art/Figure.tsx';
import type { Drawing, Light } from './art/drawing.ts';
import { PEOPLE, type PersonId } from './art/people/index.ts';
import { PLACES, type PlaceId } from './art/places/index.ts';
import { useReducedMotion } from './motion.ts';
import { Picture } from './Picture.tsx';
import type { Bookmark } from './reader.ts';
import { SCENES } from './scenes.ts';
import type { PanelScript } from './script.ts';
import './story.css';
import './Gallery.css';

interface GalleryProps {
  screen: string;
  name: string;
  kept: Record<string, Bookmark>;
  go: (screen: string) => void;
}

/** Everything there is to see, for whoever is writing, drawing or checking. Players never come here. */
export function Gallery(props: GalleryProps) {
  const { screen, go } = props;
  return (
    <main className="gallery" data-motion="reduced">
      <nav>
        {screen !== 'list' && (
          <Go to="list" go={go}>
            Everything there is to see
          </Go>
        )}
      </nav>
      {screen === 'list' ? (
        <Contents {...props} />
      ) : screen === 'outlines' ? (
        <Outlines />
      ) : screen === 'people' ? (
        <People />
      ) : screen === 'places' ? (
        <Places go={go} />
      ) : (
        <h1>There’s no scene called “{screen}”.</h1>
      )}
    </main>
  );
}

/** A link that opens in place, and still works as a link. */
function Go({
  to,
  go,
  children,
}: {
  to: string;
  go: (screen: string) => void;
  children: React.ReactNode;
}) {
  return (
    <a
      href={`?scene=${to}`}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        go(to);
      }}
    >
      {children}
    </a>
  );
}

function Contents({ kept, go }: GalleryProps) {
  return (
    <>
      <h1>The Long Count, scene by scene</h1>
      <h2>Screens</h2>
      <ul>
        <li>
          <Go to="title" go={go}>
            The title screen
          </Go>
          , then the name, then the opening
        </li>
        <li>
          <Go to="name" go={go}>
            The name
          </Go>
        </li>
      </ul>
      <h2>Scenes</h2>
      <ul>
        {[...SCENES].map(([id, { title }]) => (
          <li key={id}>
            <Go to={id} go={go}>
              {title}
            </Go>
            {kept[id] && (
              <span className="gallery-kept">
                {' '}
                Left at {writeAt(kept[id])}. It carries on from there.
              </span>
            )}
          </li>
        ))}
      </ul>
      <h2>The art kit</h2>
      <ul>
        <li>
          <Go to="outlines" go={go}>
            Everybody’s outline, side by side
          </Go>
        </li>
        <li>
          <Go to="people" go={go}>
            Everybody, in every pose
          </Go>
        </li>
        <li>
          <Go to="places" go={go}>
            Every place
          </Go>
        </li>
      </ul>
    </>
  );
}

const CAST: readonly PersonId[] = [
  'earl',
  'lorraine',
  'calloway',
  'dub',
  'gus',
  'pruitt',
  'dealer',
];

const INK: Light = {
  ink: '#000000',
  rim: '#000000',
  paper: '#000000',
  shade: '#000000',
  accent: '#000000',
  from: 1,
};

const posesOf = (who: PersonId) =>
  Object.entries(PEOPLE[who].poses as Record<string, { draw: () => Drawing; does: string }>);

/** All black, all the same scale, so that only the outline can tell who it is. */
function Outlines() {
  return (
    <>
      <h1>Outlines</h1>
      <ol className="outlines" aria-label="Outlines">
        {CAST.map((who) => {
          const [first] = posesOf(who).filter(([pose]) => pose !== 'deal' || who === 'dealer');
          return (
            <li key={who}>
              <svg viewBox="-400 -1170 860 1180" role="img" aria-label={PEOPLE[who].outline}>
                <Figure
                  drawing={(who === 'earl' ? PEOPLE.earl.poses.stand : first![1]).draw()}
                  light={INK}
                  outline
                />
              </svg>
              <strong>{PEOPLE[who].name}</strong>
              <span>{PEOPLE[who].outline}</span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function People() {
  return (
    <>
      <h1>Everybody</h1>
      {(Object.keys(PEOPLE) as PersonId[]).map((who) => (
        <section key={who}>
          <h2>
            {PEOPLE[who].name} <code>{who}</code>
          </h2>
          <p>{PEOPLE[who].outline}</p>
          <div className="poses">
            {posesOf(who).map(([pose, { draw, does }]) => (
              <figure key={pose}>
                <svg viewBox="-400 -1170 960 1180" role="img" aria-label={does}>
                  <Figure drawing={draw()} light={PLACES.kitchen.light} />
                </svg>
                <figcaption>
                  <code>{pose}</code> {does}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

/** Who belongs where, to show that they're dressed for it. */
const VISITORS: Record<PlaceId, PanelScript['people']> = {
  kitchen: [{ who: 'earl', pose: 'deal', at: 48, facing: 'right' }],
  kitchenInMidMarch: [{ who: 'earl', pose: 'deal', at: 48, facing: 'right' }],
  kitchenInLateMarch: [{ who: 'earl', pose: 'listen', at: 60, facing: 'left' }],
  kitchenInApril: [{ who: 'earl', pose: 'laugh', at: 56, facing: 'left' }],
  alley: [
    { who: 'dub', pose: 'stand', at: 36 },
    { who: 'heavy', pose: 'stand', at: 62 },
  ],
  club: [{ who: 'dub', pose: 'door', at: 40 }],
  reno: [
    { who: 'gus', pose: 'phone', at: 38 },
    { who: 'lorraine', pose: 'stand', at: 60 },
  ],
  motel: [
    { who: 'earl', pose: 'out', at: 28, facing: 'right' },
    { who: 'lorraine', pose: 'sit', at: 60, facing: 'left' },
  ],
  strip: [
    { who: 'lorraine', pose: 'evening', at: 44 },
    { who: 'pruitt', pose: 'write', at: 74 },
  ],
  calloways: [
    { who: 'calloway', pose: 'stand', at: 34 },
    { who: 'pruitt', pose: 'stand', at: 66 },
  ],
  road: [{ who: 'lorraine', pose: 'drive', at: 52, facing: 'right' }],
  dark: [],
};

/** One place, filling the window, with everything in it moving. */
export function OnePlace({ place, reduceMotion }: { place: string; reduceMotion: boolean | null }) {
  const still = useReducedMotion(reduceMotion);
  const known = place in PLACES ? (place as PlaceId) : 'kitchen';
  return (
    <main className="story" data-motion={still ? 'reduced' : 'full'}>
      <h1 className="unseen">{PLACES[known].name}</h1>
      <Picture panel={{ place: known, people: VISITORS[known] }} />
    </main>
  );
}

function Places({ go }: Pick<GalleryProps, 'go'>) {
  return (
    <>
      <h1>Places</h1>
      {(Object.keys(PLACES) as PlaceId[]).map((place) => (
        <section key={place}>
          <h2>
            <Go to={`place-${place}`} go={go}>
              {PLACES[place].name}
            </Go>{' '}
            <code>{place}</code>
          </h2>
          <div className="place">
            <Picture panel={{ place, people: VISITORS[place] }} />
          </div>
        </section>
      ))}
    </>
  );
}
