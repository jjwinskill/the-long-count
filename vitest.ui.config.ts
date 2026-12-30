import { defineConfig } from 'vitest/config';

// The tests that `npm run break:ui` puts on trial: everything about the page that needs no browser.
export default defineConfig({
  test: {
    include: ['src/ui/**/*.test.ts'],
    exclude: [
      // It plays every table there is, and would take a minute for each break.
      'src/ui/free-play/every-table.test.ts',
      // It plays hundreds of levels to see who passes, and takes longer than all the others together.
      'src/ui/levels/skills.test.ts',
      // The lessons are held to rules of their own, and nothing here is about them.
      'src/ui/lessons/**',
    ],
    expect: { requireAssertions: true },
    allowOnly: false,
    testTimeout: 60_000,
  },
});
