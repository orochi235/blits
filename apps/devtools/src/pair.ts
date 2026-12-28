import { decode, encode } from '@msb235/blits-panel';
import {
  appliedHistory,
  CANCELED,
  cancelReload,
  reloadCanceled,
  reloadHistory,
} from './history.js';
import { type Control, HISTORY_MS, MARK, PAGE_KEY, RELOAD_KEY, TAB_PORT } from './names.js';

/**
 * What pairing needs from Chrome, so a test can stand in for it. `doc` is a document's id: each
 * call after the first targets the document the first went into, and fails once it is gone.
 */
export interface Chrome {
  /** Puts `file` into the tab's top document, or into `doc`; answers the document it went into. */
  inject(tab: number, doc: string | null, file: string, main: boolean): Promise<string>;
  connect(tab: number, doc: string, name: string): Port;
  /** Runs `fn(arg)` in the document's page and answers what it returned, or what a promise it returned came to. */
  run<A, R>(tab: number, doc: string, fn: (arg: A) => R, arg: A): Promise<Awaited<R>>;
  /** Calls `fn` each time the tab finishes loading; returns what stops it. */
  loaded(tab: number, fn: () => void): () => void;
  /**
   * Calls `fn` as each navigation of the tab's top frame starts, with false, and as one ends with the
   * document still in place, with true; returns what stops it.
   */
  navigating(tab: number, fn: (dropped: boolean) => void): () => void;
}

export interface Port {
  postMessage(text: string): void;
  onMessage: { addListener(fn: (text: string) => void): void };
  onDisconnect: { addListener(fn: () => void): void };
  disconnect(): void;
}

/** What the page's agent slot (see page.ts) answers to; `token` names the attach that owns an agent. */
interface Slot {
  start(token: string): boolean;
  end(token: string): void;
}

/** How long a page may take to answer before the panel says it has not. */
const HANDSHAKE_MS = 5_000;

interface Attachment {
  port: Port;
  doc: string;
  token: string;
}

/** A history change under way. */
interface Change {
  page: Attachment;
  /** Whether a navigation has started since it was asked for, so one dropped before that is not its reload. */
  started: boolean;
}

const why = (e: unknown) => (e instanceof Error ? e.message : String(e));

let last = 0;
/**
 * The number an attach takes as it begins, above every one before it from any pairing, also where Chrome
 * stopped the worker since or the extension was reloaded: the page keeps the agent of the highest.
 */
const generation = () => {
  last = Math.max(last + 1, Date.now());
  return last;
};

/**
 * Pairs a DevTools panel with its tab: puts the relay and the page's agent into the tab, carries
 * the panel protocol between them, does it again each time the tab loads, and answers the
 * panel's requests for history.
 */
