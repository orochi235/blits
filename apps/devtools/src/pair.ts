import { decode, encode } from '@msb235/blits-panel';
import { appliedHistory, reloadHistory } from './history.js';
import { type Control, HISTORY_MS, MARK, PAGE_KEY, TAB_PORT } from './names.js';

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
  start(token: string): boolean;
  end(token: string): void;
}

const HANDSHAKE_MS = 5_000;
const RELOAD_MS = 10_000;

interface Attachment {
  port: Port;
  doc: string;
  token: string;
}

const why = (e: unknown) => (e instanceof Error ? e.message : String(e));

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
  let change: { page: Attachment; timer?: ReturnType<typeof setTimeout> } | null = null;
  const tell = (c: Control) => {
    if (!closed) panel.postMessage(encode(c));
  };
  const forgetChange = () => {
    clearTimeout(change?.timer);
    change = null;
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

  const detach = () => {
    if (page === null) return;
    const old = page;
    page = null;
    forgetChange();
    tell({ ctl: 'detached' });
    old.port.disconnect();
    void end(old.doc, old.token);
  };

  const attach = async () => {
    const run = ++attaching;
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
    const unanswered = () => {
      if (pending !== cancel) return;
      cancel();
      if (live()) tell({ ctl: 'unreachable', why: 'the page did not answer' });
    };
    const timer = setTimeout(unanswered, HANDSHAKE_MS);
    pending = cancel;
    try {
      port.onMessage.addListener((text) => {
        if (page === attached) {
          panel.postMessage(text);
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
        if (pending === cancel) return unanswered();
        if (page !== attached) return;
        page = null;
        forgetChange();
        tell({ ctl: 'detached' });
        stop();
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
    const request: { page: Attachment; timer?: ReturnType<typeof setTimeout> } = { page };
    change = request;
    const current = () => !closed && change === request && page === request.page;
    const refuse = (reason: string) => {
      if (!current()) return;
      forgetChange();
      tell({ ctl: 'refused', why: reason });
    };
    void chrome
      .run(tab, page.doc, reloadHistory, [MARK, ms, RELOAD_MS])
      .then((result) => {
        if (!current()) return;
        if (result !== true) refuse(result || 'the page did not answer');
        else request.timer = setTimeout(() => refuse('the reload was canceled'), RELOAD_MS);
      })
      .catch((error) => refuse(why(error)));
  };

  panel.onMessage.addListener((text) => {
    const m = decode<Partial<Control>>(text);
    if (m.ctl === 'history') setHistory(m.ms === null ? null : (m.ms ?? HISTORY_MS));
    else if (m.ctl !== 'ping') page?.port.postMessage(text);
  });
  const stopLoaded = chrome.loaded(tab, () => void attach());
  panel.onDisconnect.addListener(() => {
    closed = true;
    stopLoaded();
    pending?.();
    detach();
  });
  void attach();
}
