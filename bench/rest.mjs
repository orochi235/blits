// What a mix at rest costs a host, before and after a mix at rest could sleep further: `gpu`, a host
// that syncs and asks for a channel every frame over landed springs; `signal`, a ticker over frozen
// voices weighted by a `level`. `old` rows put back the two checks that stop the work, by editing
// the bundle's source. One line a row as it ends, and every sample in <out>.json.
//   node bench/rest.mjs --out bench/runs/<date>-rest [--secs 20]     on a Mac doing nothing else
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { cpus, hostname } from 'node:os';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const arg = (name, or) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? or : process.argv[i + 1];
};
const out = arg('--out');
const secs = Number(arg('--secs', 20));
if (!out || process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log('usage: node bench/rest.mjs --out <prefix> [--secs 20]');
  process.exit(out || process.argv.includes('--help') || process.argv.includes('-h') ? 0 : 1);
}
const root = new URL('..', import.meta.url).pathname;
const OLD = [
  [/src\/gpu\/side\.ts$/, 'if (!this.standing()) this.refresh();', 'this.refresh();'],
  [/src\/rests\.ts$/, 'mix.opts.history === undefined &&', 'false &&'],
];
const PAGE = `
import { gpu, gpuOf } from './src/gpu/engine.ts';
import { keys, kit, level, mix, spring, sum, ticker } from './src/index.ts';
window.start = async (row) => {
  const K = kit({ x: sum() });
  const n = row === 'gpu' ? 500000 : 10000;
  const cells = Array.from({ length: n }, (_, i) => ({ i }));
  window.frames = 0;
  if (row === 'gpu') {
    const device = await (await navigator.gpu.requestAdapter()).requestDevice();
    const m = mix(K, { name: 'rest', engine: gpu({ device }) });
    m.sync(0);
    m.cue({ patch: spring('x', { from: 0, to: 1 }), subjects: cells });
    gpuOf(m).subjects(cells, () => ({}));
    gpuOf(m).channel('x');
    await gpuOf(m).ready;
    requestAnimationFrame(function f(t) {
      window.frames++;
      m.sync(t);
      gpuOf(m).channel('x');
      requestAnimationFrame(f);
    });
  } else {
    const m = mix(K, { name: 'rest' });
    const loop = ticker();
    loop.add(m);
    m.cue({ patch: keys(100, [{ at: 0, delta: { x: 1 } }, { at: 1, delta: { x: 2 } }]), subjects: cells, weight: level(0.5), freeze: 'after' });
    const pose = m.pose();
    loop.after(() => {
      window.frames++;
      for (const c of cells) m.probe(c, pose);
    });
  }
};`;
const bundle = async (old) => {
  const hit = new Set();
  const r = await build({
    stdin: { contents: PAGE, resolveDir: root, loader: 'ts' },
    bundle: true,
    format: 'esm',
    write: false,
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'error',
    plugins: [
      {
        name: 'old',
        setup(b) {
          if (!old) return;
          for (const [filter, from, to] of OLD)
            b.onLoad({ filter }, ({ path }) => {
              const s = readFileSync(path, 'utf8');
              if (!s.includes(from)) throw new Error(`rest: ${path} no longer has ${from}`);
              hit.add(from);
              return { contents: s.replace(from, to), loader: 'ts' };
            });
        },
      },
    ],
  });
  if (old && hit.size !== OLD.length) throw new Error('rest: a check was not put back');
  return r.outputFiles[0].text;
};
const pages = { new: await bundle(false), old: await bundle(true) };
const server = createServer((req, res) => {
  const js = /^\/(new|old)\.js$/.exec(req.url);
  if (js) return res.writeHead(200, { 'content-type': 'text/javascript' }).end(pages[js[1]]);
  const which = req.url.slice(1);
  res
    .writeHead(200, { 'content-type': 'text/html' })
    .end(`<!doctype html><script type="module" src="/${which}.js"></script>`);
});
await new Promise((r) => server.listen(0, 'localhost', r));
const browser = await chromium.launch({
  headless: true,
  channel: 'chromium',
  args: ['--enable-unsafe-webgpu'],
});
const cdp = await browser.newBrowserCDPSession();
const util = () =>
  Number(
    /"Device Utilization %"=(\d+)/.exec(
      execFileSync('ioreg', ['-r', '-d', '1', '-w', '0', '-c', 'IOAccelerator'], {
        encoding: 'utf8',
      }),
    )?.[1],
  );
const cpuTime = (pids) =>
  execFileSync('ps', ['-o', 'time=', '-p', pids.join(',')], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .reduce((t, l) => {
      const [m, s] = l.trim().split(':').slice(-2);
      return t + Number(m) * 60 + Number(s);
    }, 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = ['gpu', 'signal'].flatMap((r) => ['old', 'new', 'new', 'old'].map((v) => [r, v]));
const records = [];
for (const [k, [row, v]] of rows.entries()) {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    window.submits = 0;
    const was = window.GPUQueue?.prototype.submit;
    if (was)
      window.GPUQueue.prototype.submit = function (...a) {
        window.submits++;
        return was.apply(this, a);
      };
  });
  await page.goto(`http://localhost:${server.address().port}/${v}`);
  await page.waitForFunction(() => window.start);
  await page.evaluate((r) => window.start(r), row);
  await sleep(6000);
  const pids = (await cdp.send('SystemInfo.getProcessInfo')).processInfo.map((p) => p.id);
  const at = () => page.evaluate(() => ({ frames: window.frames, submits: window.submits }));
  const a = await at();
  const c = cpuTime(pids);
  const t = Date.now();
  const gpu = [];
  while (Date.now() - t < secs * 1000) {
    gpu.push(util());
    await sleep(250);
  }
  const took = (Date.now() - t) / 1000;
  const b = await at();
  const rec = {
    row,
    version: v,
    host: hostname(),
    cpu: cpus()[0].model,
    secs: took,
    framesPerSec: (b.frames - a.frames) / took,
    submitsPerSec: (b.submits - a.submits) / took,
    processCpu: (cpuTime(pids) - c) / took,
    gpu,
  };
  records.push(rec);
  writeFileSync(`${out}.json`, `${JSON.stringify(records, null, 1)}\n`);
  const f = (x) => x.toFixed(1).padStart(6);
  console.log(
    `${k + 1}/${rows.length} ✓ ${row.padEnd(6)} ${v}  gpu mean ${f(gpu.reduce((x, y) => x + y, 0) / gpu.length)}%  cpu ${f(100 * rec.processCpu)}%  frames/s ${f(rec.framesPerSec)}  submits/s ${f(rec.submitsPerSec)}`,
  );
  await page.close();
}
await browser.close();
server.close();
