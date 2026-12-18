import { readdirSync } from 'node:fs';
import { describe, it } from 'vitest';
import { tests } from './gpu/harness.js';
import { softDevice } from './gpu/soft-device.js';
import { coverage } from './gpu/wgsl.js';

const seen = coverage();
const dir = new URL('./gpu/', import.meta.url);
for (const file of readdirSync(dir).filter((f) => f.endsWith('.gpu.ts'))) {
  const from = tests.length;
  await import(new URL(file, dir).href);
  const own = tests.slice(from);
  describe(file, () => {
    for (const t of own) it.skipIf(t.browser !== undefined)(t.name, () => t.fn(softDevice(seen)));
  });
}
