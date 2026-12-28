import { decode, encode } from '@msb235/blits-panel';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { historyOf, MARK, PAGE_KEY, RELOAD_KEY, TAB_PORT } from '../src/names.js';
import { type Chrome, type Port, pair } from '../src/pair.js';

class FakePort implements Port {
  sent: string[] = [];
  private msg: ((t: string) => void)[] = [];
  private bye: (() => void)[] = [];
  closed = false;
  constructor(private onClose: () => void = () => {}) {}
  postMessage(text: string) {
    this.sent.push(text);
  }
  onMessage = { addListener: (fn: (t: string) => void) => this.msg.push(fn) };
  onDisconnect = { addListener: (fn: () => void) => this.bye.push(fn) };
  disconnect() {
    this.closed = true;
    this.onClose();
  }
  /** Delivers `text` as if from the other end. */
  deliver(text: string) {
    for (const fn of this.msg) fn(text);
  }
  drop() {
    this.closed = true;
    this.onClose();
    for (const fn of this.bye) fn();
  }
}

/**
 * A tab with one top document at a time. As page.ts does, its slot runs one agent, started and
 * ended by token, which answers its token on the port it comes down and ends when that port does.
 */
function fake() {
  const log: string[] = [];
  const pages: FakePort[] = [];
  const storage = new Map<string, string>();
  let docs = 1;
  let lifecycle = new EventTarget();
  let navigation = new EventTarget();
  /** What `doc` keeps of a reload, and what a script waiting in it is dropped by. */
  const opened = () => {
    let leave = () => {};
    const left = new Promise<never>((_, reject) => {
      leave = () => reject(new Error('The document was removed'));
    });
    left.catch(() => {});
    return { reload: undefined as unknown, left, leave };
  };
  let page = opened();
  let going: AbortController | null = null;
  const navigating = new Set<(dropped: boolean) => void>();
  const f = {
    log,
    pages,
    storage,
    doc: 'd1',
    history: null as number | null,
    reload(tab: number) {
      log.push(`reload ${tab}`);
      f.go('reload');
      f.navigate('reload');
    },
    /** Starts a navigation, which aborts the one under way as Chrome does; `commit` it with `navigate`. */
    go(navigationType: string, sameDocument = false) {
      f.abort();
      going = new AbortController();
      const { signal } = going;
      if (!sameDocument) for (const fn of [...navigating]) fn(false);
      const ev = { navigationType, signal, destination: { sameDocument } };
      navigation.dispatchEvent(Object.assign(new Event('navigate'), ev));
    },
    /** Aborts the navigation under way, as Stop or a dismissed `beforeunload` prompt does. */
    abort() {
      going?.abort();
      going = null;
    },
    /** Ends the navigation under way with no document, as a 204 does: only the browser says so. */
    noDocument() {
      for (const fn of [...navigating]) fn(true);
    },
    /** Whether the origin's storage takes no more. */
    full: false,
    /** Whether the page leaves a token unanswered, as a document with no relay does. */
    silent: false,
    /** The agent running in `doc`, by the token that started it. */
    agent: null as { token: string; port?: FakePort } | null,
    /** Whether `doc` has the page script's slot. */
    slot: false,
    /** Runs before each inject. */
    beforeInject: (_file: string) => {},
    navigate(navigationType = 'push') {
      const swap = { activation: { navigationType } };
      lifecycle.dispatchEvent(Object.assign(new Event('pageswap'), swap));
      lifecycle.dispatchEvent(new Event('pagehide'));
      lifecycle = new EventTarget();
      navigation = new EventTarget();
      going = null;
      page.leave();
      page = opened();
      f.history = historyOf(storage.get(MARK) ?? null);
      for (const p of pages) if (!p.closed) p.drop();
      f.doc = `d${++docs}`;
      f.agent = null;
      f.slot = false;
    },
    load: () => {},
    chrome: null as unknown as Chrome,
  };
  const check = (doc: string) => {
    if (doc !== f.doc) throw new Error(`No document with id ${doc}`);
  };
  const loaded = new Set<() => void>();
  f.load = () => {
    for (const fn of [...loaded]) fn();
  };
  f.chrome = {
    async inject(tab, doc, file, main) {
      f.beforeInject(file);
      if (doc !== null) check(doc);
      log.push(`inject ${tab} ${file} ${main ? 'main' : 'isolated'}`);
      if (file === 'page.js') f.slot = true;
      return f.doc;
    },
    connect(tab, doc, name) {
      check(doc);
      log.push(`connect ${tab} ${name}`);
      const p = new FakePort(() => {
        if (f.agent?.port === p) f.agent = null;
      });
      p.postMessage = (text) => {
        p.sent.push(text);
        const token = (decode(text) as { token?: string }).token;
        if (!f.silent && token !== undefined && f.agent?.token === token) {
          f.agent.port = p;
          queueMicrotask(() => p.deliver(encode({ ack: token })));
        }
      };
      pages.push(p);
      return p;
    },
    async run(tab, doc, fn, arg) {
      check(doc);
      const g = globalThis as Record<string | symbol, unknown>;
      const was = [g.sessionStorage, g.location, g.addEventListener, g.navigation];
      const { left } = page;
      const saved = g[Symbol.for(MARK)];
      g[Symbol.for(MARK)] = f.history;
      g.addEventListener = lifecycle.addEventListener.bind(lifecycle);
      g.navigation = navigation;
      g[Symbol.for(RELOAD_KEY)] = page.reload;
      const key = Symbol.for(PAGE_KEY);
      g.sessionStorage = {
        getItem: (k: string) => storage.get(k) ?? null,
        setItem: (k: string, v: string) => {
          if (f.full) throw new Error('The quota has been exceeded.');
          storage.set(k, v);
        },
        removeItem: (k: string) => storage.delete(k),
      };
      g.location = { reload: () => f.reload(tab) };
      g[key] = f.slot
        ? {
            start: (token: string) => {
              f.agent = { token };
              return true;
            },
            end: (token: string) => {
              if (f.agent?.token === token) f.agent = null;
            },
          }
        : undefined;
      let result: unknown;
      try {
        result = fn(arg as never);
      } finally {
        [g.sessionStorage, g.location, g.addEventListener, g.navigation] = was;
        page.reload = g[Symbol.for(RELOAD_KEY)];
        delete g[Symbol.for(RELOAD_KEY)];
        g[Symbol.for(MARK)] = saved;
        delete g[key];
      }
      return (await Promise.race([result, left])) as never;
    },
    navigating(_tab, fn) {
      navigating.add(fn);
      return () => navigating.delete(fn);
    },
    loaded(_tab, fn) {
      loaded.add(fn);
      return () => loaded.delete(fn);
    },
  };
  return f;
}

