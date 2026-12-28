// @vitest-environment happy-dom
import { color, css, hue, kit, mix, oklab, patch, toHex, watched } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import crossfade from './crossfade';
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

it('keeps a nearly opposite Cycle handoff continuous', () => {
  stop = retheme(root);
  const [, a, b] = oklab(0xe0533d);
  const opposite = Math.atan2(b ?? 0, a ?? 0) + Math.PI;
  vi.advanceTimersByTime((8000 * opposite) / (2 * Math.PI));
  const chip = root.querySelector<HTMLElement>('.mock-primary');
  const angle = () => {
    const [, x, y] = oklab(
      Number.parseInt(chip?.style.getPropertyValue('--bg').slice(1) ?? '', 16),
    );
    return Math.atan2(y ?? 0, x ?? 0);
  };
  let previous = angle();
  press('Coral');
  for (let i = 0; i < 45; i++) {
    vi.advanceTimersByTime(16);
    const current = angle();
    expect(
      Math.abs(Math.atan2(Math.sin(current - previous), Math.cos(current - previous))),
    ).toBeLessThan(0.4);
    previous = current;
  }
});

it('repaints the Crossfade label after a paused seek and removes both controls on stop', () => {
  stop = crossfade(root);
  const current = entry('crossfade');
  vi.advanceTimersByTime(100);
  const before = current.mix.now;
  vi.advanceTimersByTime(32);
  press('Switch to pulse');
  vi.advanceTimersByTime(500);
  expect(root.querySelector('.switch')?.textContent).toBe('Switch to wave');
  setHeld(root, true);
  const hold = current.hold();
  try {
    hold.seek(before);
    expect(root.querySelector('.switch')?.textContent).toBe('Switch to pulse');
  } finally {
    hold.free();
  }
  stop();
  expect(root.childElementCount).toBe(0);
});

it('rejects theme edits behind a recorded handoff while the panel holds it', () => {
  stop = retheme(root);
  vi.advanceTimersByTime(32);
  press('Teal');
  vi.advanceTimersByTime(800);
  const current = entry('retheme');
  const before = current.mix.now;
  vi.advanceTimersByTime(32);
  press('Coral');
  vi.advanceTimersByTime(32);
  const hold = current.hold();
  const buttons = [...root.querySelectorAll('button')];
  try {
    hold.seek(before);
    expect(buttons.every((button) => button.disabled)).toBe(true);
    const voices = current.mix.voices();
    for (const button of buttons) button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(current.mix.voices()).toEqual(voices);
  } finally {
    hold.free();
  }
  vi.advanceTimersByTime(32);
  expect(buttons.every((button) => !button.disabled)).toBe(true);
  press('Plum');
  expect(current.mix.voices('Plum')).toHaveLength(1);
});

it.each([
  ['Indigo', 800],
  ['Teal', 800],
  ['Coral', 800],
  ['Plum', 800],
  ['Teal', 320],
] as const)('starts Cycle from the hue currently shown after %s (%s ms)', (brand, delay) => {
  stop = retheme(root);
  vi.advanceTimersByTime(64);
  press(brand);
  vi.advanceTimersByTime(delay);
  const chip = root.querySelector<HTMLElement>('.mock-primary');
  const angle = () => {
    const [, a, b] = oklab(
      Number.parseInt(chip?.style.getPropertyValue('--bg').slice(1) ?? '', 16),
    );
    return Math.atan2(b ?? 0, a ?? 0);
  };
  const from = angle();
  press('Cycle');
  for (let i = 1; i <= 44; i++) {
    vi.advanceTimersByTime(16);
    const drift = angle() - from;
    expect(Math.abs(Math.atan2(Math.sin(drift), Math.cos(drift)))).toBeLessThan(0.65);
  }
});
