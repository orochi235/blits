// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { act, createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import { Demo } from './react-stage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let undo = () => {};
let host: HTMLElement;
let root: ReturnType<typeof createRoot>;
const commits = vi.fn();
const draws = vi.fn();

beforeEach(async () => {
  undo = fakeClock();
  commits.mockClear();
  draws.mockClear();
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  await act(async () => {
    root.render(
      createElement(
        StrictMode,
        null,
        createElement(Demo, { root: host, onRender: commits, onFrame: draws }),
      ),
    );
  });
});
afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  host.remove();
  undo();
});

const card = () => host.querySelector('button.react-card-hit') as HTMLButtonElement;
const face = () => card().querySelector<HTMLElement>('.card') as HTMLElement;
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
  const original = face().style.transform;
  await advance(32);
  await act(async () => card().click());
  await advance(120);
  expect(face().style.transform).not.toBe(original);
  expect(host.querySelector('.react-card-state')?.textContent).toBe('lifted');
  setHeld(host, true);
  const hold = entry().hold();
  try {
    await act(async () => hold.seek(time));
    await advance(32);
    expect(face().style.transform).toBe(original);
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
  const el = face();
  expect(el.style.transform).not.toBe('');
  await act(async () => root.render(null));
  expect(el.style.transform).toBe('');
});

it('redraws after each paused card edit without advancing the mix clock', async () => {
  await advance(1000);
  setHeld(host, true);
  const now = entry().mix.now;
  const cards = [...host.querySelectorAll<HTMLButtonElement>('button.react-card-hit')];
  const labels = () => [...host.querySelectorAll('.react-card-state')].map((el) => el.textContent);
  for (const index of [0, 1]) {
    draws.mockClear();
    await act(async () => cards[index]?.click());
    expect(draws).toHaveBeenCalledTimes(1);
    expect(labels().slice(0, index + 1)).toEqual(Array.from({ length: index + 1 }, () => 'lifted'));
    expect(entry().mix.now).toBe(now);
  }
});

it('leaves recorded lifts ahead when a live hover ends during blur', async () => {
  await advance(800);
  const target = card();
  const pointer = (type: string) => target.dispatchEvent(new PointerEvent(type, { bubbles: true }));
  const m = entry().mix;
  const button = host.querySelector<HTMLButtonElement>('.switch');
  await act(async () => button?.click());
  await advance(550);
  const rest = face().style.transform;
  await act(async () => pointer('pointerover'));
  await advance(200);
  expect(face().style.transform).not.toBe(rest);
  const frame = m.seq;
  await advance(64);
  await act(async () => target.click());
  await advance(180);
  await act(async () => m.seek({ frame }));
  const tape = m.tape;
  const depth = tape?.depthAt(Infinity);
  expect(depth).toBeGreaterThan(tape?.undoDepth() ?? 0);
  await act(async () => window.dispatchEvent(new Event('blur')));
  await act(async () => pointer('pointerout'));
  expect(tape?.depthAt(Infinity)).toBe(depth);
  await act(async () => window.dispatchEvent(new Event('focus')));
  await advance(1100);
  expect(face().style.transform).toBe(rest);
});

it('reaches a recorded breathing restart across a silent gap', async () => {
  const m = entry().mix;
  const button = host.querySelector('.switch') as HTMLButtonElement;
  await advance(800);
  await act(async () => button.click());
  await advance(550);
  expect(m.voices('breathe')).toHaveLength(0);
  const gap = m.seq;
  await advance(500);
  // Record a later frame while the idle loop has no frames of its own.
  await act(async () => m.sync(performance.now()));
  await act(async () => button.click());
  await advance(800);
  expect(m.voices('breathe')).toHaveLength(1);
  setHeld(host, true);
  await act(async () => m.seek({ frame: gap }));
  expect(button.textContent).toBe('Breathe');
  setHeld(host, false);
  await advance(1600);
  expect(m.voices('breathe')).toHaveLength(1);
  expect(button.textContent).toBe('Stop breathing');
});

it('preserves future card calls when focus leaves a rewound demo', async () => {
  await advance(800);
  const m = entry().mix;
  const frame = m.seq;
  await advance(150);
  await act(async () => card().click());
  await advance(150);
  await act(async () => m.seek({ frame }));
  const tape = m.tape;
  const depth = tape?.depthAt(Infinity);
  expect(depth).toBeGreaterThan(tape?.undoDepth() ?? 0);
  await act(async () => window.dispatchEvent(new Event('blur')));
  expect(tape?.depthAt(Infinity)).toBe(depth);
});

it('does not toggle breathing during a focus settle', async () => {
  await advance(1000);
  const button = host.querySelector('.switch') as HTMLButtonElement;
  await act(async () => window.dispatchEvent(new Event('blur')));
  await advance(300);
  expect(entry().mix.gain).toBeLessThan(1);
  expect(button.textContent).toBe('Stop breathing');
  await act(async () => window.dispatchEvent(new Event('focus')));
  await advance(300);
  expect(button.textContent).toBe('Stop breathing');
});

it('locks both card and breathing edits during a rewound debugger hold', async () => {
  const current = entry();
  const m = current.mix;
  const button = host.querySelector<HTMLButtonElement>('.switch');
  if (!button) throw new Error('missing breathing switch');
  await advance(800);
  const beforeLift = m.seq;
  await advance(100);
  await act(async () => card().click());
  await advance(200);
  const hold = current.hold();
  try {
    await act(async () => hold.seek({ frame: beforeLift }));
    expect(button.disabled).toBe(true);
    expect(card().disabled).toBe(true);
    await act(async () => {
      button.click();
      card().click();
    });
    expect(button.textContent).toBe('Stop breathing');
  } finally {
    await act(async () => hold.free());
  }
  await advance(32);
  expect(button.disabled).toBe(false);
  expect(card().disabled).toBe(false);
  expect(m.voices('breathe')).toHaveLength(1);
});

it('records two immediate breathing toggles at the end of a held tape', async () => {
  await advance(800);
  const current = entry();
  const button = host.querySelector<HTMLButtonElement>('.switch');
  const hold = current.hold();
  try {
    await act(async () => button?.click());
    expect(button?.textContent).toBe('Breathe');
    await act(async () => button?.click());
    expect(button?.textContent).toBe('Stop breathing');
  } finally {
    await act(async () => hold.free());
  }
});

it('counts the mount and the mix setup as two tree commits', () => {
  expect(commits).toHaveBeenCalledTimes(2);
});

it('counts a single card update and a batched update across cards once each', async () => {
  await advance(700);
  commits.mockClear();
  await act(async () => card().click());
  expect(commits).toHaveBeenCalledTimes(1);
  commits.mockClear();
  const [, second, third] = host.querySelectorAll<HTMLButtonElement>('.react-card-hit');
  await act(async () => {
    second?.click();
    third?.click();
  });
  expect(commits).toHaveBeenCalledTimes(1);
});