const settle = async () => {
  for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
};
const ctls = (panel: FakePort) =>
  panel.sent.map((t) => decode<{ ctl?: string }>(t)).filter((m) => m.ctl !== undefined);

describe('pairing a panel with its tab', () => {
  it('connects once when the tab loads again before an attach finishes', async () => {
    const f = fake();
    const panel = new FakePort();
    pair(f.chrome, panel, 4);
    f.load();
    await settle();
    expect(f.log.filter((l) => l.startsWith('connect'))).toHaveLength(1);
    f.pages[0]?.deliver('once');
    expect(panel.sent.filter((t) => t === 'once')).toHaveLength(1);
  });

  it('starts no agent when the panel closes before the attach could', async () => {
    const f = fake();
    const panel = new FakePort();
    pair(f.chrome, panel, 5);
    panel.drop();
    await settle();
    expect(f.pages).toHaveLength(0);
    expect(f.agent).toBeNull();
  });

  it('puts the relay and the agent into the tab, then carries messages both ways', async () => {
    const f = fake();
    const panel = new FakePort();
    pair(f.chrome, panel, 7);
    await settle();
    expect(f.log).toEqual([
      'inject 7 relay.js isolated',
      'inject 7 page.js main',
      `connect 7 ${TAB_PORT}`,
    ]);
    expect(decode(panel.sent[0] as string)).toEqual({ ctl: 'attached', history: null });
    panel.deliver(encode({ hello: true }));
    expect(f.pages[0]?.sent.at(-1)).toEqual(encode({ hello: true }));
    f.pages[0]?.deliver('from the page');
    expect(panel.sent.at(-1)).toBe('from the page');
  });

  it('says attached only once the agent answers the token of its attach', async () => {
    const f = fake();
    f.silent = true;
    const panel = new FakePort();
    pair(f.chrome, panel, 7);
    await settle();
    const token = (decode(f.pages[0]?.sent[0] as string) as { token: string }).token;
    expect(f.agent?.token).toBe(token);
    expect(ctls(panel)).toEqual([]);
    f.pages[0]?.deliver(encode({ ack: 'someone else' }));
    expect(ctls(panel)).toEqual([]);
    f.pages[0]?.deliver(encode({ ack: token }));
    expect(ctls(panel)).toEqual([{ ctl: 'attached', history: null }]);
  });

  it('says so when the tab cannot be reached, and lets go when the panel closes', async () => {
    const f = fake();
    f.chrome.inject = async () => {
      throw new Error('Cannot access a chrome:// URL');
    };
    const panel = new FakePort();
    pair(f.chrome, panel, 1);
    await settle();
    expect(decode(panel.sent[0] as string)).toEqual({
      ctl: 'unreachable',
      why: 'Cannot access a chrome:// URL',
    });
    const ok = fake();
    const p2 = new FakePort();
    pair(ok.chrome, p2, 2);
    await settle();
    p2.drop();
    expect(ok.pages[0]?.closed).toBe(true);
    expect(ok.agent).toBeNull();
    ok.load();
    await settle();
    expect(ok.pages).toHaveLength(1);
  });

  it('ends its own agent, and says so, when the port to it fails', async () => {
    const thrown = fake();
    thrown.chrome.connect = () => {
      throw new Error('No tab with id: 6');
    };
    const panel = new FakePort();
    pair(thrown.chrome, panel, 6);
    await settle();
    expect(ctls(panel)).toEqual([{ ctl: 'unreachable', why: 'No tab with id: 6' }]);
    expect(thrown.agent).toBeNull();

    const dead = fake();
    dead.silent = true;
    const p2 = new FakePort();
    pair(dead.chrome, p2, 6);
    await settle();
    dead.pages[0]?.drop();
    await settle();
    expect(ctls(p2)).toEqual([{ ctl: 'unreachable', why: 'the page did not answer' }]);
    expect(dead.agent).toBeNull();
  });

  it('keeps an attach in the document it began in, and attaches again once the next one loads', async () => {
    const f = fake();
    f.beforeInject = (file) => {
      if (file === 'page.js' && f.doc === 'd1') f.navigate();
    };
    const panel = new FakePort();
    pair(f.chrome, panel, 6);
    await settle();
    expect(ctls(panel)).toEqual([{ ctl: 'unreachable', why: 'No document with id d1' }]);
    expect(f.agent).toBeNull();
    f.load();
    await settle();
    expect(ctls(panel).at(-1)).toEqual({ ctl: 'attached', history: null });
    expect(f.agent?.port).toBe(f.pages.at(-1));
  });

  it('says detached when the port to an attached page closes', async () => {
    const f = fake();
    const panel = new FakePort();
    pair(f.chrome, panel, 6);
    await settle();
    f.navigate();
    expect(ctls(panel).at(-1)).toEqual({ ctl: 'detached' });
  });

  it("leaves a newer panel's agent running when an older panel's attach ends", async () => {
    const f = fake();
    const old = new FakePort();
    pair(f.chrome, old, 6);
    const panel = new FakePort();
    pair(f.chrome, panel, 6);
    old.drop();
    await settle();
    expect(ctls(panel)).toEqual([{ ctl: 'attached', history: null }]);
    expect(f.agent?.port).toBe(f.pages.at(-1));
    expect(f.agent?.port?.closed).toBe(false);
  });

  it('reads a stored mark that is not a positive finite duration as no history', async () => {
    for (const mark of ['-5', 'Infinity']) {
      const f = fake();
      f.storage.set(MARK, mark);
      const panel = new FakePort();
      pair(f.chrome, panel, 9);
      await settle();
      expect(decode(panel.sent[0] as string)).toEqual({ ctl: 'attached', history: null });
    }
  });

  it('marks the tab for history and reloads it, and attaches again once it has loaded', async () => {
    const f = fake();
    const panel = new FakePort();
    pair(f.chrome, panel, 3);
    await settle();
    panel.deliver(encode({ ctl: 'history', ms: 10_000 }));
    await settle();
    expect(f.storage.get(MARK)).toBe('10000');
    expect(f.log).toContain('reload 3');
    f.load();
    await settle();
    expect(f.pages[0]?.closed).toBe(true);
    expect(decode(panel.sent.at(-1) as string)).toEqual({ ctl: 'attached', history: 10_000 });
    panel.deliver(encode({ ctl: 'history', ms: null }));
    await settle();
    expect(f.storage.has(MARK)).toBe(false);
  });

  it('says history could not be set, not that the tab is unreachable, when marking it fails', async () => {
    const f = fake();
    const panel = new FakePort();
    pair(f.chrome, panel, 8);
    await settle();
    f.chrome.run = async () => {
      throw new Error('sessionStorage is not available');
    };
    panel.deliver(encode({ ctl: 'history', ms: 10_000 }));
    await settle();
    expect(decode(panel.sent.at(-1) as string)).toEqual({
      ctl: 'refused',
      why: 'sessionStorage is not available',
    });
    expect(f.pages[0]?.closed).toBe(false);
  });

  it('changes history in the attached document only, and refuses once it is gone', async () => {
    const f = fake();
    const panel = new FakePort();
    pair(f.chrome, panel, 8);
    await settle();
    const doc = f.doc;
    f.doc = 'elsewhere';
    panel.deliver(encode({ ctl: 'history', ms: 10_000 }));
    await settle();
    expect(ctls(panel).at(-1)).toEqual({ ctl: 'refused', why: `No document with id ${doc}` });
    expect(f.storage.has(MARK)).toBe(false);
    expect(f.log).not.toContain('reload 8');
  });

  it('refuses a history change, and leaves the mark as it was, when the reload fails', async () => {
    const f = fake();
    f.storage.set(MARK, '10000');
    const panel = new FakePort();
    pair(f.chrome, panel, 8);
    await settle();
    const run = f.chrome.run;
    f.chrome.run = (tab, doc, fn, arg) =>
      run(
        tab,
        doc,
        (a) => {
          (globalThis as { location?: unknown }).location = {
            reload: () => {
              throw new Error('reload blocked');
            },
          };
          return fn(a);
        },
        arg,
      );
    panel.deliver(encode({ ctl: 'history', ms: null }));
    await settle();
    expect(ctls(panel).at(-1)).toEqual({ ctl: 'refused', why: 'reload blocked' });
    expect(f.storage.get(MARK)).toBe('10000');
  });

  it('refuses a history change the page gave no answer for, rather than taking it as done', async () => {
    const f = fake();
    const panel = new FakePort();
    pair(f.chrome, panel, 8);
    await settle();
    f.chrome.run = async () => undefined as never;
    panel.deliver(encode({ ctl: 'history', ms: 10_000 }));
    await settle();
    expect(ctls(panel).at(-1)).toEqual({ ctl: 'refused', why: 'the page did not answer' });
  });

  it('makes one history change of clicks sent before the page reloads', async () => {
    const f = fake();
    const panel = new FakePort();
    pair(f.chrome, panel, 3);
    await settle();
    panel.deliver(encode({ ctl: 'history', ms: 10_000 }));
    panel.deliver(encode({ ctl: 'history', ms: 10_000 }));
    await settle();
    expect(f.log.filter((l) => l === 'reload 3')).toHaveLength(1);
    f.navigate();
    f.load();
    await settle();
    panel.deliver(encode({ ctl: 'history', ms: null }));
    await settle();
    expect(f.log.filter((l) => l === 'reload 3')).toHaveLength(2);
  });
});

