import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';

// `npm run test:hardening` runs the seeded fuzz and property sweeps in test/hardening alone; every
// other run leaves them out.
const hardening = process.env.BLITS_HARDENING === '1';

export default defineConfig({
  // The engine is not a workspace member, so a package testing against it reads its source.
  resolve: {
    alias: {
      '@msb235/blits/testing': fileURLToPath(new URL('./src/testing.ts', import.meta.url)),
      '@msb235/blits/gpu': fileURLToPath(new URL('./src/gpu.ts', import.meta.url)),
      '@msb235/blits/show': fileURLToPath(new URL('./src/show.ts', import.meta.url)),
      '@msb235/blits': fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      '@msb235/blits-panel': fileURLToPath(
        new URL('./packages/panel/src/index.ts', import.meta.url),
      ),
      '@msb235/blits-quarks': fileURLToPath(
        new URL('./packages/quarks/src/index.ts', import.meta.url),
      ),
      '@msb235/blits-rapier': fileURLToPath(
        new URL('./packages/rapier/src/index.ts', import.meta.url),
      ),
      '@msb235/blits-tone': fileURLToPath(new URL('./packages/tone/src/index.ts', import.meta.url)),
      '@stress': fileURLToPath(new URL('./apps/stress/src', import.meta.url)),
      '@pg': fileURLToPath(new URL('./apps/playground/src', import.meta.url)),
      '@brand': fileURLToPath(new URL('./brand', import.meta.url)),
    },
  },
  test: {
    // A CI runner can take over 5 s on a test that draws a whole demo.
    testTimeout: 30_000,
    // For the tests that check a mix nobody holds is collected.
    execArgv: ['--expose-gc'],
    setupFiles: ['test/setup.ts'],
    include: hardening
      ? ['test/hardening/**/*.test.ts']
      : [
          'test/**/*.test.ts',
          'packages/*/test/**/*.test.ts',
          'apps/playground/test/**/*.test.ts',
          'apps/devtools/test/**/*.test.ts',
          'apps/stress/test/**/*.test.ts',
          'apps/fireworks/test/**/*.test.ts',
          'site/src/**/*.test.ts',
        ],
    exclude: hardening ? configDefaults.exclude : [...configDefaults.exclude, 'test/hardening/**'],
  },
});
