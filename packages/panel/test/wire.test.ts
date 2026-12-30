// @vitest-environment happy-dom
import { kit, mix, patch, sum } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { messages, thrownLater } from '../../../test/later.js';
import { agent } from '../src/agent.js';
import type { Event } from '../src/protocol.js';
import { Samples } from '../src/store.js';
import { decode, encode, serve, type Wire, wireSource } from '../src/wire.js';

/** Two wire ends joined in memory, each delivering what the other sends. */
function joined(): [Wire, Wire] {
  const ends = [new Set<(t: string) => void>(), new Set<(t: string) => void>()];
  const end = (i: 0 | 1): Wire => ({
    send: (text) => {
      for (const fn of [...(ends[1 - i] as Set<(t: string) => void>)]) fn(text);
    },
    listen(fn) {
      (ends[i] as Set<(t: string) => void>).add(fn);
      return () => (ends[i] as Set<(t: string) => void>).delete(fn);
    },
  });
  return [end(0), end(1)];
}

describe('the wire', () => {
  it('keeps NaN and the infinities across JSON', () => {
    const v = { a: Number.NaN, b: [Number.POSITIVE_INFINITY, -Infinity, 1], c: { $n: 'x', d: 2 } };
    expect(decode(encode(v))).toEqual(v);
  });

  it('carries the agent across: the state on subscribing, and commands back', () => {
    const m = mix<unknown, { x: number }>(kit<{ x: number }>({ x: sum() }), { name: 'wired' });
    m.sync(0);
    const [page, panel] = joined();
    const a = agent();
    const stop = serve(a, page);
    const source = wireSource(panel);
    const events: Event[] = [];
    source.subscribe((e) => events.push(e));
    const mixes = events.find((e) => e.kind === 'mixes');
    const id =
      mixes?.kind === 'mixes' ? mixes.mixes.find((x) => x.name === 'wired')?.id : undefined;
    expect(id).toBeDefined();
    source.send({ kind: 'mix', id: id as number });
    source.send({ kind: 'hold', on: true });
    const hold = [...events].reverse().find((e) => e.kind === 'hold');
    expect(hold?.kind === 'hold' && hold.hold.state).toBe('held');
    expect(hold?.kind === 'hold' && Number.isNaN(hold.hold.rate)).toBe(false);
    events.length = 0;
    source.refresh();
    expect(events.slice(0, 2).map((e) => e.kind)).toEqual(['renewed', 'mixes']);
    // Not part of the state: a later subscriber's connection was not renewed.
    const later: Event[] = [];
    source.subscribe((e) => later.push(e));
    expect(later.some((e) => e.kind === 'renewed')).toBe(false);
    stop();
    a.dispose();
    source.close();
  });
});

it('preserves literal marker records and dollar-prefixed keys', () => {
  const value = [{ $n: 'NaN' }, { $n: '123' }, { $$n: { $n: 'Infinity' } }, Infinity];
  expect(decode(encode(value))).toEqual(value);
});

it('ignores non-object envelopes on both ends', () => {
  const [page, panel] = joined();
  const source = wireSource(panel);
  const a = agent();
  const stop = serve(a, page);
  try {
    for (const text of ['null', 'true', '123', '"event"']) {
      expect(() => page.send(text)).not.toThrow();
      expect(() => panel.send(text)).not.toThrow();
    }
  } finally {
    stop();
    a.dispose();
    source.close();
  }
});

it('starts every wire subscriber with the current state, then resets samples on refresh', () => {
  const [page, panel] = joined();
  const a = agent();
  const stop = serve(a, page);
  const source = wireSource(panel);
  const initial: Event[] = [];
  const next: Event[] = [];
  try {
    source.subscribe((e) => initial.push(e));
    source.subscribe((e) => next.push(e));
    expect(next).toHaveLength(initial.length);
    expect(next).toEqual(expect.arrayContaining(initial));
    next.length = 0;
    source.refresh();
    expect(next).toContainEqual({ kind: 'samples', reset: true, samples: [] });
  } finally {
    source.close();
    stop();
    a.dispose();
  }
});

