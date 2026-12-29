/**
 * The folder table from docs/plan.md: what each folder may import from.
 * Lint enforces it, and it says which folders are the core. A new folder has to be added here
 * and in docs/plan.md before anything in it passes lint.
 */
export const MAY_IMPORT_FROM = {
  'src/engine': [],
  'src/counting': ['src/engine'],
  'src/heat': ['src/engine', 'src/counting'],
  'src/progress': ['src/engine', 'src/counting', 'src/heat'],
  'src/table': ['src/engine', 'src/counting', 'src/progress', 'src/heat'],
  'src/story': ['src/progress'],
  'src/audio': [],
  'src/ui': [
    'src/engine',
    'src/counting',
    'src/progress',
    'src/heat',
    'src/table',
    'src/story',
    'src/audio',
  ],
  tools: ['src/engine', 'src/counting', 'src/progress', 'src/heat'],
} as const satisfies Record<string, readonly string[]>;

export type Folder = keyof typeof MAY_IMPORT_FROM;

/** No browser code, no random numbers, and every test proved by `npm run prove`. */
export const CORE = ['src/engine', 'src/counting', 'src/progress', 'src/heat'] as const;

export function isCore(file: string): boolean {
  return CORE.some((folder) => file.startsWith(`${folder}/`));
}