it('keeps the same attached agent when its document finishes loading', async () => {
  const f = fake();
  const panel = new FakePort();
  pair(f.chrome, panel, 4);
  await settle();
  const original = f.agent;
  f.load();
  await settle();
  expect(f.agent).toBe(original);
  expect(f.pages).toHaveLength(1);
  expect(ctls(panel)).toEqual([{ ctl: 'attached', history: null }]);
  panel.drop();
});

it('detaches before starting a handshake on the replacement document', async () => {
  const f = fake();
  const panel = new FakePort();
  pair(f.chrome, panel, 4);
  await settle();
  f.doc = 'next';
  f.silent = true;
  f.load();
  await settle();
  expect(ctls(panel).at(-1)).toEqual({ ctl: 'detached' });
  const next = f.pages.at(-1);
  expect(next).toBeDefined();
  expect(f.pages[0]?.closed).toBe(true);
  const sent = next?.sent.length;
  panel.deliver(encode({ c: { kind: 'step' } }));
  expect(next?.sent).toHaveLength(sent as number);
  panel.drop();
  expect(next?.closed).toBe(true);
  expect(f.agent).toBeNull();
});

it('ends the old attachment when the panel is gone before its port says so', async () => {
  const f = fake();
  const panel = new FakePort();
  pair(f.chrome, panel, 4);
  await settle();
  panel.postMessage = () => {
    throw new Error('Attempting to use a disconnected port object');
  };
  f.doc = 'next';
  f.load();
  await settle();
  expect(f.pages[0]?.closed).toBe(true);
  panel.drop();
  await settle();
  expect(f.pages.every((p) => p.closed)).toBe(true);
  expect(f.agent).toBeNull();
});