it('sends a later subscriber the samples plotted so far, as a seek back left them', () => {
  const m = mix<unknown, { x: number }>(kit<{ x: number }>({ x: sum() }), {
    name: 'plotted',
    history: { ms: 10_000, tape },
  });
  m.cue({
    patch: patch<unknown, { x: number }>(1000, (p) => ({ x: p }), { writes: ['x'] }),
    subjects: ['s'],
  });
  const [near, far] = joined();
  const page = agent();
  const stop = serve(page, near);
  const source = wireSource(far);
  /** The times a panel hearing `events` plots, by the rules `Panel` keeps its samples by. */
  const times = (events: Event[]) => {
    const kept = new Samples();
    let pick = '';
    for (const e of events) {
      if (e.kind === 'picked' && pick !== `${e.mix} ${e.subject}`) {
        pick = `${e.mix} ${e.subject}`;
        kept.reset();
      }
      if (e.kind !== 'samples') continue;
      if (e.reset) kept.reset();
      for (const s of e.samples) kept.push(s);
    }
    return kept.all().map((s) => s.now);
  };
  const listen = () => {
    const events: Event[] = [];
    source.subscribe((e) => events.push(e));
    return events;
  };
  try {
    const first = listen();
    const mixes = first.find((e) => e.kind === 'mixes');
    const id = mixes?.kind === 'mixes' ? mixes.mixes.find((x) => x.name === 'plotted')?.id : 0;
    source.send({ kind: 'mix', id: id as number });
    const listed = [...first].reverse().find((e) => e.kind === 'subjects');
    const subject = listed?.kind === 'subjects' ? listed.subjects[0]?.id : 0;
    source.send({ kind: 'subject', id: subject as number });
    const play = (...ts: number[]) => {
      for (const t of ts) {
        m.sync(t);
        m.probe('s');
      }
    };
    play(0, 100, 200, 300, 400);
    expect(times(first)).toEqual([0, 100, 200, 300]);
    expect(times(listen())).toEqual([0, 100, 200, 300]);
    m.seek(150);
    play(450);
    m.sync(500);
    expect(times(first)).toEqual([0, 100, 200]);
    expect(times(listen())).toEqual([0, 100, 200]);
    source.send({ kind: 'subject', id: null });
    expect(times(listen())).toEqual([]);
  } finally {
    source.close();
    stop();
    page.dispose();
    m.close();
  }
});

it('replays no subjects of a deselected mix to a later subscriber', () => {
  const m = mix<unknown, { x: number }>(kit<{ x: number }>({ x: sum() }), { name: 'deselected' });
  m.cue({
    patch: patch<unknown, { x: number }>(100, () => ({ x: 1 }), { writes: ['x'] }),
    subjects: ['s'],
  });
  const [near, far] = joined();
  const page = agent();
  const stop = serve(page, near);
  const source = wireSource(far);
  const last = <K extends Event['kind']>(events: Event[], kind: K) =>
    [...events].reverse().find((e) => e.kind === kind) as Extract<Event, { kind: K }>;
  try {
    const first: Event[] = [];
    source.subscribe((e) => first.push(e));
    const id = last(first, 'mixes').mixes.find((x) => x.name === 'deselected')?.id as number;
    source.send({ kind: 'mix', id });
    expect(last(first, 'subjects').subjects).toHaveLength(1);
    source.send({ kind: 'mix', id: null });
    const second: Event[] = [];
    source.subscribe((e) => second.push(e));
    expect(last(second, 'subjects').subjects).toEqual([]);
    expect(last(second, 'voices').voices).toEqual([]);
    expect(last(second, 'marks').marks).toEqual([]);
  } finally {
    source.close();
    stop();
    page.dispose();
    m.close();
  }
});

it('does not send requests from a closed source', () => {
  const sent: string[] = [];
  const source = wireSource({ listen: () => () => {}, send: (text) => sent.push(text) });
  source.close();
  source.subscribe(() => {})();
  source.refresh();
  source.send({ kind: 'hold', on: true });
  expect(sent).toEqual([]);
});

it('releases the old subscription when refresh reenters its synchronous snapshot', () => {
  const [page, panel] = joined();
  const source = wireSource(panel);
  const subscribers = new Set<(event: Event) => void>();
  let refresh = true;
  source.subscribe(() => {
    if (refresh) {
      refresh = false;
      source.refresh();
    }
  });
  const stop = serve(
    {
      send() {},
      subscribe(fn) {
        subscribers.add(fn);
        fn({ kind: 'mixes', mixes: [] });
        return () => subscribers.delete(fn);
      },
    },
    page,
  );
  try {
    expect(subscribers.size).toBe(1);
  } finally {
    stop();
    source.close();
  }
  expect(subscribers.size).toBe(0);
});

it('releases the wire listener when the first snapshot send fails', () => {
  const a = agent();
  const listeners = new Set<(text: string) => void>();
  try {
    expect(() =>
      serve(a, {
        send() {
          throw new Error('disconnected');
        },
        listen(fn) {
          listeners.add(fn);
          return () => listeners.delete(fn);
        },
      }),
    ).toThrow('disconnected');
    expect(listeners.size).toBe(0);
    expect(() => a.send({ kind: 'circles', on: true })).not.toThrow();
  } finally {
    a.dispose();
  }
});

