// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { onlineManager, QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import run from './status-lights';

let root: HTMLElement;
let stop: () => void;
let undo: () => void;
beforeEach(() => {
  undo = fakeClock();
  root = document.body.appendChild(document.createElement('div'));
  stop = run(root);
});
afterEach(() => {
  stop();
  root.remove();
  undo();
});
const mix = () => {
  const found = watched()
    .entries()
    .find((e) => e.name === 'status lights')?.mix;
  if (!found) throw new Error('missing status lights mix');
  return found;
};
const fetcher = (name: string) =>
  root.querySelector<HTMLButtonElement>(`[aria-label="Fetch ${name}"]`);
const state = (name: string) =>
  fetcher(name)?.closest('.status-row')?.querySelector('.status-state')?.textContent;
const advance = (ms: number) => vi.advanceTimersByTimeAsync(ms);

it('settles a reply skipped by a seek, allows another fetch, and sleeps after the lights settle', async () => {
  await advance(5000);
  const m = mix();
  const rested = m.timestamp;
  await advance(700);
  expect(m.timestamp).toBe(rested);
  fetcher('builds')?.click();
  expect(state('builds')).toContain('fetching');
  m.seek(m.now + 3400);
  await advance(20);
  expect(state('builds')).toBe('success, idle');
  fetcher('builds')?.click();
  expect(state('builds')).toContain('fetching');
});

it('cancels the older live request when a new branch discards its reply', async () => {
  await advance(5000);
  const m = mix();
  m.sync(m.timestamp + 100);
  const before = m.seq;
  m.sync(m.timestamp + 100);
  fetcher('builds')?.click();
  expect(state('builds')).toContain('fetching');
  [...root.querySelectorAll('button')].find((b) => b.textContent === 'Replies fail')?.click();
  setHeld(root, true);
  m.seek({ frame: before });
  fetcher('inbox')?.click();
  await advance(20);
  expect(state('builds')).toBe('success, idle');
  expect(state('inbox')).toContain('fetching');
});

it('puts the text back with the light on a seek back, and forward again', async () => {
  await advance(1000);
  expect(state('jobs')).toBe('pending, fetching');
  const m = mix();
  const during = m.now;
  await advance(2000);
  expect(state('jobs')).toBe('success, idle');
  setHeld(root, true);
  m.seek(during);
  expect(state('jobs')).toBe('pending, fetching');
  setHeld(root, false);
  await advance(1200);
  expect(state('jobs')).toBe('success, idle');
});

it('puts back only the online setting it was the last to change', () => {
  const other = document.createElement('div');
  const stopOther = run(other);
  const toggle = (at: HTMLElement) =>
    [...at.querySelectorAll('button')].find((b) => b.textContent === 'Offline')?.click();
  try {
    toggle(root);
    toggle(other);
    toggle(other);
    expect(onlineManager.isOnline()).toBe(false);
    stop();
    expect(onlineManager.isOnline()).toBe(false);
    onlineManager.setOnline(true);
    toggle(other);
    stopOther();
    expect(onlineManager.isOnline()).toBe(true);
  } finally {
    stopOther();
    onlineManager.setOnline(true);
  }
});

it('refetches the same row after a seek parks its pending reply', async () => {
  await advance(5000);
  const m = mix();
  m.sync(m.timestamp + 100);
  const before = m.seq;
  m.sync(m.timestamp + 100);
  fetcher('builds')?.click();
  const parked = m.voices('reply').at(-1);
  expect(parked).toBeDefined();
  setHeld(root, true);
  m.seek({ frame: before });
  expect(state('builds')).toBe('success, idle');
  expect(m.voices('reply')).not.toContain(parked);
  fetcher('builds')?.click();
  await advance(100);
  expect(state('builds')).toContain('fetching');
  const reply = m.voices('reply').at(-1);
  expect(reply).toBeDefined();
  expect(reply).not.toBe(parked);
});

