import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { CORE } from './tools/folders.ts';
import { folderImports } from './tools/lint/folder-imports.ts';

const core = CORE.map((folder) => `${folder}/**/*.{ts,tsx}`);
const tests = ['**/*.test.{ts,tsx}', 'e2e/**/*.ts'];

const noRandomNumbers = {
  object: 'Math',
  property: 'random',
  message: 'Chance enters in one place: the shoe. Pass in the shoe, or a source with a fixed seed.',
};

const coreSyntax = [
  { selector: "MemberExpression[property.name='random']", message: noRandomNumbers.message },
  {
    selector: ":not(MemberExpression[computed=false]) > Identifier[name='Math']",
    message:
      'Core code may only use Math as Math.<name>, so that random numbers have no other name.',
  },
  {
    selector: "MetaProperty[meta.name='import']",
    message: 'Core code runs without a browser or a bundler, so it has no import.meta.',
  },
];

const testSyntax = [
  {
    selector:
      'MemberExpression[object.name=/^(test|it|describe)$/][property.name=/^(skip|skipIf|runIf|todo|fails|only)$/]',
    message: 'A test that is skipped proves nothing. Fix it or delete it.',
  },
  {
    selector:
      "CallExpression[callee.name=/^(before|after)(Each|All)$/] CallExpression[callee.name='expect']",
    message:
      'A check in shared setup makes tests that check nothing look useful. Move it to a test.',
  },
];

// Everything a browser or Node adds to the language itself.
const notInTheLanguage = Object.keys({ ...globals.browser, ...globals.node }).filter(
  (name) => !(name in globals.builtin),
);

// Parts of the language that would let the same shoe and actions give another game.
const notRepeatable = [
  { name: 'Date', message: 'Core code has no clock. Have the caller pass in the time.' },
  { name: 'globalThis', message: 'Core code uses a global by its own name, so lint can check it.' },
];

export default defineConfig(
  globalIgnores(['dist', 'reports', 'coverage', '.stryker-tmp', '.claude', 'docs']),
  globalIgnores(['playwright-report', 'test-results']),
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: { parserOptions: { projectService: true } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    plugins: { project: { rules: { 'folder-imports': folderImports } } },
    rules: {
      'project/folder-imports': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  { files: ['*.js'], languageOptions: { globals: globals.node } },
  { files: ['src/**/*.{ts,tsx}'], ...reactHooks.configs.flat.recommended },
  {
    files: ['tools/**/*.ts', ...tests],
    rules: { 'no-restricted-properties': ['error', noRandomNumbers] },
  },
  {
    files: ['**/*.test.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...testSyntax] },
  },
  {
    files: core,
    // A comment in the code can't switch these off.
    linterOptions: { noInlineConfig: true },
    rules: {
      'no-restricted-properties': ['error', noRandomNumbers],
      'no-restricted-globals': [
        'error',
        {
          globals: [
            ...notRepeatable,
            ...notInTheLanguage.map((name) => ({
              name,
              message: 'Core code runs without a browser. Have the caller pass in what you need.',
            })),
          ],
          checkGlobalObject: true,
        },
      ],
      'no-restricted-syntax': ['error', ...coreSyntax],
    },
  },
  {
    files: CORE.map((folder) => `${folder}/**/*.test.ts`),
    rules: { 'no-restricted-syntax': ['error', ...coreSyntax, ...testSyntax] },
  },
);
