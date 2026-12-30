import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { firstScreen } from './tools/site/first-screen.ts';
import { soundCredits } from './tools/sound-credits/plugin.ts';

// Where the site is served from. GitHub Pages uses the default. Another host sets
// BASE_PATH when it builds, for example BASE_PATH=/skill/the-long-count/
const base = process.env.BASE_PATH ?? '/the-long-count/';
if (!/^\/(.+\/)?$/.test(base)) {
  throw new Error(`BASE_PATH must start and end with a slash, and "${base}" doesn't.`);
}

export default defineConfig({
  base,
  // Missing files answer "not found", as they do on GitHub Pages, instead of the game's page.
  appType: 'mpa',
  plugins: [react(), soundCredits(), firstScreen()],
  // What's built from other people's code goes out with their licenses, as those ask.
  build: { license: { fileName: 'licenses.md' } },
});
