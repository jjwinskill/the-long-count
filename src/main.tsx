import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './main.css';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no #root element to draw in.');
const page = createRoot(root);

const show = (screen: ReactNode) => page.render(<StrictMode>{screen}</StrictMode>);

// The story and the table are fetched separately, each only when its address is asked for. The
// story is the smaller one by far, and never waits for the other.
try {
  if (new URLSearchParams(location.search).has('scene')) {
    const { StoryPage } = await import('./story/StoryPage.tsx');
    show(<StoryPage />);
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
