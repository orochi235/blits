import { encode, wireSource } from '@msb235/blits-panel';
import { describe, expect, it, vi } from 'vitest';
import { type LinkPort, link } from '../src/link.js';
import { createStatus } from '../src/status.js';

class FakePort implements LinkPort {
  sent: string[] = [];
  private msg: ((t: string) => void)[] = [];
  private bye: (() => void)[] = [];
  private gone = false;
  postMessage(text: string) {
    if (this.gone) throw new Error('Attempting to use a disconnected port object');
    this.sent.push(text);
  }
  onMessage = { addListener: (fn: (t: string) => void) => this.msg.push(fn) };
  onDisconnect = { addListener: (fn: () => void) => this.bye.push(fn) };
  deliver(text: string) {
    for (const fn of this.msg) fn(text);
  }
  drop() {
    this.gone = true;
    for (const fn of this.bye) fn();
  }
}

describe("the panel page's link to the worker", () => {
  it('drops a send while its port is reopening, then carries both ways on the new one', () => {
    vi.useFakeTimers();
    try {
      const ports: FakePort[] = [];
      const wire = link(() => {
        const p = new FakePort();
        ports.push(p);
        return p;
      });
      const got: string[] = [];
      wire.listen((t) => got.push(t));
      ports[0]?.drop();
      expect(() => wire.send('lost')).not.toThrow();
      vi.advanceTimersByTime(100);
      wire.send('kept');
      ports[1]?.deliver('back');
      expect(ports[1]?.sent).toEqual(['kept']);
      expect(got).toEqual([encode({ ctl: 'waiting' }), 'back']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('drops a message the page sent that a listener cannot read, for that listener alone', () => {
    let port = new FakePort();
    const wire = link(() => {
      port = new FakePort();
      return port;
    });
    const source = wireSource(wire);
    const got: string[] = [];
    wire.listen((t) => got.push(t));
    source.subscribe(() => {});
    expect(() => port.deliver('not json')).not.toThrow();
    expect(got).toEqual(['not json']);
  });
});

it('blocks history toggles between worker disconnect and the new attachment', () => {
  vi.useFakeTimers();
  try {
    const ports: FakePort[] = [];
    const wire = link(() => {
      const port = new FakePort();
      ports.push(port);
      return port;
    });
    const status = createStatus(wire, () => {});
    const attach = encode({ ctl: 'attached', history: null });
    ports[0]?.deliver(attach);
    expect(status.get()).toMatchObject({ attachment: 1 });
    ports[0]?.drop();
    expect(status.get()).toEqual({ state: 'waiting' });
    status.toggle();
    vi.advanceTimersByTime(100);
    ports[0]?.deliver(attach);
    status.toggle();
    expect(ports[1]?.sent).toEqual([]);
    ports[1]?.deliver(attach);
    expect(status.get()).toMatchObject({ attachment: 2 });
    status.toggle();
    expect(ports[1]?.sent).toHaveLength(1);
  } finally {
    vi.useRealTimers();
  }
});