it('finishes a broadcast before delivering synchronous replies', () => {
  const [page, panel] = joined();
  const a = agent();
  const stop = serve(a, page);
  const source = wireSource(panel);
  const seen: boolean[] = [];
  try {
    source.subscribe((e) => {
      if (e.kind === 'circles' && e.on) source.send({ kind: 'circles', on: false });
    });
    source.subscribe((e) => {
      if (e.kind === 'circles') seen.push(e.on);
    });
    seen.length = 0;
    source.send({ kind: 'circles', on: true });
    expect(seen).toEqual([true, false]);
  } finally {
    source.close();
    stop();
    a.dispose();
  }
});

it('finishes replaying cached events before delivering a newer response', () => {
  const [page, panel] = joined();
  const a = agent();
  const stop = serve(a, page);
  const source = wireSource(panel);
  const seen: boolean[] = [];
  try {
    source.subscribe(() => {});
    source.subscribe((e) => {
      if (e.kind === 'mixes') source.send({ kind: 'circles', on: true });
      if (e.kind === 'circles') seen.push(e.on);
    });
    expect(seen).toEqual([false, true]);
  } finally {
    source.close();
    stop();
    a.dispose();
  }
});

it('keeps a new registration when old cleanup is called again', () => {
  const [page, panel] = joined();
  const source = wireSource(panel);
  const seen: Event[] = [];
  const listen = (e: Event) => seen.push(e);
  const off = source.subscribe(listen);
  off();
  source.subscribe(listen);
  off();
  page.send(encode({ e: { kind: 'circles', on: true } }));
  expect(seen).toEqual([{ kind: 'circles', on: true }]);
  source.close();
});

it('tells every subscriber what a command raised, past one that throws', () => {
  const [page, panel] = joined();
  const m = mix<unknown, { x: number }>(kit<{ x: number }>({ x: sum() }), { name: 'wire-throws' });
  m.sync(0);
  const a = agent();
  const stop = serve(a, page);
  const source = wireSource(panel);
  try {
    let id = 0;
    source.subscribe((e) => {
      if (e.kind === 'mixes') id = e.mixes.find((x) => x.name === 'wire-throws')?.id ?? 0;
      if (e.kind !== 'circles' || !e.on) return;
      source.send({ kind: 'hold', on: true });
      throw new Error('listener');
    });
    const heard: string[] = [];
    source.subscribe((e) => {
      if (e.kind === 'circles') heard.push(`circles ${e.on}`);
      if (e.kind === 'hold') heard.push(e.hold.state);
    });
    source.send({ kind: 'mix', id });
    heard.length = 0;
    const errors = thrownLater(() => source.send({ kind: 'circles', on: true }));
    expect(heard).toEqual(['circles true', 'held']);
    expect(messages(errors)).toEqual(['listener']);
  } finally {
    source.close();
    stop();
    a.dispose();
    m.close();
  }
});

it('throws a subscriber its own error from the state it opens with, and drops it', () => {
  const [page, panel] = joined();
  const a = agent();
  const stop = serve(a, page);
  const source = wireSource(panel);
  const throwing = () => {
    let calls = 0;
    const fn = () => {
      calls++;
      throw new Error('opening');
    };
    expect(() => source.subscribe(fn)).toThrow('opening');
    return () => calls;
  };
  try {
    const first = throwing();
    source.subscribe(() => {});
    const second = throwing();
    source.send({ kind: 'circles', on: true });
    expect([first(), second()]).toEqual([1, 1]);
  } finally {
    source.close();
    stop();
    a.dispose();
  }
});

it('keeps two subscriptions of one handler apart', () => {
  const [page, panel] = joined();
  const a = agent();
  const stop = serve(a, page);
  const source = wireSource(panel);
  try {
    let circles = 0;
    const handler = (e: Event) => {
      if (e.kind === 'circles') circles++;
    };
    const off = source.subscribe(handler);
    source.subscribe(handler);
    expect(circles).toBe(2);
    off();
    source.send({ kind: 'circles', on: true });
    expect(circles).toBe(3);
  } finally {
    source.close();
    stop();
    a.dispose();
  }
});

