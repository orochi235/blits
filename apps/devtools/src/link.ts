import { encode, type Wire } from '@msb235/blits-panel';

/** The part of a `chrome.runtime.Port` the panel page uses. */
export interface LinkPort {
  postMessage(text: string): void;
  onMessage: { addListener(fn: (text: string) => void): void };
  onDisconnect: { addListener(fn: () => void): void };
}

/**
 * One wire for the panel page's life, over whichever port is open: Chrome stops an idle worker,
 * which drops the port, so a dropped port is opened again after `retry` ms. A send while it is
 * down is lost rather than thrown, and a message a listener throws on is dropped for that one.
 */
export function link(connect: () => LinkPort, retry = 100): Wire {
  const fns = new Set<(text: string) => void>();
  let port: LinkPort | null = null;
  const deliver = (text: string) => {
    for (const fn of [...fns])
      try {
        fn(text);
      } catch {}
  };
  const open = () => {
    const current = connect();
    port = current;
    current.onMessage.addListener((text) => {
      if (port === current) deliver(text);
    });
    current.onDisconnect.addListener(() => {
      if (port !== current) return;
      port = null;
      deliver(encode({ ctl: 'waiting' }));
      setTimeout(open, retry);
    });
  };
  open();
  return {
    send(text) {
      try {
        port?.postMessage(text);
      } catch {}
    },
    listen(fn) {
      fns.add(fn);
      return () => fns.delete(fn);
    },
  };
}
