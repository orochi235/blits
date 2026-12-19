// @vitest-environment happy-dom
import { kit, mix, sum } from '@msb235/blits';
import { describe, expect, it } from 'vitest';
import { holdsEnded } from '../../../test/ended.js';
import { agent } from '../src/agent.js';
import type { Event } from '../src/protocol.js';
import { type Wire, wireSource } from '../src/wire.js';

const deaf: Wire = { send: () => {}, listen: () => () => {} };
const disposed = () => {
  const a = agent();
  a.dispose();
  return a;
};
const closed = () => {
  const source = wireSource(deaf);
  source.close();
  return source;
};

// A panel outlives the page it watches and the other way round, and neither can ask the other
// first, so what reaches an ended source is dropped, not refused.
holdsEnded('a disposed agent', {
  members: () => Object.keys(disposed()).sort(),
  make: disposed,
  quiet: {
    subscribe: (a) => a.subscribe(() => {}),
    send: (a) => a.send({ kind: 'hold', on: true }),
    dispose: (a) => a.dispose(),
  },
});

holdsEnded('a closed wire source', {
  members: () => Object.keys(closed()).sort(),
  make: closed,
  quiet: {
    subscribe: (s) => s.subscribe(() => {}),
    send: (s) => s.send({ kind: 'hold', on: true }),
    refresh: (s) => s.refresh(),
    close: (s) => s.close(),
  },
});

describe('an ended source', () => {
  it('tells a new subscriber nothing, and holds no mix', () => {
    const m = mix<unknown, { x: number }>(kit<{ x: number }>({ x: sum() }), { name: 'left' });
    m.sync(0);
    const heard: Event[] = [];
    for (const source of [disposed(), closed()]) {
      source.subscribe((e) => heard.push(e));
      source.send({ kind: 'hold', on: true });
    }
    m.sync(50);
    expect(m.now).toBe(50);
    expect(heard).toEqual([]);
  });
});
