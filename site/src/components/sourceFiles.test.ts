import { describe, expect, it } from 'vitest';
import { ALIASES, repoPathOf, sourceFiles } from './sourceFiles';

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

it('follows @brand/* and @pg/* through the site tsconfig, and names them from the repository root', () => {
  const brand = `${ALIASES['@brand/']}hues.js`;
  const track = `${ALIASES['@pg/']}widgets/track.ts`;
  const files = new Map([
    [
      'kit/Main.tsx',
      "import { hues } from '@brand/hues.js';\nimport { area } from '@pg/widgets/track';",
    ],
    [brand, ''],
    [track, "import { react } from 'react';\nimport './shared';"],
    [`${ALIASES['@pg/']}widgets/shared.ts`, ''],
  ]);
  const found = sourceFiles('kit/Main.tsx', (name) => files.get(name));
  expect(found.map(repoPathOf)).toEqual([
    'site/src/explainers/kit/Main.tsx',
    'brand/hues.js',
    'apps/playground/src/widgets/track.ts',
    'apps/playground/src/widgets/shared.ts',
  ]);
});

it.each(['~/helper', '@/helper', '#lib/helper', '/abs/helper'])(
  'refuses %s, which is neither relative, a package, nor an allowed alias',
  (spec) => {
    expect(() => sourceFiles('Main.tsx', () => `import '${spec}';`)).toThrow(/neither relative/);
  },
);

it('follows JSX substitution and extensionless JavaScript, ignoring asset URLs', () => {
  const brand = `${ALIASES['@brand/']}hues.js`;
  const files = new Map([
    ['Main.tsx', "import './chart.jsx'; import '@brand/hues'; import '@brand/out/logo.svg?url';"],
    ['chart.ts', ''],
    ['chart.tsx', ''],
    [brand, ''],
  ]);
  expect(sourceFiles('Main.tsx', (name) => files.get(name))).toEqual([
    'Main.tsx',
    'chart.tsx',
    brand,
  ]);
});

it('follows transitive local stylesheet imports', () => {
  const files = new Map([
    ['Main.tsx', "import './theme.css';"],
    ['theme.css', '@import "base.css"; @import url(./colors.css); /* @import "./missing.css"; */'],
    ['base.css', '@import url("https://example.com/styles.css");'],
    ['colors.css', '@import "./theme.css";'],
  ]);
  expect(sourceFiles('Main.tsx', (name) => files.get(name))).toEqual([
    'Main.tsx',
    'theme.css',
    'base.css',
    'colors.css',
  ]);
});

it('lists JSON data without following text inside it', () => {
  const files = new Map([
    ['Main.tsx', "import './data.json';"],
    ['data.json', '{"example": "import whatever from nowhere"}'],
  ]);
  expect(sourceFiles('Main.tsx', (name) => files.get(name))).toEqual(['Main.tsx', 'data.json']);
});

it.each(['/lean', '/gpu'])('refuses blits subpath %s', (subpath) => {
  expect(() => sourceFiles('Main.tsx', () => `import '@msb235/blits${subpath}';`)).toThrow(
    /import blits as @msb235\/blits/,
  );
});

it('allows the blits entry and separate packages', () => {
  expect(
    sourceFiles('Main.tsx', () => "import '@msb235/blits'; import '@msb235/blits-panel';"),
  ).toEqual(['Main.tsx']);
});

it.each([
  ["import './sample.ts?raw';", false],
  ["import './sample.ts?raw'; import './sample.ts';", true],
  ["import './sample.ts'; import './sample.ts?raw';", true],
])('walks modules but only lists raw text for %s', (code, follow) => {
  const files = new Map([
    ['Main.tsx', code],
    ['sample.ts', "import './helper';"],
    ...(follow ? [['helper.ts', ''] as const] : []),
  ]);
  expect(sourceFiles('Main.tsx', (name) => files.get(name))).toEqual(
    follow ? ['Main.tsx', 'sample.ts', 'helper.ts'] : ['Main.tsx', 'sample.ts'],
  );
});

it.each([
  ['./palette.js', ['palette.js', 'palette.ts'], 'palette.js'],
  ['./palette.jsx', ['palette.jsx', 'palette.tsx'], 'palette.jsx'],
  ['./palette', ['palette.js', 'palette.ts'], 'palette.js'],
  ['./palette.js', ['palette.ts', 'palette.d.ts'], 'palette.ts'],
  ['./palette', ['palette.d.ts'], 'palette.d.ts'],
  ['./palette.js', ['palette.d.ts'], 'palette.d.ts'],
  ['./palette.jsx', ['palette.d.ts'], 'palette.d.ts'],
  ['./palette', ['palette.d.ts', 'palette/index.js'], 'palette/index.js'],
  ['./palette/', ['palette/index.d.ts'], 'palette/index.d.ts'],
])('resolves %s with %j to %s', (spec, paths, expected) => {
  const files = new Map(paths.map((path) => [path, '']));
  files.set('Main.tsx', `import '${spec}';`);
  expect(sourceFiles('Main.tsx', (name) => files.get(name))).toEqual(['Main.tsx', expected]);
});

it.each([
  '@import/* comment */"./base.css";',
  '@IMPORT "./base.css";',
  '@import URL("./base.css") layer(theme) screen;',
  '@import url(./base.css);',
])('reads the stylesheet dependency in %s', (code) => {
  const files = new Map([
    ['main.css', code],
    ['base.css', ''],
  ]);
  expect(sourceFiles('main.css', (name) => files.get(name))).toEqual(['main.css', 'base.css']);
});

it('ignores @import inside CSS comments, strings and nested rules', () => {
  const code = `
    /* @import './comment.css'; */
    .example::before { content: '/* @import "example.css"; */ @import "theme.css";'; }
    @media screen { @import './nested.css'; }
  `;
  expect(sourceFiles('main.css', (name) => (name === 'main.css' ? code : undefined))).toEqual([
    'main.css',
  ]);
});

it('leaves package stylesheets out of the listing', () => {
  const code = '@import "@weasel-js/labkit/styles.css";';
  expect(sourceFiles('main.css', (name) => (name === 'main.css' ? code : undefined))).toEqual([
    'main.css',
  ]);
});

it('reports missing explicitly relative stylesheets', () => {
  const code = '@import "./missing.css";';
  expect(() => sourceFiles('main.css', (name) => (name === 'main.css' ? code : undefined))).toThrow(
    /imports \.\/missing.css/,
  );
});
