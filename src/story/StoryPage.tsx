import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { readAddress, writeAddress, type Address } from './address.ts';
import { Gallery, OnePlace } from './Gallery.tsx';
import { nameProblem, tidyName } from './name.ts';
import { NameScreen } from './NameScreen.tsx';
import { SOME_LOAN, withLoan } from './loans.ts';
import { look, resume, type Bookmark } from './reader.ts';
import { ScenePlayer } from './ScenePlayer.tsx';
import { SCENES } from './scenes.ts';
import { Title } from './Title.tsx';

/** Somebody to talk to when the address doesn't say who. */
const SOMEBODY = 'Casey';

/**
 * The story by itself, one screen at a time, until the levels join it to the table. `onPlace` hears
 * where the picture is, which is what the room and the music go by. Null for the lists.
 */
export function StoryPage({ onPlace }: { onPlace?: (place: string | null) => void }) {
  const [address, setAddress] = useState<Address>(() => readAddress(location.search));
  /** Where each scene was left. Session 8 keeps these for good. */
  const [kept, setKept] = useState<Record<string, Bookmark>>({});
  const { screen, reduceMotion } = address;
  const asked = address.name ?? '';
  const name = nameProblem(asked) ? SOMEBODY : tidyName(asked);

  useEffect(() => {
    const back = () => setAddress(readAddress(location.search));
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  // Once for each, or every line would begin another scene.
  const scene = useMemo(() => {
    const asked = SCENES.get(screen);
    return asked && withLoan(asked, SOME_LOAN);
  }, [screen]);
  const from = address.at ? { scene: screen, ...address.at } : kept[screen];
  const place = scene
    ? look(scene, resume(scene, kept[screen] ?? from)).panel.place
    : placeOf(screen);
  const arrived = useEffectEvent((at: string | null) => onPlace?.(at));
  useEffect(() => arrived(place), [place]);

  const go = (to: string, more: Partial<Address> = {}) => {
    const search = new URLSearchParams(writeAddress(location.search, to, null));
    if (more.name) search.set('name', more.name);
    history.pushState(null, '', `?${search.toString()}`);
    setAddress({ ...address, ...more, screen: to, at: null });
  };

  if (screen === 'title') {
    return (
      <Title
        reduceMotion={reduceMotion}
        onBegin={() => go('name')}
        // Whoever's name is in the address has been here before.
        carryOn={address.name ? { name, onCarryOn: () => go('opening') } : undefined}
      />
    );
  }
  if (screen === 'name') {
    return (
      <NameScreen
        reduceMotion={reduceMotion}
        onName={(chosen) => {
          setKept({});
          go('opening', { name: chosen });
        }}
      />
    );
  }
  if (scene) {
    return (
      <ScenePlayer
        key={screen}
        scene={scene}
        name={name}
        reduceMotion={reduceMotion}
        from={from}
        onMove={(bookmark) => {
          setKept((all) => ({ ...all, [screen]: bookmark }));
          // The address follows along, so that it opens again at the same line.
          history.replaceState(null, '', writeAddress(location.search, screen, bookmark));
        }}
        onDone={() => {
          setKept((all) => Object.fromEntries(Object.entries(all).filter(([id]) => id !== screen)));
          go('list');
        }}
        onLeave={() => go('list')}
      />
    );
  }
  if (screen.startsWith('place-')) {
    return <OnePlace place={screen.slice('place-'.length)} reduceMotion={reduceMotion} />;
  }
  return <Gallery screen={screen} name={name} kept={kept} go={go} />;
}

/** Where the screens are that have no scene. The title is Earl's kitchen, before anybody comes in. */
function placeOf(screen: string): string | null {
  if (screen === 'title' || screen === 'name') return 'kitchen';
  return screen.startsWith('place-') ? screen.slice('place-'.length) : null;
}
