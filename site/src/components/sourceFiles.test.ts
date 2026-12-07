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