it('answers the next refresh after one whose snapshot could not be sent', () => {
  const [page, panel] = joined();
  let down = false;
  const flaky: Wire = {
    send(text) {
      if (down) throw new Error('disconnected');
      page.send(text);
    },
    listen: page.listen,
  };
  const subscribers = new Set<(event: Event) => void>();
  const sent: string[] = [];
  const stop = serve(
    {
      send: (c) => sent.push(c.kind),
      subscribe(fn) {
        subscribers.add(fn);
        fn({ kind: 'mixes', mixes: [] });
        return () => subscribers.delete(fn);
      },
    },
    flaky,
  );
  const source = wireSource(panel);
  const heard: Event[] = [];
  try {
    source.subscribe((e) => heard.push(e));
    down = true;
    for (let i = 0; i < 3; i++) expect(() => source.refresh()).toThrow('disconnected');
    down = false;
    expect(subscribers.size).toBe(0);
    source.send({ kind: 'circles', on: true });
    expect(sent).toEqual(['circles']);
    heard.length = 0;
    source.refresh();
    expect(heard).toEqual([{ kind: 'renewed' }, { kind: 'mixes', mixes: [] }]);
    down = true;
    expect(() => source.refresh()).toThrow('disconnected');
  } finally {
    source.close();
    stop();
  }
  expect(subscribers.size).toBe(0);
});

/** A `wireSource` fed `events` by hand, and what a subscriber that comes after them is sent. */
function replayed(events: Event[]): Event[] {
  const [page, panel] = joined();
  const source = wireSource(panel);
  source.subscribe(() => {});
  for (const e of events) page.send(encode({ e }));
  const heard: Event[] = [];
  source.subscribe((e) => heard.push(e));
  source.close();
  return heard;
}

it('replays nothing of the mix before once another is picked, and all of one whose subject changed', () => {
  const free = { state: 'free', rate: 1, now: 0, reach: 0 } as const;
  const shared: Event[] = [
    { kind: 'mixes', mixes: [] },
    { kind: 'arming', on: true },
    { kind: 'circles', on: true },
  ];
  const own: Event[] = [
    { kind: 'subjects', subjects: [{ id: 1, label: 'a' }] },
    { kind: 'voices', voices: [] },
    { kind: 'marks', marks: [] },
    { kind: 'hold', hold: free },
  ];
  const pick = (mix: number, subject: number | null): Event => ({ kind: 'picked', mix, subject });
  const kinds = (events: Event[]) => events.map((e) => e.kind).filter((k) => k !== 'samples');
  const before = [...shared, pick(1, null), ...own];
  expect(kinds(replayed([...before, pick(2, null)])).sort()).toEqual([
    'arming',
    'circles',
    'mixes',
    'picked',
  ]);
  expect(kinds(replayed([...before, pick(1, 1)]))).toEqual(kinds(before));
});

it('replays the samples of a source that sends no pick', () => {
  const sample = { now: 5, values: { x: 1 }, weights: {}, read: false };
  const sent: Event = { kind: 'samples', samples: [sample], reset: true };
  expect(replayed([sent])).toEqual([sent]);
  expect(replayed([{ kind: 'mixes', mixes: [] }])).toEqual([{ kind: 'mixes', mixes: [] }]);
});

