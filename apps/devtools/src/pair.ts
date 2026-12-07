import { decode, encode } from '@msb235/blits-panel';
import { type Control, HISTORY_MS, historyOf, MARK, PAGE_KEY, TAB_PORT } from './names.js';

/**
 * What pairing needs from Chrome, so a test can stand in for it. `doc` is a document's id: each
 * call after the first targets the document the first went into, and fails once it is gone.
 */
export interface Chrome {
  /** Puts `file` into the tab's top document, or into `doc`; answers the document it went into. */
  inject(tab: number, doc: string | null, file: string, main: boolean): Promise<string>;
  connect(tab: number, doc: string, name: string): Port;
  /** Runs `fn(arg)` in the document's page and answers what it returned. */
  run<A, R>(tab: number, doc: string, fn: (arg: A) => R, arg: A): Promise<R>;
  /** Calls `fn` each time the tab finishes loading; returns what stops it. */
  loaded(tab: number, fn: () => void): () => void;
}

export interface Port {
  postMessage(text: string): void;
  onMessage: { addListener(fn: (text: string) => void): void };
  onDisconnect: { addListener(fn: () => void): void };
  disconnect(): void;
}

/** What the page's agent slot (see page.ts) answers to; `token` names the attach that owns an agent. */
interface Slot {
  start(token: string): void;
  end(token: string): void;
}

/**
 * Sets or clears the history mark and reloads, in the page, so both act on the one document;
 * answers true, or why not, putting the mark back if the reload throws.
 */
function mark([key, value]: [string, number | null]): true | string {
  let was: string | null;
  try {
    was = sessionStorage.getItem(key);
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, String(value));
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
  try {
    location.reload();
    return true;
  } catch (e) {
    try {
      if (was === null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, was);
    } catch {}
    return e instanceof Error ? e.message : String(e);
  }
}

const why = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * Pairs a DevTools panel with its tab: puts the relay and the page's agent into the tab, carries
 * the panel protocol between them, does it again each time the tab loads, and answers the
 * panel's requests for history.
 */
export function pair(chrome: Chrome, panel: Port, tab: number): void {
  const id = Math.random().toString(36).slice(2);
  /** The port to the agent, and the document it is in, once the agent has answered on it. */
  let page: { port: Port; doc: string } | null = null;
  let closed = false;
  /** Counts attaches, so one a later attach or the panel's closing overtook stands down. */
  let attaching = 0;
  /** Whether a history change is under way: until the page it reloads attaches, or it fails. */
  let changing = false;
  const tell = (c: Control) => {
    changing = false;
    if (!closed) panel.postMessage(encode(c));
  };
  /** Ends the agent `token` started in `doc`, and no other. */
  const end = (doc: string, token: string) =>
    chrome
      .run(
        tab,
        doc,
        ([key, t]: [string, string]) =>
          (globalThis as unknown as Record<symbol, Slot | undefined>)[Symbol.for(key)]?.end(t),
        [PAGE_KEY, token] as [string, string],
      )
      .catch(() => {});

  const attach = async () => {
    const run = ++attaching;
    const token = `${id}:${run}`;
    const live = () => !closed && run === attaching;
    page?.port.disconnect();
    page = null;
    let doc: string | null = null;
    /** Whether the agent may be running: once asked to start, whether or not the call answered. */
    let started = false;
    const fail = (e: unknown) => {
      if (started && doc !== null) void end(doc, token);
      if (live()) tell({ ctl: 'unreachable', why: why(e) });
    };
    let history: number | null;
    try {
      doc = await chrome.inject(tab, null, 'relay.js', false);
      await chrome.inject(tab, doc, 'page.js', true);
      history = historyOf(
        await chrome.run(
          tab,
          doc,
          (mark: string) => {
            try {
              return sessionStorage.getItem(mark);
            } catch {
              return null;
            }
          },
          MARK,
        ),
      );
      if (!live()) return;
      started = true;
      await chrome.run(
        tab,
        doc,
        ([key, t]: [string, string]) => {
          const slot = (globalThis as unknown as Record<symbol, Slot | undefined>)[Symbol.for(key)];
          if (slot === undefined) throw new Error('the page script did not load');
          slot.start(t);
        },
        [PAGE_KEY, token] as [string, string],
      );
    } catch (e) {
      fail(e);
      return;
    }
    if (!live()) return fail(null);
    const at = doc;
    let p: Port;
    try {
      p = chrome.connect(tab, at, TAB_PORT);
    } catch (e) {
      return fail(e);
    }
    let acked = false;
    p.onMessage.addListener((text) => {
      if (acked) {
        if (page?.port === p) panel.postMessage(text);
        return;
      }
      let m: { ack?: unknown };
      try {
        m = decode<{ ack?: unknown }>(text);
      } catch {
        return;
      }
      if (m?.ack !== token) return;
      acked = true;
      if (!live()) {
        p.disconnect();
        return fail(null);
      }
      page = { port: p, doc: at };
      tell({ ctl: 'attached', history });
    });
    p.onDisconnect.addListener(() => {
      if (!acked) return fail(new Error('the page did not answer'));
      if (page?.port !== p) return;
      page = null;
      tell({ ctl: 'detached' });
    });
    p.postMessage(encode({ token }));
  };

  panel.onMessage.addListener((text) => {
    const m = decode<Partial<Control>>(text);
    if (m.ctl === 'history') {
      if (changing) return;
      const at = page?.doc;
      if (at === undefined) return tell({ ctl: 'refused', why: 'the page is not attached' });
      changing = true;
      const ms = m.ms === null ? null : (m.ms ?? HISTORY_MS);
      void chrome
        .run(tab, at, mark, [MARK, ms] as [string, number | null])
        .then((r) => {
          if (r !== true) tell({ ctl: 'refused', why: r || 'the page did not answer' });
        })
        .catch((e) => tell({ ctl: 'refused', why: why(e) }));
      return;
    }
    if (m.ctl === 'ping') return;
    page?.port.postMessage(text);
  });
  const stopLoaded = chrome.loaded(tab, () => void attach());
  panel.onDisconnect.addListener(() => {
    closed = true;
    stopLoaded();
    page?.port.disconnect();
    page = null;
  });
  void attach();
}
