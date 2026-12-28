// Opens demos of the built site with `?panel` in headless Chromium with WebGPU, and checks what
// CLAUDE.md asks of a demo: the page loads with no console or page error, the panel lists the
// demo's mixes, holding the clock stills the picture, a seek back moves it and puts the demo's
// buttons as they were then, and a seek forward again restores both. Build the site first.
//   node site/scripts/panel-check.mjs                          # every demo in panel-demos.json
//   node site/scripts/panel-check.mjs examples/hit-flash.ts    # the demos named, by file in src/live
// Each demo there names its page, its file, the mixes the panel lists, and what to do between the
// two times sought: `press` an element, or `slide` the first slider to a value. `watch` names the
// part to compare where the rest counts frames, or belongs to a mix on another clock. `drifts` gives
// the known reason a seek forward does not restore the picture, and fails once it does. `locks` gives
// the reason a demo's buttons turn off while the panel holds its mix, and leaves that out of the
// comparison. `rests` is a last step once the clock is free: `slide` the first slider to a value, and
// the text of `part` has to come to include `text` within `within` ms. `--shots <dir>` keeps a
// screenshot of each demo held, after the seek back, and after the seek forward.
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const at = process.argv.indexOf('--shots');
const shots = at > 0 ? process.argv[at + 1] : null;
if (shots) mkdirSync(shots, { recursive: true });
const named = process.argv
  .slice(2)
  .filter((a, i, all) => a !== '--shots' && all[i - 1] !== '--shots');
const all = JSON.parse(readFileSync(new URL('panel-demos.json', import.meta.url), 'utf8'));
for (const n of named) if (!all.some((d) => d.of === n)) throw new Error(`no demo ${n}`);
const demos = named.length === 0 ? all : all.filter((d) => named.includes(d.of));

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

// The full browser in new headless mode reaches the real GPU; the default headless shell gets SwiftShader.
const browser = await chromium.launch({
  headless: true,
  channel: 'chromium',
  args: ['--enable-unsafe-webgpu'],
});
/** The mix the panel lists last under `name`, and the time it stands at. */
const standing = (page, name) =>
  page.evaluate(
    (name) =>
      globalThis[Symbol.for('@msb235/blits/watch/1')]?.entries().findLast((e) => e.name === name)
        ?.mix.now ?? null,
    name,
  );
/**
 * How two screenshots differ, or null where they show the same. The browser rounds a moved element's
 * edges its own way each time, so a pixel within 2 levels of 255 is the same.
 */
