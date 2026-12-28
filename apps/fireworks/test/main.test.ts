// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { type Mix, watched } from '@msb235/blits';
import { describe, expect, it, vi } from 'vitest';

const audio = vi.hoisted(() => {
  let resume = () => {};
  return {
    started: new Promise<void>((r) => {
      resume = r;
    }),
    resume: () => resume(),
    sounds: 0,
    suspend: vi.fn(async () => {}),
  };
});

vi.mock('tone', () => ({
  start: () => audio.started,
  getContext: () => ({ rawContext: { suspend: audio.suspend, resume: async () => {} } }),
}));
vi.mock('@msb235/blits-panel', () => ({ mount: () => {} }));
vi.mock('@msb235/blits-tone', () => ({
  drive: () => ({ attach() {}, detach() {}, write() {} }),
}));
vi.mock('../src/sky', () => ({
  createSky: () => ({ system: {}, render() {}, toWorld: () => ({ x: 0, y: 5 }) }),
}));
vi.mock('../src/sound', () => ({
  createSounds: () => {
    audio.sounds++;
    return { play() {}, borrow: () => undefined, giveBack() {} };
  },
}));
vi.mock('@msb235/blits-quarks', async (actual) => ({
  ...(await actual<object>()),
  drive: () => ({ attach() {}, detach() {}, write() {} }),
}));

/** The page loaded anew with its script; `frame` runs what it asked the next animation frame for. */
async function load() {
  vi.resetModules();
  const html = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf8');
  document.body.innerHTML = html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7);
  let next: (now: number) => void = () => {};
  vi.stubGlobal('requestAnimationFrame', (fn: typeof next) => {
    next = fn;
    return 0;
  });
  await import('../src/main.js');
  return {
    frame: (now: number) => next(now),
    start: () => (document.getElementById('start') as HTMLButtonElement).click(),
    mix: () => {
      const shows = watched()
        .entries()
        .filter((e) => e.name === 'show');
      return shows[shows.length - 1]?.mix as Mix<unknown, unknown>;
    },
  };
}

describe('the fireworks page', () => {
  it('starts the show once, however often "Start the show" is clicked while audio resumes', async () => {
    const html = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf8');
    document.body.innerHTML = html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7);
    vi.stubGlobal('requestAnimationFrame', () => 0);
    await import('../src/main.js');
    const start = document.getElementById('start') as HTMLButtonElement;
    start.click();
    start.click();
    audio.resume();
    await audio.started;
    await Promise.resolve();
    expect(audio.sounds).toBe(1);
    expect(start.hidden).toBe(true);
    vi.unstubAllGlobals();
  });

  it('starts the show at a speed set before "Start the show"', async () => {
    vi.resetModules();
    const html = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf8');
    document.body.innerHTML = html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7);
    vi.stubGlobal('requestAnimationFrame', () => 0);
    await import('../src/main.js');
    const rate = document.getElementById('rate') as HTMLInputElement;
    rate.value = '2';
    rate.dispatchEvent(new Event('input'));
    (document.getElementById('start') as HTMLButtonElement).click();
    await audio.started;
    await Promise.resolve();
    const shows = watched()
      .entries()
      .filter((e) => e.name === 'show');
    const m = shows[shows.length - 1]?.mix as Mix<unknown, unknown>;
    expect(m.ramping?.to ?? m.rate).toBe(2);
    vi.unstubAllGlobals();
  });

  it('lets the speed thumb follow the mix again after a drag released in another window', async () => {
    const page = await load();
    audio.resume();
    page.start();
    await vi.waitFor(() => expect(document.getElementById('start')?.hidden).toBe(true));
    const rate = document.getElementById('rate') as HTMLInputElement;
    rate.dispatchEvent(new Event('pointerdown'));
    page.mix().rate = 0.5;
    page.frame(performance.now());
    expect(rate.valueAsNumber).toBe(1);
    window.dispatchEvent(new Event('blur'));
    page.frame(performance.now());
    expect(rate.valueAsNumber).toBe(0.5);
    vi.unstubAllGlobals();
  });

  it('suspends the audio when the tab was hidden while it resumed', async () => {
    const page = await load();
    audio.suspend.mockClear();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    page.start();
    audio.resume();
    await vi.waitFor(() => expect(document.getElementById('start')?.hidden).toBe(true));
    expect(audio.suspend).toHaveBeenCalledOnce();
    hidden.mockRestore();
    vi.unstubAllGlobals();
  });
});