it('settles a restored reply when its recorded success was cut off by a branch', async () => {
  await advance(1000);
  const m = mix();
  const during = m.now;
  await advance(4000);
  setHeld(root, true);
  m.seek(during);
  expect(state('jobs')).toBe('pending, fetching');
  fetcher('inbox')?.click();
  setHeld(root, false);
  await advance(1500);
  expect(state('jobs')).toBe('success, idle');
});

it('blocks Fetch while a debugger holds the mix behind recorded replies', async () => {
  await advance(5000);
  const found = watched()
    .entries()
    .find((e) => e.name === 'status lights');
  if (!found) throw new Error('missing status lights mix');
  const hold = found.hold();
  hold.seek(1000);
  const fetchBuilds = fetcher('builds');
  expect(fetchBuilds?.disabled).toBe(true);
  const replies = found.mix.voices('reply');
  fetchBuilds?.dispatchEvent(new Event('click'));
  expect(found.mix.voices('reply')).toEqual(replies);
  hold.free();
  await advance(4500);
  expect(fetchBuilds?.disabled).toBe(false);
  fetchBuilds?.click();
  expect(state('builds')).toContain('fetching');
});

it('updates only the light whose restored reply lands on a new branch', async () => {
  await advance(1000);
  const m = mix();
  const during = m.now;
  await advance(4000);
  setHeld(root, true);
  m.seek(during);
  fetcher('inbox')?.click();
  const builds = fetcher('builds')
    ?.closest('.status-row')
    ?.querySelector<HTMLElement>('.status-light');
  const tint = () => builds?.style.getPropertyValue('--tint');
  const pending = tint();
  setHeld(root, false);
  await advance(1250);
  expect(state('jobs')).toBe('success, idle');
  expect(state('builds')).toBe('pending, fetching');
  expect(tint()).toBe(pending);
  await advance(1400);
  expect(state('builds')).toBe('success, idle');
  expect(tint()).not.toBe(pending);
});

it('restarts an offline fetch when the press is in the discarded future', async () => {
  await advance(5000);
  const m = mix();
  m.sync(m.timestamp + 100);
  const before = m.seq;
  m.sync(m.timestamp + 100);
  onlineManager.setOnline(false);
  try {
    fetcher('builds')?.click();
    expect(state('builds')).toBe('success, paused');
    setHeld(root, true);
    m.seek({ frame: before });
    expect(state('builds')).toBe('success, idle');
    fetcher('builds')?.click();
    await advance(50);
    expect(state('builds')).toBe('success, paused');
  } finally {
    onlineManager.setOnline(true);
  }
});

it('defers a reconnected fetch until a debugger hold permits recording', async () => {
  await advance(5000);
  const entry = watched()
    .entries()
    .find((e) => e.name === 'status lights');
  if (entry === undefined) throw new Error('missing status lights mix');
  const m = entry.mix;
  m.sync(m.timestamp + 100);
  const before = m.seq;
  m.sync(m.timestamp + 100);
  onlineManager.setOnline(false);
  fetcher('builds')?.click();
  const hold = entry.hold();
  try {
    hold.seek({ frame: before });
    const replies = m.voices('reply');
    const voices = m.voices();
    onlineManager.setOnline(true);
    await advance(100);
    expect(m.voices('reply')).toEqual(replies);
    expect(m.voices()).toEqual(voices);
    expect(state('builds')).toBe('success, idle');
    hold.rate = 1;
    await advance(350);
    expect(m.voices('reply')).toHaveLength(1);
    expect(state('builds')).toBe('success, fetching');
    await advance(4150);
    expect(state('builds')).toBe('success, idle');
    expect(fetcher('builds')?.disabled).toBe(false);
  } finally {
    hold.free();
    onlineManager.setOnline(true);
  }
});

it('settles a skipped request outside the seek paint', async () => {
  await advance(5000);
  const m = mix();
  fetcher('builds')?.click();
  const cancel = vi.spyOn(QueryClient.prototype, 'cancelQueries');
  try {
    m.seek(m.now + 3400);
    expect(cancel).not.toHaveBeenCalled();
    await advance(20);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(state('builds')).toBe('success, idle');
  } finally {
    cancel.mockRestore();
  }
});
