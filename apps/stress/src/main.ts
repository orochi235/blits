import './app.css';
import { createRange, drawGrid } from '@stress/grid';
import { defaultFrames, scenarios } from '@stress/registry';
import type { Entry, Scenario } from '@stress/scenario';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const pick = $<HTMLSelectElement>('pick');
const seedIn = $<HTMLInputElement>('seed');
const sizeIn = $<HTMLInputElement>('size');
const stage = $<HTMLCanvasElement>('stage');
const readout = $<HTMLOutputElement>('readout');
const blurb = $<HTMLElement>('blurb');
const ctx = stage.getContext('2d') as CanvasRenderingContext2D;

const SHOW_EVERY = 6;
let live: Scenario | undefined;
/** The picker's name for `live`. */
let running = '';
let frame = 0;
/** Frames `live` plays before it restarts. */
let frames = 0;
let ms = 0;
let buffer = new Float64Array(0);
let range = createRange();

for (const name of Object.keys(scenarios)) pick.add(new Option(name, name));
pick.value = new URLSearchParams(location.search).get('s') ?? 'heatmap';
if (!(pick.value in scenarios)) pick.value = 'heatmap';

/** Starts the picked scenario, or if it can't be made, says why and keeps the one running. */
function start(resetSize: boolean): void {
  const name = pick.value;
  const next = scenarios[name] as Entry;
  if (resetSize || !sizeIn.value) sizeIn.value = String(next.size);
  const refuse = (why: string) => {
    if (live) pick.value = running;
    blurb.textContent = `${name} could not start: ${why}`;
  };
  // A value the inputs' min, max or step refuse never reaches make.
  const bad = [seedIn, sizeIn].find((i) => !i.validity.valid);
  if (bad) {
    refuse(`${bad.id} ${bad.value || '(empty)'}: ${bad.validationMessage}`);
    return;
  }
  let made: Scenario;
  try {
    made = next.make({ seed: Number(seedIn.value), size: Number(sizeIn.value) });
  } catch (e) {
    refuse((e as Error).message);
    return;
  }
  live?.close();
  live = made;
  frames = defaultFrames(next, Number(sizeIn.value));
  running = name;
  blurb.textContent = next.blurb;
  buffer = new Float64Array(live.width);
  range = createRange();
  frame = 0;
  ms = 0;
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

function tick(): void {
  const s = live;
  if (!s) {
    requestAnimationFrame(tick);
    return;
  }
  const t0 = performance.now();
  s.step(frame);
  const spent = performance.now() - t0;
  ms = frame === 0 ? spent : ms * 0.95 + spent * 0.05;
  const { w, h } = fit();
  ctx.clearRect(0, 0, w, h);
  if (s.draw) s.draw(ctx, w, h);
  else {
    s.read(buffer);
    drawGrid(ctx, buffer, w, h, range);
  }
  if (frame % SHOW_EVERY === 0) show();
  frame++;
  if (frame >= frames) start(false);
  requestAnimationFrame(tick);
}

pick.addEventListener('change', () => start(true));
$('restart').addEventListener('click', () => start(false));
seedIn.addEventListener('change', () => start(false));
sizeIn.addEventListener('change', () => start(false));
start(true);
requestAnimationFrame(tick);