describe('a subscriber that throws from the state it is first sent', () => {
  /** A subscriber that throws `name` from every event, and how many it heard. */
  const throwing = (name: string) => {
    const fn = () => {
      fn.calls++;
      throw new Error(name);
    };
    fn.calls = 0;
    return fn;
  };

  /** Wire ends joined as `joined` does, holding what each sends until `flush`. */
  function delayed() {
    const [page, panel] = joined();
    const held: (() => void)[] = [];
    const later = (end: Wire): Wire => ({
      send: (text) => held.push(() => end.send(text)),
      listen: end.listen,
    });
    const flush = () => {
      for (let next = held.shift(); next !== undefined; next = held.shift()) next();
    };
    return { page: later(page), panel: later(panel), flush };
  }

  it('is let go when the wire answers after `subscribe` returned', () => {
    const { page, panel, flush } = delayed();
    const a = agent();
    const stop = serve(a, page);
    const source = wireSource(panel);
    try {
      flush();
      const bad = throwing('opening');
      source.subscribe(bad);
      const heard: Event[] = [];
      source.subscribe((e) => heard.push(e));
      expect(messages(thrownLater(flush))).toEqual(['opening']);
      expect(heard.length).toBeGreaterThan(1);
      source.send({ kind: 'circles', on: true });
      flush();
      expect(bad.calls).toBe(1);
      expect(heard.at(-1)).toEqual({ kind: 'circles', on: true });
    } finally {
      source.close();
      stop();
      a.dispose();
    }
  });

  it('still refuses opening state after an older update arrives in flight', () => {
    const { page, panel, flush } = delayed();
    const a = agent();
    const stop = serve(a, page);
    const source = wireSource(panel);
    const heard: Event['kind'][] = [];
    try {
      flush();
      a.send({ kind: 'circles', on: true });
      source.subscribe((e) => {
        heard.push(e.kind);
        if (e.kind === 'mixes') throw new Error('opening after traffic');
      });
      expect(messages(thrownLater(flush))).toEqual(['opening after traffic']);
      expect(heard.slice(-2)).toEqual(['circles', 'mixes']);
    } finally {
      source.close();
      stop();
      a.dispose();
    }
  });

  it('is kept once that state is behind it, through a refresh too', () => {
    const { page, panel, flush } = delayed();
    const a = agent();
    const stop = serve(a, page);
    const source = wireSource(panel);
    try {
      let bad = false;
      let calls = 0;
      source.subscribe(() => {
        calls++;
        if (bad) throw new Error('late');
      });
      flush();
      bad = true;
      calls = 0;
      const refreshed = () => {
        source.refresh();
        flush();
      };
      const errors = messages(thrownLater(refreshed));
      expect(calls).toBeGreaterThan(1);
      expect(errors).toHaveLength(calls);
    } finally {
      source.close();
      stop();
      a.dispose();
    }
  });

  it('is let go when its subscribe was made from inside another event', () => {
    const [page, panel] = joined();
    const a = agent();
    const stop = serve(a, page);
    const source = wireSource(panel);
    const bad = throwing('nested');
    try {
      let nested = false;
      source.subscribe((e) => {
        if (e.kind !== 'circles' || !e.on || nested) return;
        nested = true;
        source.subscribe(bad);
      });
      const errors = thrownLater(() => source.send({ kind: 'circles', on: true }));
      expect(messages(errors)).toEqual(['nested']);
      source.send({ kind: 'circles', on: false });
      expect(bad.calls).toBe(1);
    } finally {
      source.close();
      stop();
      a.dispose();
    }
  });

  it('is kept where an older page does not say what is state', () => {
    const { page, panel, flush } = delayed();
    const source = wireSource(panel);
    const bad = throwing('old');
    try {
      source.subscribe(bad);
      page.send(encode({ e: { kind: 'mixes', mixes: [] } }));
      page.send(encode({ e: { kind: 'circles', on: true } }));
      expect(messages(thrownLater(flush))).toEqual(['old', 'old']);
    } finally {
      source.close();
    }
  });
});

it.each([
  [7, 1],
  [8, Number.NaN],
  [null, Number.NaN],
])('replays only the voice weights that belong to the new subject %s', (subject, weight) => {
  const [page, panel] = joined();
  const source = wireSource(panel);
  const off = source.subscribe(() => {});
  try {
    const send = (e: Event) => page.send(encode({ e }));
    send({ kind: 'picked', mix: 1, subject: 7 });
    send({
      kind: 'voices',
      voices: [
        { id: 1, name: 'fade', tags: [], track: null, state: 'live', weight: 1, bounded: false },
      ],
    });
    send({ kind: 'picked', mix: 1, subject });
    const events: Event[] = [];
    const unsubscribe = source.subscribe((e) => events.push(e));
    expect(events.find((e) => e.kind === 'voices')?.voices).toMatchObject([{ id: 1, weight }]);
    unsubscribe();
  } finally {
    off();
    source.close();
  }
});

it('preserves signed zero in nested sample values', () => {
  expect(decode(encode({ values: { x: -0, y: 0 } }))).toEqual({ values: { x: -0, y: 0 } });
});

it('releases a buffered wire listener when its first hello cannot be answered', () => {
  const a = agent();
  const listeners = new Set<(text: string) => void>();
  const wire: Wire = {
    send() {
      throw new Error('disconnected');
    },
    listen(fn) {
      listeners.add(fn);
      fn(encode({ hello: true }));
      return () => listeners.delete(fn);
    },
  };
  try {
    expect(() => serve(a, wire)).toThrow('disconnected');
    expect(listeners.size).toBe(0);
  } finally {
    a.dispose();
  }
});
it('flags an agent snapshot queued behind the event that requested it', () => {
  const [page, panel] = joined();
  const a = agent();
  const stop = serve(a, page);
  const source = wireSource(panel);
  let calls = 0;
  try {
    a.subscribe((e) => {
      if (e.kind === 'circles' && e.on)
        source.subscribe(() => {
          calls++;
          throw new Error('deferred opening');
        });
    });
    expect(messages(thrownLater(() => a.send({ kind: 'circles', on: true })))).toEqual([
      'deferred opening',
    ]);
    a.send({ kind: 'circles', on: false });
    expect(calls).toBe(1);
  } finally {
    source.close();
    stop();
    a.dispose();
  }
});
