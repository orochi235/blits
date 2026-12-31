// Bundles each built entry point: `gpu` must carry the readback staging buffer's label, and the
// main and lean entries must not, so nothing of the gpu engine reaches them. Then imports each entry the
// package exports first in a process of its own, as a circular import can load from one and throw from
// another, which vitest hides. Run after `npm run build`.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const LABEL = 'blits gpu readback';
const root = new URL('..', import.meta.url).pathname;

async function carries(entry) {
  const out = await build({
    entryPoints: [`${root}dist/${entry}.js`],
    bundle: true,
    format: 'esm',
    write: false,
    logLevel: 'error',
  });
  return out.outputFiles[0].text.includes(LABEL);
}

let failed = false;
for (const [entry, want] of [
  ['gpu', true],
  ['index', false],
  ['lean', false],
  ['show', false],
]) {
  const has = await carries(entry);
  const ok = has === want;
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${entry}: ${has ? 'carries' : 'lacks'} readback`);
}
const { exports } = JSON.parse(readFileSync(`${root}package.json`, 'utf8'));
for (const [name, { default: file }] of Object.entries(exports)) {
  const url = new URL(file, `file://${root}`).href;
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', `await import('${url}')`], {
    encoding: 'utf8',
  });
  if (run.status !== 0) failed = true;
  console.log(
    run.status === 0
      ? `ok   ${name}: imports first`
      : `FAIL ${name}: imported first\n${run.stderr}`,
  );
}
process.exit(failed ? 1 : 0);
