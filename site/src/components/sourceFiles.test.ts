import { describe, expect, it } from 'vitest';
import { sourceFiles } from './sourceFiles';

describe('source files', () => {
  it('reads actual imports and follows TSX directory entries', () => {
    const files: Record<string, string> = {
      'Main.tsx': `
        // import './removed'
        const note = "from './missing'";
        import { draw } from "./widgets";
        import type { Shape } from './shape';
        export { helper } from "./helper";
      `,
      'widgets/index.tsx': "import '../Main';",
      'shape.ts': '',
      'helper.ts': '',
    };
    expect(sourceFiles('Main.tsx', (name) => files[name])).toEqual([
      'Main.tsx',
      'widgets/index.tsx',
      'shape.ts',
      'helper.ts',
    ]);
  });

  it('rejects an import that leaves the explainer tree', () => {
    const files: Record<string, string> = {
      'Main.tsx': "import '../helper';",
      'helper.ts': '',
    };
    expect(() => sourceFiles('Main.tsx', (name) => files[name])).toThrow(
      /not under src\/explainers/,
    );
  });
});

it.each([
  ["async function setup() { await import('./Controls'); }", 'Controls.tsx'],
  ["type Props = import('./controls').Props;", 'controls.ts'],
  ["import './widgets/';", 'widgets/index.tsx'],
  ["import './chart.js';", 'chart.ts'],
])('follows %s and its transitive dependencies', (code, path) => {
  const files = new Map([
    ['Main.tsx', code],
    [path, `export * from '${path.includes('/') ? '..' : '.'}/shared';`],
    ['shared.ts', 'export type Props = object;'],
  ]);
  expect(sourceFiles('Main.tsx', (name) => files.get(name))).toEqual([
    'Main.tsx',
    path,
    'shared.ts',
  ]);
});

it('ignores a dynamic import with a computed path', () => {
  expect(sourceFiles('Main.tsx', () => 'import("./" + which);')).toEqual(['Main.tsx']);
});
