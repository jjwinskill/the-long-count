import { defineConfig } from 'vitest/config';

// The unit tests `npm run prove` puts on trial: the core folders and nothing else.
export default defineConfig({
  test: {
    include: ['src/{engine,counting,progress,heat}/**/*.test.ts'],
    setupFiles: ['./tools/prove/witness.ts'],
    expect: { requireAssertions: true },
    allowOnly: false,
  },
});
