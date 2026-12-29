/**
 * npm run check:sound-credits
 *
 * Fails if a recording has no credit in docs/audio-credits.md, if a credit is missing a part, or if
 * its license forbids changing or selling the game. The recordings also have to be plain MP3 with
 * nothing else inside, because what people's programs leave in there is nobody's business.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { problems } from './credits.ts';
import { hasExtras } from './mp3.ts';

const FOLDER = 'public/sounds';
const all = readdirSync(FOLDER);
const audio = all.filter((name) => !/\.(txt|md)$/.test(name));
const wrong = audio
  .filter((name) => !name.endsWith('.mp3') || hasExtras(readFileSync(path.join(FOLDER, name))))
  .map((name) => `${name} isn’t a plain MP3. docs/development.md says how to make one.`);
wrong.push(
  ...problems(
    audio.map((name) => path.parse(name).name),
    readFileSync('docs/audio-credits.md', 'utf8'),
  ),
);

if (wrong.length > 0) {
  console.log('The credits in docs/audio-credits.md don’t cover the recordings:');
  for (const one of wrong) console.log(`  ${one}`);
  process.exitCode = 1;
} else {
  const bytes = audio.reduce((sum, name) => sum + statSync(path.join(FOLDER, name)).size, 0);
  console.log(
    `All ${audio.length} recordings have a credit. Together they’re ${(bytes / 1e6).toFixed(1)} MB.`,
  );
}
