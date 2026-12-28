import path from 'node:path';
import type { Rule } from 'eslint';
import { isCore, MAY_IMPORT_FROM, type Folder } from '../folders.ts';

const TABLE: Record<string, readonly string[]> = MAY_IMPORT_FROM;

/** What a core file may import besides the project's own folders: the test tool, in tests only. */
const CORE_TEST_PACKAGES = ['vitest'];

/** The table folder a file belongs to, or the place it is in when that isn't in the table. */
function placeOf(file: string): string {
  const [top = '', next = '', ...rest] = file.split('/');
  if (top !== 'src') return top;
  // Files directly in src/ start the app and join the folders together. Nothing imports them.
  return rest.length > 0 ? `src/${next}` : 'src (the files that start the app)';
}

function isFolder(place: string): place is Folder {
  return Object.hasOwn(TABLE, place);
}

/** Enforces the "May import from" column of the folder table in docs/plan.md. */
export const folderImports: Rule.RuleModule = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      folder:
        '{{from}}/ may not import from {{to}}/. It may import from: {{allowed}}. The folder table is in docs/plan.md.',
      package:
        '{{from}}/ is core code and may not import the package "{{name}}". The core stays free of browser code and packages.',
      unknownFolder:
        '{{from}}/ is not in the folder table. Add it to tools/folders.ts and docs/plan.md first.',
      unclear: 'Core code may only import a fixed file name, so that this rule can check it.',
    },
  },
  create(context) {
    const root = context.cwd;
    const file = path.relative(root, context.filename).split(path.sep).join('/');
    const from = placeOf(file);
    const core = isCore(file);

    if (!isFolder(from)) {
      if (!/^src\/[^/]+$/.test(from)) return {};
      return {
        Program(node) {
          context.report({ node, messageId: 'unknownFolder', data: { from } });
        },
      };
    }
    const allowed = TABLE[from] ?? [];

    function check(node: Rule.Node, source: unknown) {
      const specifier = (source as { value?: unknown } | null | undefined)?.value;
      if (typeof specifier !== 'string') {
        if (core) context.report({ node, messageId: 'unclear' });
        return;
      }
      if (!/^[./]/.test(specifier)) {
        const inTest = /\.test\.tsx?$/.test(file);
        if (core && !(inTest && CORE_TEST_PACKAGES.includes(specifier))) {
          context.report({ node, messageId: 'package', data: { from, name: specifier } });
        }
        return;
      }
      // Vite reads a leading slash as the project root.
      const target = specifier.startsWith('/')
        ? path.join(root, specifier)
        : path.resolve(path.dirname(context.filename), specifier);
      const to = placeOf(path.relative(root, target).split(path.sep).join('/'));
      if (to === from || allowed.includes(to)) return;
      context.report({
        node,
        messageId: 'folder',
        data: { from, to, allowed: allowed.join(', ') || 'nothing' },
      });
    }

    return {
      ImportDeclaration: (node) => check(node, node.source),
      ExportAllDeclaration: (node) => check(node, node.source),
      ExportNamedDeclaration: (node) => {
        if (node.source) check(node, node.source);
      },
      ImportExpression: (node) => check(node, node.source),
      // import('./file.ts') used as a type
      TSImportType: (node: Rule.Node) => check(node, 'source' in node ? node.source : undefined),
    };
  },
};
