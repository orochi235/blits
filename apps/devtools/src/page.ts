// Put into the page's own world when a DevTools panel connects: leaves the slot the worker starts
// and ends the panel's agent through, and speaks to the relay through window messages.
import { agent, encode, serve, type Wire } from '@msb235/blits-panel';
import { newerWatch, PAGE_KEY, TAG, WATCH } from './names.js';

const KEY = Symbol.for(PAGE_KEY);

interface Data {
  source?: unknown;
  down?: unknown;
  port?: unknown;
  bye?: unknown;
}

/** The agent running, and the token of the attach that started it. */
let live: { token: string; end(): void } | null = null;

/** The attach's number in its token, `id:generation`. */
const generationOf = (token: string) => Number(token.slice(token.lastIndexOf(':') + 1));

function start(token: string): boolean {
  // A start can land late, after one from a later attach, of the same pairing or a newer one.
  if (live !== null && generationOf(live.token) > generationOf(token)) return false;
  live?.end();
  const newer = newerWatch(Object.getOwnPropertySymbols(globalThis));
  if (newer !== null)
    console.warn(
      `blits DevTools: page runs a newer blits (watch/${newer}, this extension reads watch/${WATCH}); rebuild the extension`,
    );
  const a = agent();
  // The attach sends its token down the port it opened: that port is this agent's. It takes commands
  // and a bye from no other, since the port of the agent it replaced can have either still queued.
  let port: unknown = null;
  const hello = encode({ token });
  const wire: Wire = {
    send: (text) => window.postMessage({ source: TAG, up: text }, '*'),
    listen(fn) {
      const on = (ev: MessageEvent<Data>) => {
        if (ev.source !== window || ev.data?.source !== TAG || port === null) return;
        const { down } = ev.data;
        if (ev.data.port === port && typeof down === 'string' && down !== hello) fn(down);
      };
      addEventListener('message', on);
      return () => removeEventListener('message', on);
    },
  };
  let stop: () => void;
  try {
    stop = serve(a, wire);
  } catch (error) {
    a.dispose();
    throw error;
  }
  const own = (ev: MessageEvent<Data>) => {
    if (ev.source !== window || ev.data?.source !== TAG) return;
    if (ev.data.down === hello) {
      port = ev.data.port;
      window.postMessage({ source: TAG, up: encode({ ack: token }) }, '*');
    } else if (ev.data.bye !== undefined && ev.data.bye === port) me.end();
  };
  const me = {
    token,
    end() {
      removeEventListener('message', own);
      if (live === me) live = null;
      try {
        stop();
      } finally {
        a.dispose();
      }
    },
  };
  addEventListener('message', own);
  live = me;
  return true;
}

const slot = globalThis as unknown as Record<symbol, unknown>;
slot[KEY] ??= {
  start,
  end(token: string) {
    if (live?.token === token) live.end();
  },
};
