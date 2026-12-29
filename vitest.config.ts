import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'tools/**/*.test.ts'],
    // A test that checks nothing fails, and so does one left running on its own.
    expect: { requireAssertions: true },
    allowOnly: false,
    // Several sessions often share one computer, and a busy one mustn't turn a slow test red. The
    // slowest one takes 7 seconds by itself, and has taken 37.
    testTimeout: 120_000,
  },
});
