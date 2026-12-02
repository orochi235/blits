// What an open page costs: GPU utilization, process CPU, and frames, WebGPU submits, and canvas
// draws a second, for pages of a built site left alone. Build the site first, and run it on a Mac
// doing nothing else (`onto do --solo --gui`), since utilization is the whole machine's.
//   node site/scripts/idle-gpu.mjs --out <dir> --secs 30 --wait 3 why guides/status-lights why@blur
// `@blur` takes focus away after the page settles. `blank` is the floor. Each case's every sample
// goes to `<dir>/<case>.json` as it finishes; the line printed is a digest.
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { cpus, hostname } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const flag = (name, or) => {
  const i = args.indexOf(name);
  return i < 0 ? or : args.splice(i, 2)[1];
};
const out = flag('--out', null);
const secs = Number(flag('--secs', 30));
const wait = Number(flag('--wait', 3));
const root = flag('--root', fileURLToPath(new URL('../dist/', import.meta.url)));
if (args.includes('--help') || args.includes('-h') || out === null || args.length === 0) {
  console.log(
    'usage: node site/scripts/idle-gpu.mjs --out <dir> [--secs 30] [--wait 3] [--root dist] <page[@blur]>...',
  );
  process.exit(args.includes('--help') || args.includes('-h') ? 0 : 1);
}
mkdirSync(out, { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((req, res) => {
  let path = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
  if (!existsSync(path)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
  createReadStream(path).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

const gpuNow = () => {
  const s = execFileSync('ioreg', ['-r', '-d', '1', '-w', '0', '-c', 'IOAccelerator'], {
    encoding: 'utf8',
  });
  return Number(/"Device Utilization %"=(\d+)/.exec(s)?.[1] ?? Number.NaN);
};
/** CPU seconds the browser's processes have taken, by kind. */
const cpuOf = (pids) => {
  const s = execFileSync('ps', ['-o', 'pid=,time=', '-p', pids.join(',')], { encoding: 'utf8' });
  let t = 0;
  for (const line of s.trim().split('\n')) {
    const [m, sec] = line.trim().split(/\s+/)[1].split(':').slice(-2);
    t += Number(m) * 60 + Number(sec);
  }
  return t;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

const browser = await chromium.launch({
  headless: true,
  channel: 'chromium',
  args: ['--enable-unsafe-webgpu'],
});
const cdp = await browser.newBrowserCDPSession();
console.log(`onto: plan ${args.length}`);
for (const [k, arg] of args.entries()) {
  const [path, mode] = arg.split('@');
  const page = await browser.newPage({
    viewport: { width: 1600, height: 1000 },
    deviceScaleFactor: 2,
  });
  await page.addInitScript(() => {
    const n = { frames: 0, submits: 0, draws2d: 0, drawsGl: 0 };
    window.__n = n;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) =>
      raf((t) => {
        n.frames++;
        f(t);
      });
    const wrap = (proto, name, key) => {
      const was = proto?.[name];
      if (!was) return;
      proto[name] = function (...a) {
        n[key]++;
        return was.apply(this, a);
      };
    };
    wrap(window.GPUQueue?.prototype, 'submit', 'submits');
    wrap(window.CanvasRenderingContext2D?.prototype, 'drawImage', 'draws2d');
    for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'])
      wrap(window.WebGL2RenderingContext?.prototype, f, 'drawsGl');
  });
  if (path === 'blank') await page.goto('about:blank');
  else await page.goto(`${origin}/${path}/`);
  await sleep(5000);
  if (mode === 'blur')
    await page.evaluate(() => {
      document.hasFocus = () => false;
      window.dispatchEvent(new Event('blur'));
    });
  await sleep(wait * 1000);
  const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
  const pids = processInfo.map((p) => p.id);
  const before = await page.evaluate(() => ({ ...(window.__n ?? {}) }));
  const cpu0 = cpuOf(pids);
  const t0 = Date.now();
  const gpu = [];
  while (Date.now() - t0 < secs * 1000) {
    gpu.push({ ms: Date.now() - t0, util: gpuNow() });
    await sleep(250);
  }
  const took = (Date.now() - t0) / 1000;
  const cpu = (cpuOf(pids) - cpu0) / took;
  const after = await page.evaluate(() => ({ ...(window.__n ?? {}) }));
  const per = Object.fromEntries(
    Object.keys(after).map((x) => [x, (after[x] - (before[x] ?? 0)) / took]),
  );
  const utils = gpu.map((s) => s.util).sort((a, b) => a - b);
  const record = {
    case: arg,
    secs: took,
    host: hostname(),
    cpu: cpus()[0].model,
    browser: browser.version(),
    perSecond: per,
    processCpu: cpu,
    gpu,
  };
  writeFileSync(
    join(out, `${arg.replaceAll('/', '-').replace('@', '-')}.json`),
    `${JSON.stringify(record, null, 1)}\n`,
  );
  const f = (x, d = 1) => (x ?? 0).toFixed(d).padStart(6);
  console.log(
    `${k + 1}/${args.length} ✓ ${arg.padEnd(24)} gpu mean ${f(mean(utils))}% p50 ${f(utils[utils.length >> 1], 0)}% max ${f(utils.at(-1), 0)}%  cpu ${f(100 * cpu)}%  frames/s ${f(per.frames)}  submits/s ${f(per.submits)}  gl ${f(per.drawsGl)}  2d ${f(per.draws2d)}`,
  );
  await page.close();
}
await browser.close();
server.close();
