import './app.css';
import { createRange, drawGrid } from '@stress/grid';
import { defaultFrames, playable, scenarios, sizeFault } from '@stress/registry';
import type { Entry, Scenario } from '@stress/scenario';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const pick = $<HTMLSelectElement>('pick');
const seedIn = $<HTMLInputElement>('seed');
const sizeIn = $<HTMLInputElement>('size');
const restart = $<HTMLButtonElement>('restart');
const stage = $<HTMLCanvasElement>('stage');
const readout = $<HTMLOutputElement>('readout');
const blurb = $<HTMLElement>('blurb');
const ctx = stage.getContext('2d') as CanvasRenderingContext2D;

// blits' debug panel, over every mix the scenarios name, as on the site.
const debug = new URLSearchParams(location.search).has('panel');

const SHOW_EVERY = 6;
/** Frames one animation callback steps at most. */
const CATCH_UP = 4;
let live: Scenario | undefined;
interface RunSettings {
  name: string;
  size: number;
  seed: number;
  frames: number;
}

/** The settings accepted when the current scenario started. */
let running: RunSettings | undefined;
let frame = 0;
/** Animation time frame 0 played at; unset until the first callback after a start. */
let startedAt: number | undefined;
let ms = 0;
let buffer = new Float64Array(0);
let range = createRange();

for (const name of Object.keys(scenarios)) {
  const option = document.createElement('option');
  option.value = name;
  option.textContent = name;
  pick.add(option);
}
pick.value = new URLSearchParams(location.search).get('s') ?? 'heatmap';
if (!(pick.value in scenarios)) pick.value = 'heatmap';

/** Installs a run only after its replacement can be made. */
function replace(settings: RunSettings, deadline?: number): Scenario {
  const entry = scenarios[settings.name] as Entry;
  const made = entry.make({ ...settings, debug, browser: true });
  live?.close();
  live = made;
  running = settings;
  buffer = new Float64Array(made.width);
  range = createRange();
  frame = 0;
  startedAt = deadline;
  ms = 0;
  return made;
}

/** Starts the picked scenario, or reports invalid settings while the current one keeps playing. */
function start(resetSize: boolean): void {
  const name = pick.value;
  const next = scenarios[name] as Entry;
  const size = resetSize || !sizeIn.value ? next.size : sizeIn.valueAsNumber;
  const refuse = (why: string) => {
    if (running && resetSize) {
      pick.value = running.name;
      sizeIn.value = String(running.size);
    }
    blurb.textContent = `${name} could not start: ${why}`;
  };
  if (!seedIn.validity.valid) {
    refuse(`seed ${seedIn.value || '(empty)'}: ${seedIn.validationMessage}`);
    return;
  }
  if (!resetSize && sizeIn.validity.badInput) {
    refuse(`size: ${sizeIn.validationMessage}`);
    return;
  }
  const fault = sizeFault(next, size);
  if (fault !== null) {
    refuse(fault);
    return;
  }
  const frames = defaultFrames(next, size);
  if (!playable(frames)) {
    refuse(`size ${size} makes ${frames} frames, not a playable count`);
    return;
  }
  try {
    replace({ name, size, seed: seedIn.valueAsNumber, frames });
  } catch (error) {
    refuse((error as Error).message);
    return;
  }
  sizeIn.value = String(size);
  blurb.textContent = next.blurb;
}

function fit(): { w: number; h: number } {
  const dpr = window.devicePixelRatio || 1;
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  if (stage.width !== Math.round(w * dpr) || stage.height !== Math.round(h * dpr)) {
    stage.width = Math.round(w * dpr);
    stage.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

function show(): void {
  const f = String(frame).padStart(7);
  readout.value = `frame ${f}  step ${ms.toFixed(2).padStart(6)} ms`;
}

/**
 * Steps every frame due by `now` on the scenario's own frame length, so playback keeps time at
 * any refresh rate, then draws.
 */
async function tick(now: number): Promise<void> {
  requestAnimationFrame(tick);
  let s = live;
  const settings = running;
  if (!s || !settings) return;
  const { frames } = settings;
  startedAt ??= now;
  let origin = startedAt;
  let due = Math.floor((now - origin) / s.frameMs);
  if (frame > due) return;
  let budget = CATCH_UP;
  while (budget > 0 && frame <= due) {
    if (frame === frames) {
      const deadline = origin + frames * s.frameMs;
      if (deadline > now) break;
      origin = deadline;
      s = replace(settings, origin);
      due = Math.floor((now - origin) / s.frameMs);
    }
    const count = Math.min(budget, due - frame + 1, frames - frame);
    for (let n = 0; n < count; n++) {
      const t0 = performance.now();
      s.step(frame);
      const spent = performance.now() - t0;
      s.read(buffer);
      s.verify?.(frame);
      ms = frame === 0 ? spent : ms * 0.95 + spent * 0.05;
      if (frame % SHOW_EVERY === 0) show();
      frame++;
      // Completion callbacks can feed the next simulated frame, just as in the headless runner.
      await null;
      if (s !== live) return;
    }
    budget -= count;
  }
  // Drop a backlog only when the callback used up its frame budget.
  if (budget === 0 && frame <= due) startedAt = now - (frame - 1) * s.frameMs;
  const { w, h } = fit();
  ctx.clearRect(0, 0, w, h);
  if (s.draw) s.draw(ctx, w, h);
  else drawGrid(ctx, buffer, w, h, range);
}

if (debug) {
  try {
    const { mount } = await import('@msb235/blits-panel');
    mount();
  } catch (error) {
    console.error('Could not mount the blits panel', error);
  }
}

pick.addEventListener('change', () => start(true));
let restartPress = false;
let editedDuringPress = false;
restart.addEventListener('pointerdown', (e) => {
  restartPress = e.button === 0;
  editedDuringPress = false;
});
const released = () => {
  restartPress = false;
};
window.addEventListener('pointerup', released);
window.addEventListener('pointercancel', released);
window.addEventListener('blur', released);
restart.addEventListener('click', (e) => {
  if (e.detail === 0 || !editedDuringPress) start(false);
  editedDuringPress = false;
});
const edited = () => {
  start(false);
  if (restartPress) editedDuringPress = true;
};
seedIn.addEventListener('change', edited);
sizeIn.addEventListener('change', edited);
start(true);
requestAnimationFrame(tick);