const differing = (page, a, b) =>
  page.evaluate(
    async (shots) => {
      const [one, two] = await Promise.all(
        shots.map(async (src) => {
          const image = await createImageBitmap(await (await fetch(src)).blob());
          const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d');
          ctx.drawImage(image, 0, 0);
          return ctx.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      let count = 0;
      let most = 0;
      for (let i = 0; i < one.length; i += 4) {
        const by = Math.max(...[0, 1, 2].map((k) => Math.abs(one[i + k] - two[i + k])));
        if (by > 2) count++;
        most = Math.max(most, by);
      }
      return count === 0 ? null : `${count} of ${one.length / 4} pixels, by up to ${most} of 255`;
    },
    [a, b].map((shot) => `data:image/png;base64,${shot.toString('base64')}`),
  );
let failed = 0;
console.log(`onto: plan ${demos.length}`);
for (const [
  k,
  { page: path, of, mixes: listedMixes, explainer, press, slide, watch, drifts, locks, rests },
] of demos.entries()) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const problems = [];
  let listed = [];
  try {
    const route = path === 'index' ? '/' : `/${path}/`;
    await page.goto(`${origin}${route}?panel`);
    await page.locator('.bp-pill').waitFor({ timeout: 15_000 });
    await page.click('.bp-pill button[title="open"]');
    await page.locator('.bp-window').waitFor();
    const nth = all
      .filter((d) => d.page === path && !!d.explainer === !!explainer)
      .findIndex((d) => d.of === of);
    const demo = page.locator(explainer ? 'figure.explainer' : 'figure.live').nth(nth);
    // A demo starts once it is on screen.
    await demo.scrollIntoViewIfNeeded();
    const mixes = explainer
      ? [await demo.getAttribute('data-mix'), await demo.getAttribute('data-twin-mix')].filter(
          Boolean,
        )
      : listedMixes;
    if (!mixes.length) throw new Error('the explainer has no named mix');
    for (const name of mixes)
      await page.waitForFunction(
        (name) =>
          globalThis[Symbol.for('@msb235/blits/watch/1')]
            ?.entries()
            .some((e) => e.name === name && e.mix.now > 0),
        name,
        { timeout: 15_000 },
      );
    const output = explainer ? demo : demo.locator('.live-output');
    // The panel's own window can lie over the demo, and its readings change with every seek.
    const drawn = explainer
      ? demo.locator('.explainer-stage canvas')
      : watch === undefined
        ? output
        : output.locator(watch).first();
    const picture = () =>
      drawn.screenshot({ style: '.bp-window, .bp-pill { visibility: hidden }' });
    const controls = () =>
      output.evaluate(
        (el, { slid, locks }) => {
          const told = [...el.querySelectorAll('button:not(.stage-control)')].map(
            (b) => `${b.textContent} ${b.getAttribute('aria-pressed')} ${locks || b.disabled}`,
          );
          if (slid) told.push(el.querySelector('input[type=range]').value);
          return told.join('\n');
        },
        { slid: slide !== undefined, locks: locks !== undefined },
      );
    if (press !== undefined || slide !== undefined) await page.waitForTimeout(600);
    const was = await controls();
    const before = await standing(page, mixes[0]);
    await page.waitForTimeout(100);
    // Forced, since a dot that never rests is never `stable`.
    if (press !== undefined) await output.locator(press).first().click({ force: true });
    if (slide !== undefined) await output.locator('input[type=range]').first().fill(slide);
    await page.waitForTimeout(500);

    const menu = page.locator('select[aria-label="mix"]');
    listed = await menu.locator('option').allTextContents();
    const ids = await menu
      .locator('option')
      .evaluateAll((options) => options.map((o) => ({ text: o.textContent, value: o.value })));
    const option = (name) =>
      ids.findLast(({ text }) => text === name || text.startsWith(`${name} `))?.value;
    for (const name of mixes)
      if (option(name) === undefined) problems.push(`panel does not list ${name}`);
    await menu.selectOption(option(mixes[0]));
    // Sent rather than clicked, so the pointer stays where the press left it.
    await page.locator('.bp-bar button[title="hold the clock"]').dispatchEvent('click');
    await page.locator('.bp-bar button[title="free the clock"]').waitFor();
    await page.waitForTimeout(300);
    const held = await picture();
    const is = await controls();
    await page.waitForTimeout(700);
    const moved = await differing(page, held, await picture());
    if (moved !== null) problems.push(`the picture moved while held: ${moved}`);
    const scrub = page.locator('.bp-bar .bp-scrub');
    if (await scrub.isDisabled()) problems.push('the scrub bar is off');
    else {
      const after = await standing(page, mixes[0]);
      const seek = async (to) => {
        // As a drag does it. `fill` refuses a value the browser gives back rounded, as it can a long one.
        await scrub.evaluate((bar, value) => {
          const { set } = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
          set.call(bar, value);
          bar.dispatchEvent(new Event('input', { bubbles: true }));
        }, String(to));
        await page.waitForTimeout(400);
        return picture();
      };
      const sought = await seek(before);
      if ((await differing(page, held, sought)) === null)
        problems.push('the seek back did not move the picture');
      if ((await controls()) !== was)
        problems.push(`the seek back left the controls\n${await controls()}\nnot\n${was}`);
      const again = await seek(after);
      const off = await differing(page, held, again);
      if (drifts === undefined && off !== null)
        problems.push(`the seek forward did not restore the picture: ${off}`);
      if (drifts !== undefined && off === null)
        problems.push(`the picture is restored, so drop its \`drifts\`: ${drifts}`);
      if ((await controls()) !== is)
        problems.push(`the seek forward left the controls\n${await controls()}\nnot\n${is}`);
      if (shots) {
        const name = of.replace(/\.ts$/, '').replaceAll('/', '-');
        writeFileSync(join(shots, `${name}-held.png`), held);
        writeFileSync(join(shots, `${name}-sought.png`), sought);
        writeFileSync(join(shots, `${name}-again.png`), again);
      }
    }
    await page.locator('.bp-bar button[title="free the clock"]').dispatchEvent('click');
    await page.locator('.bp-bar button[title="hold the clock"]').waitFor();
    await page.waitForTimeout(300);
    if (rests !== undefined) {
      await output.locator('input[type=range]').first().fill(rests.slide);
      await page.waitForTimeout(rests.within);
      const text = await output.locator(rests.part).first().textContent();
      if (!text.includes(rests.text))
        problems.push(`at rest \`${rests.part}\` reads\n${text}\nnot\n${rests.text}`);
    }
  } catch (e) {
    problems.push(String(e));
  }
  problems.push(...errors.map((e) => `console: ${e}`));
  const gpu = await page.evaluate(async () => !!(await navigator.gpu?.requestAdapter()));
  console.log(
    `${k + 1}/${demos.length} ${problems.length === 0 ? '✓' : '✗'} ${of}  webgpu ${gpu ? 'yes' : 'no'}  mixes ${listed.slice(1).join(', ')}${problems.map((p) => `\n      ${p}`).join('')}`,
  );
  if (problems.length > 0) failed++;
  await page.close();
}
await browser.close();
server.close();
console.log(failed === 0 ? 'all passed' : `${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