describe('a page that has not answered in 5 s', () => {
  const silence = { ctl: 'unreachable', why: 'the page did not answer' };
  async function silent() {
    const f = fake();
    f.silent = true;
    const panel = new FakePort();
    pair(f.chrome, panel, 4);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(ctls(panel)).toEqual([silence]);
    return { f, panel, port: f.pages[0] as FakePort };
  }
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is attached when it answers late, as one paused in the debugger does', async () => {
    const { f, panel, port } = await silent();
    port.deliver(encode({ ack: f.agent?.token }));
    expect(ctls(panel).at(-1)).toEqual({ ctl: 'attached', history: null });
    panel.deliver(encode({ hello: true }));
    expect(port.sent.at(-1)).toEqual(encode({ hello: true }));
  });

  it('has its agent ended when the panel closes', async () => {
    const { f, panel, port } = await silent();
    panel.drop();
    await vi.advanceTimersByTimeAsync(0);
    expect(port.closed).toBe(true);
    expect(f.agent).toBeNull();
  });

  it('is not reported again when its port closes', async () => {
    const { f, panel, port } = await silent();
    port.drop();
    await vi.advanceTimersByTimeAsync(0);
    expect(ctls(panel)).toEqual([silence]);
    expect(f.agent).toBeNull();
  });
});

