// Loads the built playground once per preset in headless Chromium, plays a second, and fails on any
// console error, page error, a stage that drew nothing, or a flow, timing, both or desk diagram that drew nothing, or no read back and ahead panel;
// then a live ramp and mute and a save that opens again (`smoke-actions.mjs`). `--shots <dir>`
// keeps the screenshots, which otherwise go to a temp directory removed on exit. `--throttle <n>`
// slows the page's CPU n times, as a CI runner can be; `--only <name,...>` runs just those presets
// and skips the actions.
import {
  createReadStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { actions, pickPreset, presetMenu } from './smoke-actions.mjs';

// Pixels differing from the corner-pixel background by more than 24 in any channel. A flow canvas is
// WebGL, so it is read from a Playwright screenshot rather than from the canvas.
const FLOW_INK_MIN = 200;
async function inkPixels(b64) {
  const img = new Image();
  img.src = `data:image/png;base64,${b64}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let n = 0;
  for (let k = 0; k < d.length; k += 4) {
    if (
      Math.abs(d[k] - d[0]) > 24 ||
      Math.abs(d[k + 1] - d[1]) > 24 ||
      Math.abs(d[k + 2] - d[2]) > 24
    )
      n++;
  }
  return n;
}

/** How long a diagram may take to draw, ms, polled rather than waited out: a slow runner needs more. */
const DRAW_MS = 15000;

/**
 * The first screenshot of `locator` showing `FLOW_INK_MIN` ink pixels, tried until `DRAW_MS` runs
 * out; null, with the ink of the last try, when none did.
 */
async function drawn(page, locator) {
  const until = Date.now() + DRAW_MS;
  for (;;) {
    const png = await locator
      .first()
      .screenshot({ timeout: DRAW_MS })
      .catch(() => null);
    const ink = png ? await page.evaluate(inkPixels, png.toString('base64')) : 0;
    if (ink >= FLOW_INK_MIN) return png;
    if (Date.now() > until) return null;
    await page.waitForTimeout(250);
  }
}

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const server = createServer((req, res) => {
  let path = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
  if (!existsSync(path)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
  createReadStream(path).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}/`;

const shotsAt = process.argv.indexOf('--shots');
const kept = shotsAt > 0 ? process.argv[shotsAt + 1] : null;
if (kept) mkdirSync(kept, { recursive: true });
const shots = kept ?? mkdtempSync(join(tmpdir(), 'playground-smoke-'));

const flag = (name) => {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : undefined;
};
const throttle = Number(flag('--throttle') ?? 1);
const only = flag('--only')?.split(',');
if (!(throttle >= 1))
  throw new Error(`--throttle takes a number from 1, not ${flag('--throttle')}`);
/** A page, slowed by `--throttle`. */
async function pageOf(opts) {
  const page = await browser.newPage(opts);
  if (throttle > 1) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  }
  return page;
}

const browser = await chromium.launch({ headless: true });
let failed = 0;
try {
  const probe = await browser.newPage();
  await probe.goto(origin, { waitUntil: 'networkidle' });
  await presetMenu(probe).click();
  const names = await probe.getByRole('option').allTextContents();
  await probe.close();
  if (names.length === 0) throw new Error('no presets in the preset menu');
  for (const [i, name] of names.entries()) {
    if (only && !only.includes(name)) continue;
    const page = await pageOf({ viewport: { width: 1400, height: 900 } });
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(origin, { waitUntil: 'networkidle' });
    await pickPreset(page, name);
    await page.waitForTimeout(1000);
    const stage = await page.locator('section[aria-label=stage] canvas').evaluate((c) => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      for (let k = 3; k < d.length; k += 4) if (d[k] > 0) return true;
      return false;
    });
    if (!stage) errors.push('stage drew nothing');
    // Paused, the page is idle, so a slow runner can take a steady screenshot of each diagram.
    const pause = page.getByRole('button', { name: 'Pause', exact: true });
    if ((await pause.count()) > 0) await pause.click();
    for (const [tab, label] of [
      [null, 'flow'],
      ['Timing', 'timing'],
      ['Both', 'both'],
    ]) {
      if (tab) await page.getByRole('tab', { name: tab }).click();
      const png = await drawn(page, page.locator(`section[aria-label=${label}] canvas`));
      if (!png) errors.push(`${label} drew nothing`);
    }
    await page.getByLabel('edit', { exact: true }).check();
    await page.waitForTimeout(200);
    const shot = (suffix) =>
      join(shots, `${String(i + 1).padStart(2, '0')}-${name.replaceAll(' ', '-')}${suffix}.png`);
    await page.screenshot({ path: shot('') });
    await page
      .locator('section[aria-label="read back and ahead"]')
      .screenshot({ timeout: DRAW_MS, path: shot('-read') })
      .catch(() => errors.push('read back and ahead panel missing'));
    await page.getByRole('tab', { name: 'Desk' }).click();
    const deskPng = await drawn(page, page.locator('section[aria-label=desk] svg'));
    if (deskPng) writeFileSync(shot('-desk'), deskPng);
    else errors.push('desk drew nothing');
    const ok = errors.length === 0;
    if (!ok) failed++;
    console.log(`${String(i + 1).padStart(2)}/${names.length}  ${ok ? 'ok  ' : 'FAIL'}  ${name}`);
    for (const e of errors) console.log(`       ${e}`);
    await page.close();
  }
  if (!only) {
    const acted = await actions(browser, origin, shots);
    if (acted.length > 0) failed++;
    console.log(`${acted.length ? 'FAIL' : 'ok  '}  live ramp and mute, save and open, ?panel`);
    for (const e of acted) console.log(`       ${e}`);
  }
} finally {
  await browser.close();
  server.close();
  if (!kept) rmSync(shots, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
