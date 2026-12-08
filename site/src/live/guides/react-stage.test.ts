// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import { Demo } from './react-stage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let undo = () => {};
let host: HTMLElement;
let root: ReturnType<typeof createRoot>;

beforeEach(async () => {
  undo = fakeClock();
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  await act(async () => {
    root.render(createElement(Demo, { root: host, onRender() {}, onFrame() {} }));
  });
});
afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  host.remove();
  undo();
});

const card = () => host.querySelector('button.card') as HTMLButtonElement;
const entry = () => {
  const current = watched()
    .entries()
    .find((e) => e.name === 'cards');
  if (!current) throw new Error('missing card mix');
  return current;
};
const advance = (ms: number) => act(async () => vi.advanceTimersByTime(ms));

it('redraws the card and lift label on a panel seek while paused', async () => {
  await advance(1000);
  const time = entry().mix.now;
  const original = card().style.transform;
  await advance(32);
  await act(async () => card().click());
  await advance(120);
  expect(card().style.transform).not.toBe(original);
  expect(host.querySelector('.react-card-state')?.textContent).toBe('lifted');
  setHeld(host, true);
  const hold = entry().hold();
  try {
    await act(async () => hold.seek(time));
    await advance(32);
    expect(card().style.transform).toBe(original);
    expect(host.querySelector('.react-card-state')?.textContent).toBe('resting');
  } finally {
    hold.free();
  }
});

it('rises the same breathing voice when restarted during its fade', async () => {
  await advance(1000);
  const breathe = entry().mix.voices('breathe')[0];
  expect(breathe).toBeDefined();
  const button = host.querySelector('.switch') as HTMLButtonElement;
  await act(async () => button.click());
  expect(breathe?.state).toBe('fading');
  await act(async () => button.click());
  expect(entry().mix.voices('breathe')).toEqual([breathe]);
  expect(breathe?.state).not.toBe('fading');
});

it('clears the tracked transform when React releases the card', async () => {
  await advance(1000);
  const el = card();
  expect(el.style.transform).not.toBe('');
  await act(async () => root.render(null));
  expect(el.style.transform).toBe('');
});

it('redraws after each paused card edit without advancing the mix clock', async () => {
  await advance(1000);
  setHeld(host, true);
  const now = entry().mix.now;
  const cards = [...host.querySelectorAll<HTMLButtonElement>('button.card')];
  const labels = () => [...host.querySelectorAll('.react-card-state')].map((el) => el.textContent);
  for (const index of [0, 1]) {
    await act(async () => cards[index]?.click());
    await advance(32);
    expect(labels().slice(0, index + 1)).toEqual(Array.from({ length: index + 1 }, () => 'lifted'));
    expect(entry().mix.now).toBe(now);
  }
});
