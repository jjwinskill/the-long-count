import { lazy, StrictMode, Suspense, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { StoryPage } from './story/StoryPage.tsx';
import './main.css';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no #root element to draw in.');
const page = createRoot(root);

// Fetched after the story is on the screen, because this is only asked for then.
const StorySound = lazy(() =>
  import('./ui/StorySound.tsx').then(
    ({ StorySound }) => ({ default: StorySound }),
    () => ({ default: () => null }),
  ),
);

const show = (screen: ReactNode) => page.render(<StrictMode>{screen}</StrictMode>);

// The story's scenes, the game with its levels, the table and the list of sounds are fetched
// separately, each only when its address is asked for. The scenes are the smallest by far, and never wait
// for the others.
try {
  const asked = new URLSearchParams(location.search);
  if (asked.has('scene')) {
    const { StoryPage } = await import('./story/StoryPage.tsx');
    show(<Story Page={StoryPage} />);
  } else if (asked.has('story')) {
    const [{ LevelsPage }, { readAsked }] = await Promise.all([
      import('./ui/levels/LevelsPage.tsx'),
      import('./ui/levels/address.ts'),
    ]);
    show(<LevelsPage asked={readAsked(location.search)} />);
  } else if (asked.has('sounds')) {
    const { SoundsPage } = await import('./ui/SoundsPage.tsx');
    show(<SoundsPage />);
  } else {
    const { App } = await import('./ui/App.tsx');
    show(<App />);
  }
} catch (error) {
  // A browser throws a TypeError when it can't fetch a script. Anything else is a mistake of ours,
  // such as in a scene that's being written, and it says so itself.
  const ours = error instanceof Error && !(error instanceof TypeError);
  show(
    <p className="did-not-load">
      {ours ? error.message : 'The game didn’t load. Check your connection, then try again.'}
    </p>,
  );
  throw error;
}

/** The story with its sound, which turns up when it's ready. Without it the story is just silent. */
function Story({ Page }: { Page: typeof StoryPage }) {
  const [place, setPlace] = useState<string | null>(null);
  return (
    <>
      <Page onPlace={setPlace} />
      <Suspense>
        <StorySound place={place} />
      </Suspense>
    </>
  );
}
