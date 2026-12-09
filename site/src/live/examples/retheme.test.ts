// @vitest-environment happy-dom
import { color, css, hue, kit, mix, oklab, patch, toHex, watched } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import inks from './inks';
import retheme from './retheme';
import reveal from './reveal';

let undo = () => {};
let stop = () => {};
let root: HTMLElement;

beforeEach(() => {
  undo = fakeClock();
  root = document.body.appendChild(document.createElement('div'));
});

afterEach(() => {
  stop();
  root.remove();
  undo();
});

const press = (label: string) =>
  [...root.querySelectorAll('button')].find((b) => b.textContent === label)?.click();
const entry = (name: string) => {
  const found = watched()
    .entries()
    .find((e) => e.name === name);
  if (found === undefined) throw new Error(`missing ${name} mix`);
  return found;
};

it('mounts inks at the beginning of its cycle after a delayed start and removes the grid', () => {
  const neighbor = root.appendChild(document.createElement('p'));
  vi.advanceTimersByTime(2000);
  stop = inks(root);
  vi.advanceTimersByTime(20);
  const dots = [...root.querySelectorAll<HTMLElement>('.dot')];
  const red = document.createElement('div');
  red.style.background = css(oklab(0xe0303a));
  expect(dots.map((dot) => dot.style.background)).toEqual(Array(4).fill(red.style.background));
  stop();
  expect([...root.children]).toEqual([neighbor]);
  stop = inks(root);
  expect(root.querySelectorAll('.inks')).toHaveLength(1);
});

it('paints restored retheme controls and color without advancing a paused stage', () => {
  const neighbor = root.appendChild(document.createElement('p'));
  stop = retheme(root);
  vi.advanceTimersByTime(300);
  const time = entry('retheme').mix.now;
  const mock = root.querySelector<HTMLElement>('.mock-primary');
  const initial = mock?.style.getPropertyValue('--bg');
  vi.advanceTimersByTime(16);
  press('Teal');
  vi.advanceTimersByTime(1000);
  expect(mock?.style.getPropertyValue('--bg')).not.toBe(initial);
  setHeld(root, true);
  const hold = entry('retheme').hold();
  try {
    hold.seek(time);
    expect(mock?.style.getPropertyValue('--bg')).toBe(initial);
    const cycle = [...root.querySelectorAll('button')].find(
      (button) => button.textContent === 'Cycle',
    );
    expect(cycle?.ariaPressed).toBe('true');
  } finally {
    hold.free();
  }
  stop();
  expect([...root.children]).toEqual([neighbor]);
});

it('uses the authored midpoint hue for Cycle', () => {
  stop = retheme(root);
  vi.advanceTimersByTime(4200);
  const hold = entry('retheme').hold();
  try {
    hold.seek(4000);
    const reference = mix<number, { brand: number[] }>(kit({ brand: color(hue()) }));
    reference.sync(0);
    reference.cue({
      patch: patch(0, () => ({ brand: [0.5, -0.075, 0, 1] }), { writes: ['brand'] }),
      role: 'brand',
    });
    const target = toHex(reference.probe(0).brand, 0x3b5bdb);
    reference.close();
    const chip = root.querySelector<HTMLElement>('.mock-primary');
    expect(chip?.style.getPropertyValue('--bg')).toBe(`#${target.toString(16).padStart(6, '0')}`);
  } finally {
    hold.free();
  }
});

it('starts restoring mute coverage immediately when Disabled is turned back on', () => {
  stop = retheme(root);
  vi.advanceTimersByTime(50);
  press('Indigo');
  vi.advanceTimersByTime(800);
  press('Disabled');
  vi.advanceTimersByTime(700);
  press('Disabled');
  vi.advanceTimersByTime(100);
  const chip = root.querySelector<HTMLElement>('.mock-primary');
  const chroma = () => {
    const value = Number.parseInt(chip?.style.getPropertyValue('--bg').slice(1) ?? '', 16);
    const [, a, b] = oklab(value);
    return Math.hypot(a ?? 0, b ?? 0);
  };
  const before = chroma();
  press('Disabled');
  vi.advanceTimersByTime(160);
  expect(chroma()).toBeLessThan(before - 0.004);
});

it('repaints Reveal on a seek without resuming playback', () => {
  stop = reveal(root);
  vi.advanceTimersByTime(850);
  const first = root.querySelector<HTMLElement>('.reveal-letter');
  expect(first?.style.opacity).toBe('1');
  setHeld(root, true);
  const hold = entry('reveal').hold();
  try {
    hold.seek(100);
    expect(Number(first?.style.opacity)).toBeLessThan(1);
    const sought = first?.style.opacity;
    vi.advanceTimersByTime(100);
    expect(first?.style.opacity).toBe(sought);
  } finally {
    hold.free();
  }
});
