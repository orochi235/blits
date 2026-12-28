import { decode, encode, type Wire } from '@msb235/blits-panel';
import { describe, expect, it } from 'vitest';
import { type Control, HISTORY_MS } from '../src/names.js';
import { createStatus } from '../src/status.js';

function fakeWire() {
  const fns = new Set<(t: string) => void>();
  const sent: string[] = [];
  const wire: Wire = {
    send: (t) => sent.push(t),
    listen(fn) {
      fns.add(fn);
      return () => fns.delete(fn);
    },
  };
  const say = (c: Control) => {
    for (const fn of fns) fn(encode(c));
  };
  return { wire, sent, say };
}

describe("the panel page's status", () => {
  it('keeps a status the worker sent before anyone read it', () => {
    const w = fakeWire();
    const status = createStatus(w.wire, () => {});
    w.say({ ctl: 'attached', history: 10_000 });
    let seen = 0;
    status.subscribe(() => seen++);
    expect(status.get()).toMatchObject({ state: 'attached', history: 10_000 });
    expect(seen).toBe(0);
  });

  it('leaves the attached state when the page is lost', () => {
    const w = fakeWire();
    const status = createStatus(w.wire, () => {});
    w.say({ ctl: 'attached', history: null });
    w.say({ ctl: 'unreachable', why: 'Cannot access a chrome:// URL' });
    expect(status.get()).toEqual({ state: 'unreachable', why: 'Cannot access a chrome:// URL' });
    w.say({ ctl: 'attached', history: null });
    w.say({ ctl: 'detached' });
    expect(status.get()).toEqual({ state: 'detached' });
  });

  it('asks for one history change until the page answers it', () => {
    const w = fakeWire();
    const status = createStatus(w.wire, () => {});
    w.say({ ctl: 'attached', history: null });
    status.toggle();
    status.toggle();
    expect(w.sent.map((t) => decode(t))).toEqual([{ ctl: 'history', ms: HISTORY_MS }]);
    w.say({ ctl: 'refused', why: 'no' });
    expect(status.get()).toMatchObject({ changing: false, refused: 'no' });
    status.toggle();
    expect(status.get()).toMatchObject({ changing: true, refused: null });
    expect(w.sent).toHaveLength(2);
  });
});
