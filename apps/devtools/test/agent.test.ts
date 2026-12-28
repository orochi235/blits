// Loaded before the fake window goes up, so the panel's UI modules see no browser.
import { kit, mix, patch, sum } from '@msb235/blits';
import { decode, encode } from '@msb235/blits-panel';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PAGE_KEY, TAB_PORT } from '../src/names.js';

// The relay and the page's agent share one window in a real tab; this stands in for it and for the
// ports the worker opens to the relay.
const g = globalThis as unknown as Record<string | symbol, unknown>;
const KEY = Symbol.for(PAGE_KEY);

interface Slot {
  start(token: string): boolean;
  end(token: string): void;
}

interface RelayPort {
  name: string;
  postMessage(text: string): void;
  onMessage: { addListener(fn: (text: string) => void): void };
  onDisconnect: { addListener(fn: () => void): void };
}

let connects: ((port: RelayPort) => void)[];
let target: EventTarget;
let tokens: string[];

beforeEach(() => {
  connects = [];
  tokens = [];
  target = new EventTarget();
  g.window = g;
  g.addEventListener = target.addEventListener.bind(target);
  g.removeEventListener = target.removeEventListener.bind(target);
  g.postMessage = (data: unknown) =>
    setTimeout(() => {
      const ev = Object.assign(new Event('message'), { data, source: g });
      target.dispatchEvent(ev);
    }, 0);
  g.chrome = {
    runtime: { onConnect: { addListener: (fn: (p: RelayPort) => void) => connects.push(fn) } },
  };
});

afterEach(() => {
  for (const t of tokens) (g[KEY] as Slot | undefined)?.end(t);
  delete g[KEY];
  for (const k of [
    'window',
    'addEventListener',
    'removeEventListener',
    'postMessage',
    'chrome',
    'blitsRelay',
  ])
    delete g[k];
});

/**
 * Opens a port to the relay, as the worker's `chrome.tabs.connect` does: `say` sends text down it,
 * `acks` lists the tokens the agent answered on it, `events` what it told, and `drop` closes it.
 */
function connect() {
  const bye: (() => void)[] = [];
  const down: ((text: string) => void)[] = [];
  const acks: unknown[] = [];
  const events: { kind: string; on?: boolean }[] = [];
  const port: RelayPort = {
    name: TAB_PORT,
    postMessage(text) {
      const m = decode<{ ack?: unknown; e?: { kind: string; on?: boolean } }>(text);
      if (m?.ack !== undefined) acks.push(m.ack);
      if (m?.e !== undefined) events.push(m.e);
    },
    onMessage: { addListener: (fn) => down.push(fn) },
    onDisconnect: { addListener: (fn) => bye.push(fn) },
  };
  for (const fn of connects) fn(port);
  return {
    acks,
    events,
    say: (text: string) => {
      for (const fn of down) fn(text);
    },
    drop: () => {
      for (const fn of bye) fn();
    },
  };
}

/** Injects `page.js` again, as each attach does, then starts the agent with `token`. */
let injected = 0;
async function attach(token: string) {
  const url = new URL(`../src/page.ts?${++injected}`, import.meta.url).href;
  await import(/* @vite-ignore */ url);
  tokens.push(token);
  return (g[KEY] as Slot).start(token);
}

const relay = () => {
  const url = new URL(`../src/relay.ts?${++injected}`, import.meta.url).href;
  return import(/* @vite-ignore */ url);
};

const settle = () => new Promise((r) => setTimeout(r, 0));

/** Whether the agent `token` started still answers its token on `port`. */
async function answers(port: ReturnType<typeof connect>, token: string) {
  port.acks.length = 0;
  port.say(encode({ token }));
  await settle();
  await settle();
  return port.acks.includes(token);
}

describe("the page's agent", () => {
  it('outlives the bye of a port that served the agent it replaced', async () => {
    await relay();
    await attach('a');
    const first = connect();
    expect(await answers(first, 'a')).toBe(true);
    await attach('b');
    const second = connect();
    expect(await answers(second, 'b')).toBe(true);
    first.drop();
    await settle();
    expect(await answers(second, 'b')).toBe(true);
    second.drop();
    await settle();
    const next = connect();
    expect(await answers(next, 'b')).toBe(false);
  });
});

it('takes commands from its own port only', async () => {
  await relay();
  await attach('a');
  const first = connect();
  expect(await answers(first, 'a')).toBe(true);
  const arm = encode({ c: { kind: 'circles', on: true } });
  const armed = () => second.events.some((e) => e.kind === 'circles' && e.on === true);
  // Still queued in the window when the next agent starts.
  first.say(arm);
  tokens.push('b');
  (g[KEY] as Slot).start('b');
  const second = connect();
  await settle();
  await settle();
  expect(armed()).toBe(false);
  expect(await answers(second, 'b')).toBe(true);
  second.events.length = 0;
  first.say(arm);
  await settle();
  await settle();
  expect(armed()).toBe(false);
  second.say(arm);
  await settle();
  await settle();
  expect(armed()).toBe(true);
});

it('leaves the newer agent running when an earlier start arrives late', async () => {
  await relay();
  expect(await attach('pair:12')).toBe(true);
  expect(await attach('pair:2')).toBe(false);
  (g[KEY] as Slot).end('pair:2');
  const port = connect();
  expect(await answers(port, 'pair:12')).toBe(true);
});

it('keeps the agent of the latest attach across pairings', async () => {
  await relay();
  expect(await attach('new:12')).toBe(true);
  expect(await attach('old:2')).toBe(false);
  (g[KEY] as Slot).end('old:2');
  expect(await answers(connect(), 'new:12')).toBe(true);
  expect(await attach('next:13')).toBe(true);
  expect(await answers(connect(), 'next:13')).toBe(true);
});

it('disposes the agent and listener when the subscription snapshot throws', async () => {
  vi.useFakeTimers();
  const listeners = new Set<EventListener>();
  g.addEventListener = (_type: string, fn: EventListener) => listeners.add(fn);
  g.removeEventListener = (_type: string, fn: EventListener) => listeners.delete(fn);
  let labels = 0;
  const m = mix<string, { x: number }>(kit({ x: sum() }), {
    name: 'snapshot throws',
    labelOf() {
      if (++labels > 1) throw new Error('snapshot label failed');
      return 'first label';
    },
  });
  try {
    m.cue({ patch: patch(100, () => ({ x: 1 }), { writes: ['x'] }), subjects: ['subject'] });
    m.sync(0);
    m.probe('subject');
    await expect(attach('fails:1')).rejects.toThrow('snapshot label failed');
    await vi.advanceTimersByTimeAsync(0);
    expect(labels).toBe(2);
    expect(listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    m.close();
    vi.useRealTimers();
  }
});
