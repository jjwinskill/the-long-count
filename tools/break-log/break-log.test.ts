import { describe, expect, test } from 'vitest';
import { missingEntries } from './missing.ts';

const A = { file: 'e2e/table.spec.ts', name: 'cards > can be read' };
const B = { file: 'e2e/table.spec.ts', name: 'chips stack' };

const entry = (heading: string, broke = 'The font size.', saw = 'Card too small.') =>
  `### ${heading}\n\n- **Broke:** ${broke}\n- **Saw:** ${saw}\n\n`;

describe('the break log', () => {
  test('names the tests that have no entry', () => {
    const log = entry('`e2e/table.spec.ts` cards > can be read');
    expect(missingEntries([A, B], log)).toEqual([B]);
  });

  test('an entry for the same name in another file does not count', () => {
    expect(missingEntries([A], entry('`e2e/other.spec.ts` cards > can be read'))).toEqual([A]);
  });

  test('an entry that leaves out what broke, or what was seen, does not count', () => {
    const heading = '`e2e/table.spec.ts` chips stack';
    expect(missingEntries([B], entry(heading, ''))).toEqual([B]);
    expect(missingEntries([B], entry(heading, 'The gap.', ''))).toEqual([B]);
    expect(missingEntries([B], `### ${heading}\n\n${entry('something else')}`)).toEqual([B]);
  });

  test('an example inside a code fence does not count', () => {
    const log = '```markdown\n' + entry('`e2e/table.spec.ts` chips stack') + '```\n';
    expect(missingEntries([B], log)).toEqual([B]);
  });
});
