// Loaded before the fake window goes up, so the panel's UI modules see no browser.
import { decode, encode } from '@msb235/blits-panel';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PAGE_KEY, TAB_PORT } from '../src/names.js';

// The relay and the page's agent share one window in a real tab; this stands in for it and for the
// ports the worker opens to the relay.
const g = globalThis as unknown as Record<string | symbol, unknown>;
const KEY = Symbol.for(PAGE_KEY);

interface Slot {
  start(token: string): void;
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
 * `acks` lists the tokens the agent answered on it, and `drop` closes it.
 */
function connect() {
  const bye: (() => void)[] = [];
  const down: ((text: string) => void)[] = [];
  const acks: unknown[] = [];
  const port: RelayPort = {
    name: TAB_PORT,
    postMessage(text) {
      const m = decode<{ ack?: unknown }>(text);
      if (m?.ack !== undefined) acks.push(m.ack);
    },
    onMessage: { addListener: (fn) => down.push(fn) },
    onDisconnect: { addListener: (fn) => bye.push(fn) },
  };
  for (const fn of connects) fn(port);
  return {
    acks,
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
  (g[KEY] as Slot).start(token);
}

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
    await import('../src/relay.js');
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