export function pair(chrome: Chrome, panel: Port, tab: number): void {
  const id = Math.random().toString(36).slice(2);
  let page: Attachment | null = null;
  let pending: (() => void) | null = null;
  let closed = false;
  let attaching = 0;
  let change: Change | null = null;
  /** Posts to the panel. Its port can be closed before this hears of it, and nobody is left to read then. */
  const send = (text: string) => {
    if (closed) return;
    try {
      panel.postMessage(text);
    } catch {}
  };
  const tell = (c: Control) => send(encode(c));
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

  const detach = () => {
    if (page === null) return;
    const old = page;
    page = null;
    change = null;
    old.port.disconnect();
    void end(old.doc, old.token);
    tell({ ctl: 'detached' });
  };

  const attach = async () => {
    const run = generation();
    attaching = run;
    const token = `${id}:${run}`;
    const live = () => !closed && run === attaching;
    pending?.();

    let doc: string;
    try {
      doc = await chrome.inject(tab, null, 'relay.js', false);
    } catch (error) {
      if (live() && page === null) tell({ ctl: 'unreachable', why: why(error) });
      return;
    }
    if (!live() || page?.doc === doc) return;
    detach();

    let started = false;
    const stop = () => {
      if (started) void end(doc, token);
    };
    const fail = (error: unknown) => {
      stop();
      if (live()) tell({ ctl: 'unreachable', why: why(error) });
    };
    let history: number | null;
    let port: Port;
    try {
      await chrome.inject(tab, doc, 'page.js', true);
      if (!live()) return;
      history = (await chrome.run(tab, doc, appliedHistory, MARK)) ?? null;
      if (!live()) return;
      started = true;
      const ready = await chrome.run(
        tab,
        doc,
        ([key, t]: [string, string]) => {
          const slot = (globalThis as unknown as Record<symbol, Slot | undefined>)[Symbol.for(key)];
          return slot?.start(t) === true;
        },
        [PAGE_KEY, token] as [string, string],
      );
      if (!live()) return stop();
      if (!ready) throw new Error('the page agent did not start');
      port = chrome.connect(tab, doc, TAB_PORT);
    } catch (error) {
      fail(error);
      return;
    }

    const attached = { port, doc, token };
    const release = () => {
      clearTimeout(timer);
      if (pending === cancel) pending = null;
    };
    const cancel = () => {
      release();
      port.disconnect();
      stop();
    };
    let told = false;
    /** Says so once; the attempt stays, for a page that answers late, as one paused in the debugger does. */
    const unanswered = () => {
      if (told || !live()) return;
      told = true;
      tell({ ctl: 'unreachable', why: 'the page did not answer' });
    };
    const timer = setTimeout(unanswered, HANDSHAKE_MS);
    pending = cancel;
    try {
      port.onMessage.addListener((text) => {
        if (page === attached) {
          send(text);
          return;
        }
        if (pending !== cancel || !live()) return;
        let m: { ack?: unknown };
        try {
          m = decode<{ ack?: unknown }>(text);
        } catch {
          return;
        }
        if (m?.ack !== token) return;
        release();
        page = attached;
        tell({ ctl: 'attached', history });
      });
      port.onDisconnect.addListener(() => {
        if (pending === cancel) {
          cancel();
          return unanswered();
        }
        if (page !== attached) return;
        page = null;
        change = null;
        stop();
        tell({ ctl: 'detached' });
      });
      port.postMessage(encode({ token }));
    } catch (error) {
      release();
      port.disconnect();
      fail(error);
    }
  };

  const setHistory = (ms: number | null) => {
    if (change !== null) return;
    if (page === null) return tell({ ctl: 'refused', why: 'the page is not attached' });
    const request: Change = { page, started: false };
    change = request;
    const refuse = (reason: string) => {
      if (closed || change !== request) return;
      change = null;
      tell({ ctl: 'refused', why: reason });
    };
    const { doc } = page;
    void chrome
      .run(tab, doc, reloadHistory, [MARK, ms, RELOAD_KEY, CANCELED])
      .then((result) => {
        if (result !== true) return refuse(result || 'the page did not answer');
        // The reload going ahead takes the document, and this wait with it.
        return chrome.run(tab, doc, reloadCanceled, RELOAD_KEY).then(
          (reason) => {
            if (typeof reason === 'string') refuse(reason);
          },
          () => {},
        );
      })
      .catch((error) => refuse(why(error)));
  };
  // The page is not told of a reload whose reply holds no document, as a 204 or a download does.
  const stopNavigating = chrome.navigating(tab, (dropped) => {
    if (change === null) return;
    if (!dropped) change.started = true;
    else if (change.started)
      void chrome
        .run(tab, change.page.doc, cancelReload, [RELOAD_KEY, CANCELED] as [string, string])
        .catch(() => {});
  });

  panel.onMessage.addListener((text) => {
    const m = decode<Partial<Control>>(text);
    if (m.ctl === 'history') setHistory(m.ms === null ? null : (m.ms ?? HISTORY_MS));
    else if (m.ctl !== 'ping') page?.port.postMessage(text);
  });
  const stopLoaded = chrome.loaded(tab, () => void attach());
  panel.onDisconnect.addListener(() => {
    closed = true;
    stopLoaded();
    stopNavigating();
    pending?.();
    detach();
  });
  void attach();
}
