// Put into the page's own world when a DevTools panel connects: leaves the slot the worker starts
// and ends the panel's agent through, and speaks to the relay through window messages.
import { agent, encode, serve, type Wire } from '@msb235/blits-panel';
import { PAGE_KEY, TAG } from './names.js';

const KEY = Symbol.for(PAGE_KEY);

interface Data {
  source?: unknown;
  down?: unknown;
  port?: unknown;
  bye?: unknown;
}

/** The agent running, and the token of the attach that started it. */
let live: { token: string; end(): void } | null = null;

function start(token: string): void {
  live?.end();
  const a = agent();
  const wire: Wire = {
    send: (text) => window.postMessage({ source: TAG, up: text }, '*'),
    listen(fn) {
      const on = (ev: MessageEvent<Data>) => {
        if (ev.source === window && ev.data?.source === TAG && typeof ev.data.down === 'string')
          fn(ev.data.down);
      };
      addEventListener('message', on);
      return () => removeEventListener('message', on);
    },
  };
  const stop = serve(a, wire);
  // The attach sends its token down the port it opened: that port is this agent's, and a bye ends
  // it only for that port, since the port of the agent this one replaced can close after it starts.
  let port: unknown = null;
  const own = (ev: MessageEvent<Data>) => {
    if (ev.source !== window || ev.data?.source !== TAG) return;
    if (ev.data.down === encode({ token })) {
      port = ev.data.port;
      window.postMessage({ source: TAG, up: encode({ ack: token }) }, '*');
    } else if (ev.data.bye !== undefined && ev.data.bye === port) me.end();
  };
  const me = {
    token,
    end() {
      stop();
      a.dispose();
      removeEventListener('message', own);
      if (live === me) live = null;
    },
  };
  addEventListener('message', own);
  live = me;
}

const slot = globalThis as unknown as Record<symbol, unknown>;
slot[KEY] ??= {
  start,
  end(token: string) {
    if (live?.token === token) live.end();
  },
};
