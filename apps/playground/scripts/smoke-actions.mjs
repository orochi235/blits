// The smoke run's actions beyond playing a preset: the lab's undo and seams, a live ramp and mute on
// the mix, a save that opens again, and the debug panel on `?panel`. Returns what went wrong, empty when nothing did.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function actions(browser, origin, shots) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(origin, { waitUntil: 'networkidle' });
    errors.push(...(await labHolds(page)));
    await page.screenshot({ path: join(shots, 'lab.png') });
    // The switch's native input is visually hidden; activate it through its keyboard contract.
    const live = page.getByRole('switch', { name: 'live' });
    if (!(await live.isChecked())) await live.press('Space');
    await page.getByRole('switch', { name: 'live', checked: true }).waitFor();
    // A loop brings the wave back until the tape reaches the mute again, so the score has to outlast both looks.
    const length = page.getByLabel('length in ms');
    await length.fill('60000');
    await length.press('Enter');
    await page
      .getByText(/ \/ 60\.00s$/)
      .first()
      .waitFor();
    await page.getByLabel('ramp or mute over, ms').fill('300');
    await page.getByRole('button', { name: 'mute' }).click();
    // A slow runner draws few frames, so this waits for the rest rather than a set time; the second
    // look tells a mute that holds from a wave passing through rest.
    const atRest = page.getByText('subject 0 at rest', { exact: true });
    await atRest.waitFor({ timeout: 10_000 }).catch(() => {});
    await page.waitForTimeout(500);
    if (!(await atRest.isVisible()))
      errors.push('after a mute over 300 ms, subject 0 is away from rest');

    await page.getByRole('tab', { name: 'Voice' }).click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'save' }).click(),
    ]);
    const saved = join(shots, download.suggestedFilename());
    await download.saveAs(saved);
    if (download.suggestedFilename() !== 'stagger-wave.blits.json')
      errors.push(`saved as ${download.suggestedFilename()}`);
    await pickPreset(page, 'crossfade');
    await page.locator('input[type=file]').setInputFiles(saved);
    await page.waitForTimeout(200);
    const title = await presetMenu(page).textContent();
    if (title !== 'stagger wave') errors.push(`opening the saved file shows "${title}"`);
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
    await page.getByText('bad.json holds no composition').waitFor({ timeout: 2000 });

    const text = await readFile(saved, 'utf8');
    const legacy = JSON.stringify({ ...JSON.parse(text), title: 'Café' });
    await page.locator('input[type=file]').setInputFiles({
      name: 'legacy.json',
      mimeType: 'application/json',
      buffer: Buffer.from(legacy, 'latin1'),
    });
    await page.getByText('could not read legacy.json').waitFor({ timeout: 2000 });
    await deskKeys(page);

    // Reload with an animated composition, so a debugger step changes stage pixels.
    await pickPreset(page, 'stagger wave');
    await page.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem('blits-playground:composition') ?? 'null')?.title ===
        'stagger wave',
    );
    await page.goto(`${origin}?panel`, { waitUntil: 'networkidle' });
    errors.push(...(await panelHolds(page)));
    await page.screenshot({ path: join(shots, 'panel.png') });
  } catch (e) {
    const [first, ...rest] = e.message.split('\n');
    const waited = rest.find((l) => l.includes('waiting for'));
    errors.push(waited ? `${first} (${waited.trim()})` : first);
    await page.screenshot({ path: join(shots, 'failed.png') }).catch(() => {});
  }
  await page.close();
  return errors;
}

/** A strip can be picked and cleared by keyboard, and the buses stay above its hit area. */
async function deskKeys(page) {
  await pickPreset(page, 'crossfade');
  await page.getByRole('tab', { name: 'Desk' }).click();
  const desk = page.locator('section[aria-label=desk]');
  const warm = desk.getByRole('button', { name: 'voice warm' });
  await warm.focus();
  await page.keyboard.press('Enter');
  if ((await warm.getAttribute('aria-pressed')) !== 'true')
    throw new Error('Enter did not pick warm');
  const layered = await warm.evaluate((strip) => {
    const svg = strip.ownerSVGElement;
    const bus = svg?.querySelector('[data-bus] line');
    if (!bus || !(strip.compareDocumentPosition(bus) & Node.DOCUMENT_POSITION_FOLLOWING))
      return false;
    const dot = new DOMPoint(strip.querySelector('rect').getBBox().x + 4, +bus.getAttribute('y1'));
    const { x, y } = dot.matrixTransform(strip.getScreenCTM());
    return strip.contains(document.elementFromPoint(x, y));
  });
  if (!layered) throw new Error('the desk bus hides the strip or is painted beneath its highlight');
  await page.keyboard.press('Escape');
  if ((await warm.getAttribute('aria-pressed')) !== 'false')
    throw new Error('Escape did not clear the desk selection');
}

