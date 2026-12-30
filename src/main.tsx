import { lazy, StrictMode, Suspense, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { StoryPage } from './story/StoryPage.tsx';
import { followMouse } from './ui/game/mouse.ts';
import { tryAgain } from './ui/try-again.ts';
import './main.css';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no #root element to draw in.');
const page = createRoot(root);
followMouse();

// Fetched after the story is on the screen, because this is only asked for then.
const StorySound = lazy(() =>
  import('./ui/StorySound.tsx').then(
    ({ StorySound }) => ({ default: StorySound }),
    () => ({ default: () => null }),
  ),
);

const show = (screen: ReactNode) => page.render(<StrictMode>{screen}</StrictMode>);

// The game with its levels, the scenes and lessons by themselves, the table to try things at and the
// list of sounds are fetched separately, each only when its address is asked for. The plain address is the
// game, and its title is on the screen long before anything of the table is fetched.
try {
  const asked = new URLSearchParams(location.search);
  if (asked.has('scene')) {
    const { StoryPage } = await import('./story/StoryPage.tsx');
    show(<Story Page={StoryPage} />);
  } else if (asked.has('lesson')) {
    const { TryLesson } = await import('./ui/lessons/TryLesson.tsx');
    show(<TryLesson search={location.search} />);
  } else if (asked.has('sounds')) {
    const { SoundsPage } = await import('./ui/SoundsPage.tsx');
    show(<SoundsPage />);
  } else if (asked.has('about')) {
    const { AboutPage } = await import('./ui/AboutPage.tsx');
    show(<AboutPage />);
  } else if (asked.has('table') || asked.has('hands')) {
    const { App } = await import('./ui/App.tsx');
    show(<App />);
  } else {
    const [{ LevelsPage }, { readAsked }] = await Promise.all([
      import('./ui/levels/LevelsPage.tsx'),
      import('./ui/levels/address.ts'),
    ]);
    show(<LevelsPage asked={readAsked(location.search)} />);
  }
} catch (error) {
  // Whoever writes a scene and gets something wrong in it is told what. In the game that's built there
  // are no such mistakes, and whatever stops it here, a script or a style sheet, didn't arrive.
  const ours = import.meta.env.DEV && error instanceof Error && !(error instanceof TypeError);
  show(
    <div className="did-not-load">
      <p>{ours ? error.message : 'The game didn’t load. Check your connection.'}</p>
      {!ours && (
        <button type="button" onClick={() => void tryAgain()}>
          Try again
        </button>
      )}
    </div>,
  );
  // Whoever left before it was all there, and came back, gets another go at it: Safari keeps a page
  // as it was, with what was still on its way given up.
  window.addEventListener('pageshow', ({ persisted }) => {
    if (persisted) location.reload();
  });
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