it('closes a superseded pending port without reporting failure for the new attach', async () => {
  const f = fake();
  f.silent = true;
  const panel = new FakePort();
  pair(f.chrome, panel, 4);
  await settle();
  f.silent = false;
  f.load();
  await settle();
  expect(f.pages[0]?.closed).toBe(true);
  expect(f.agent?.port).toBe(f.pages[1]);
  expect(ctls(panel)).toEqual([{ ctl: 'attached', history: null }]);
  panel.drop();
});

it('unwinds the pending port when posting the handshake throws', async () => {
  const f = fake();
  const connect = f.chrome.connect;
  f.chrome.connect = (...args) => {
    const port = connect(...args);
    port.postMessage = () => {
      throw new Error('disconnected during send');
    };
    return port;
  };
  const panel = new FakePort();
  pair(f.chrome, panel, 4);
  await settle();
  expect(f.pages[0]?.closed).toBe(true);
  expect(f.agent).toBeNull();
  expect(ctls(panel).at(-1)).toEqual({ ctl: 'unreachable', why: 'disconnected during send' });
  panel.drop();
});

describe('a history change and the reload it asked for', () => {
  const ask = encode({ ctl: 'history', ms: 10_000 });
  /** A panel attached to a page whose reload has started, and whose reply has yet to come. */
  async function reloading(mark?: string) {
    const f = fake();
    if (mark !== undefined) f.storage.set(MARK, mark);
    f.reload = () => f.go('reload');
    const panel = new FakePort();
    pair(f.chrome, panel, 4);
    await settle();
    panel.deliver(ask);
    await settle();
    expect(ctls(panel)).toHaveLength(1);
    return { f, panel };
  }
  const canceled = { ctl: 'refused', why: 'the reload was canceled' };

  it.each<[string, (f: ReturnType<typeof fake>) => void]>([
    ['is stopped', (f) => f.abort()],
    ['brings no document', (f) => f.noDocument()],
    [
      'gives way to a link that brings no document',
      (f) => {
        f.go('push');
        f.noDocument();
      },
    ],
  ])('keeps the preference and allows a retry when the reload %s', async (_name, end) => {
    const { f, panel } = await reloading('500');
    end(f);
    await settle();
    expect(ctls(panel).at(-1)).toEqual(canceled);
    expect(f.storage.get(MARK)).toBe('500');
    panel.deliver(ask);
    await settle();
    f.navigate('reload');
    expect(f.storage.get(MARK)).toBe('10000');
    expect(ctls(panel).at(-1)).toEqual({ ctl: 'detached' });
  });

  it('leaves the preference alone when another page takes the place of the reload', async () => {
    const { f, panel } = await reloading();
    f.navigate('push');
    await settle();
    expect(f.storage.has(MARK)).toBe(false);
    expect(ctls(panel).at(-1)).toEqual({ ctl: 'detached' });
  });

  it('leaves the preference alone on a navigation after a canceled reload', async () => {
    const { f } = await reloading();
    f.abort();
    await settle();
    f.go('push');
    f.navigate('push');
    expect(f.storage.has(MARK)).toBe(false);
  });

  it('waits for a slow reload, through a change of address in the page', async () => {
    const { f, panel } = await reloading();
    vi.useFakeTimers();
    try {
      f.go('push', true);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(ctls(panel)).toHaveLength(1);
      f.navigate('reload');
      await vi.advanceTimersByTimeAsync(0);
      expect(f.storage.get(MARK)).toBe('10000');
      expect(ctls(panel).at(-1)).toEqual({ ctl: 'detached' });
    } finally {
      vi.useRealTimers();
    }
  });

  it('refuses without reloading when storage takes no more', async () => {
    const f = fake();
    f.full = true;
    const panel = new FakePort();
    pair(f.chrome, panel, 4);
    await settle();
    panel.deliver(ask);
    await settle();
    expect(ctls(panel).at(-1)).toEqual({ ctl: 'refused', why: 'The quota has been exceeded.' });
    expect(f.log).not.toContain('reload 4');
  });
});