/** The header's preset select, whose trigger is named for its value and the row's label. */
export const presetMenu = (page) => page.getByRole('button', { name: /preset$/ });

export async function pickPreset(page, name) {
  await presetMenu(page).click();
  await page.getByRole('option', { name, exact: true }).click();
}

/**
 * The lab's Undo and Redo, and their keys, step the composition; the seams keep their sizes across a
 * reload; and the page itself never scrolls.
 */
async function labHolds(page) {
  const errors = [];
  const scrolled = await page.evaluate(() => {
    scrollTo(0, 5000);
    return scrollY;
  });
  if (scrolled !== 0) errors.push(`the page scrolled to ${scrolled}`);

  const was = await presetMenu(page).textContent();
  await pickPreset(page, 'crossfade');
  const undo = page.getByRole('button', { name: /^Undo/ });
  if (await undo.isDisabled()) errors.push("the lab's Undo stayed off after an edit");
  await undo.click();
  if ((await presetMenu(page).textContent()) !== was)
    errors.push("the lab's Undo did not take the preset back");
  await page.locator('section[aria-label=stage] canvas').click();
  await page.keyboard.press('ControlOrMeta+Shift+z');
  if ((await presetMenu(page).textContent()) !== 'crossfade')
    errors.push('Shift+Mod+Z did not redo the preset');
  await page.keyboard.press('ControlOrMeta+z');
  if ((await presetMenu(page).textContent()) !== was) errors.push('Mod+Z did not undo the preset');

  const seam = (name) => page.getByRole('separator', { name });
  const size = async (name) => Number(await seam(name).getAttribute('aria-valuenow'));
  const moved = {};
  for (const [name, key] of [
    ['stage width', 'Shift+ArrowRight'],
    ['score height', 'Shift+ArrowUp'],
  ]) {
    const before = await size(name);
    await seam(name).focus();
    await page.keyboard.press(key);
    moved[name] = await size(name);
    if (moved[name] === before) errors.push(`the ${name} seam did not move on ${key}`);
  }
  await page.reload({ waitUntil: 'networkidle' });
  for (const [name, want] of Object.entries(moved))
    if ((await size(name)) !== want) errors.push(`the ${name} seam lost its size on reload`);
  return errors;
}

const stageHash = (page) =>
  page.locator('section[aria-label=stage] canvas').evaluate((c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let h = 0;
    for (let k = 0; k < d.length; k += 97) h = (h * 31 + d[k]) | 0;
    return h;
  });
const scoreTime = (page) =>
  page
    .getByText(/^\d+\.\d\ds \/ /)
    .first()
    .textContent();

/** The panel's hold keeps the stage and the score still, its step and scrub move them, and a hold outlasts the score's length. */
async function panelHolds(page) {
  const errors = [];
  await page.locator('.bp-pill').waitFor({ timeout: 5000 });
  await page.waitForTimeout(500);
  await page.locator('button[title="hold the clock"]').click();
  await page.waitForTimeout(150);
  const held = [await stageHash(page), await scoreTime(page)];
  await page.waitForTimeout(700);
  const later = [await stageHash(page), await scoreTime(page)];
  if (held[0] !== later[0]) errors.push("the stage moved under the panel's hold");
  if (held[1] !== later[1])
    errors.push(`the score ran on under the hold: ${held[1]} then ${later[1]}`);
  await page.locator('button[title="step one frame"]').click();
  await page.waitForTimeout(150);
  if ((await stageHash(page)) === later[0])
    errors.push("the panel's step left the stage where it was");
  const before = await stageHash(page);
  await page.locator('input.bp-scrub').evaluate((el) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(el, String(Number(el.min) + 100));
    el.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  });
  await page.waitForTimeout(150);
  if ((await stageHash(page)) === before)
    errors.push("the panel's scrub left the stage where it was");
  await page.waitForTimeout(4500);
  if ((await page.locator('button[title="free the clock"]').count()) === 0)
    errors.push('the hold was lost within one score length');
  return errors;
}