it('ignores a late history refusal from a previously attached page', async () => {
  const f = fake();
  const panel = new FakePort();
  pair(f.chrome, panel, 4);
  await settle();
  const run = f.chrome.run;
  const replies: ((error: Error) => void)[] = [];
  f.chrome.run = (tab, doc, fn, arg) =>
    Array.isArray(arg) && arg[0] === MARK
      ? new Promise((_resolve, reject) => replies.push(reject))
      : run(tab, doc, fn, arg);
  const toggle = encode({ ctl: 'history', ms: 10_000 });
  panel.deliver(toggle);
  f.navigate();
  f.load();
  await settle();
  panel.deliver(toggle);
  expect(replies).toHaveLength(2);
  replies[0]?.(new Error('old document'));
  await settle();
  expect(ctls(panel).at(-1)).toEqual({ ctl: 'attached', history: null });
  panel.deliver(toggle);
  expect(replies).toHaveLength(2);
  replies[1]?.(new Error('new document'));
  await settle();
  expect(ctls(panel).at(-1)).toEqual({ ctl: 'refused', why: 'new document' });
  panel.drop();
});

it('reports history applied to the document even after another page changes the preference', async () => {
  const f = fake();
  f.history = 10_000;
  const panel = new FakePort();
  pair(f.chrome, panel, 4);
  await settle();
  expect(ctls(panel).at(-1)).toEqual({ ctl: 'attached', history: 10_000 });
  panel.drop();
});

it('numbers attaches upward across pairings', async () => {
  const f = fake();
  const generations: number[] = [];
  for (let i = 0; i < 3; i++) {
    const panel = new FakePort();
    pair(f.chrome, panel, 4);
    await settle();
    generations.push(Number(f.agent?.token.split(':')[1]));
    panel.drop();
  }
  expect(generations[1]).toBeGreaterThan(generations[0] as number);
  expect(generations[2]).toBeGreaterThan(generations[1] as number);
});
