// @vitest-environment happy-dom

import { kit, mix, patch, sum, transport, watched } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { messages, thrownLater } from '../../../test/later.js';
import { agent } from '../src/agent.js';
import type { Event } from '../src/protocol.js';

const K = kit<{ x: number }>({ x: sum() });

let frames: (() => void)[] = [];
beforeEach(() => {
  frames = [];
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => frames.push(fn));
  vi.stubGlobal('cancelAnimationFrame', () => {});
});
const disposers: (() => void)[] = [];
afterEach(() => {
  for (const d of disposers.splice(0)) d();
  vi.unstubAllGlobals();
});

function made(name: string) {
  const m = mix<unknown, { x: number }>(K, { name });
  disposers.push(() => m.close());
  m.sync(0);
  return m;
}

function setup(opts: Parameters<typeof agent>[0] = {}) {
  const a = agent(opts);
  disposers.push(() => a.dispose());
  const events: Event[] = [];
  a.subscribe((e) => events.push(e));
  const last = <K extends Event['kind']>(kind: K) =>
    [...events].reverse().find((e) => e.kind === kind) as Extract<Event, { kind: K }> | undefined;
  const idOf = (name: string) => last('mixes')?.mixes.find((x) => x.name === name)?.id as number;
  const holdOn = (name: string) => {
    a.send({ kind: 'mix', id: idOf(name) });
    a.send({ kind: 'hold', on: true });
    expect(last('hold')?.hold.state).toBe('held');
  };
  return { a, events, last, idOf, holdOn };
}
const heldOn = (id: number) =>
  watched()
    .entries()
    .find((e) => e.id === id)?.held;
const settle = () => Promise.resolve();

it('takes a hold back at its rate when its mix is made again before the next frame', async () => {
  made('other');
  const old = made('again');
  const { a, last, idOf, holdOn } = setup();
  holdOn('again');
  a.send({ kind: 'rate', rate: 0.5 });
  old.close();
  made('again');
  await settle();
  expect(last('picked')?.mix).toBe(idOf('again'));
  expect(last('hold')?.hold).toMatchObject({ state: 'held', rate: 0.5 });
});

it('takes a hold back though the circles of the mix made again cannot be drawn', () => {
  const ringed = () => {
    const m = made('ringed');
    m.plot([{}], new Float64Array([0, 0]));
    m.cue({
      patch: patch<unknown, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
      weight: () => 1,
      within: { x: 0, y: 0, r: 5 },
    });
    return m;
  };
  const old = ringed();
  let bad = false;
  const { a, last, idOf, holdOn } = setup({
    screen: (x, y) => {
      if (bad) throw new Error('screen');
      return { x, y };
    },
  });
  holdOn('ringed');
  a.send({ kind: 'rate', rate: 0.5 });
  a.send({ kind: 'circles', on: true });
  const adopting: (() => void)[] = [];
  vi.stubGlobal('queueMicrotask', (fn: () => void) => adopting.push(fn));
  old.close();
  ringed();
  bad = true;
  const errors = thrownLater(() => {
    for (const fn of adopting) fn();
  });
  expect(messages(errors)).toEqual(['screen']);
  expect(last('picked')?.mix).toBe(idOf('ringed'));
  expect(last('hold')?.hold).toMatchObject({ state: 'held', rate: 0.5 });
});

it('stays on a mix picked while the hold waited for the old one to be made again', async () => {
  made('picked-instead');
  const old = made('rebuilt');
  const { a, last, idOf, holdOn } = setup();
  holdOn('rebuilt');
  old.close();
  a.send({ kind: 'mix', id: idOf('picked-instead') });
  made('rebuilt');
  await settle();
  expect(last('picked')?.mix).toBe(idOf('picked-instead'));
  expect(heldOn(idOf('rebuilt'))).toBe(false);
});

it('does not take back a hold let go of while it waited for its mix to be made again', async () => {
  made('beside');
  const old = made('let-go');
  const { a, last, idOf, holdOn } = setup();
  holdOn('let-go');
  a.subscribe((e) => {
    if (e.kind === 'picked' && e.mix === null) a.send({ kind: 'hold', on: false });
  });
  old.close();
  made('let-go');
  await settle();
  expect(last('hold')?.hold.state).toBe('free');
  expect(heldOn(idOf('let-go'))).toBe(false);
});

it('lets go of a hold the app turned off as taking it woke the mix', () => {
  made('sleeping');
  const m = made('woken');
  const { a, last, idOf } = setup();
  a.send({ kind: 'mix', id: idOf('woken') });
  const off = m.onWake(() => a.send({ kind: 'hold', on: false }));
  a.send({ kind: 'hold', on: true });
  off();
  expect(heldOn(idOf('woken'))).toBe(false);
  expect(last('hold')?.hold.state).toBe('free');
});

it('watches nothing when freeing the old hold disposes the agent in a mix switch', () => {
  const old = made('switch-from');
  const next = made('switch-to');
  const { a, idOf, holdOn } = setup();
  holdOn('switch-from');
  const off = old.onWake(() => a.dispose());
  a.send({ kind: 'mix', id: idOf('switch-to') });
  off();
  for (const m of [old, next]) expect(m.probe).toBe(Object.getPrototypeOf(m).probe);
});

it('keeps the mix the app picks as freeing the old hold wakes it in a mix switch', () => {
  const old = made('nested-from');
  const next = made('nested-to');
  const chosen = made('nested-chosen');
  const { a, last, idOf, holdOn } = setup();
  holdOn('nested-from');
  const off = old.onWake(() => a.send({ kind: 'mix', id: idOf('nested-chosen') }));
  a.send({ kind: 'mix', id: idOf('nested-to') });
  off();
  expect(last('picked')?.mix).toBe(idOf('nested-chosen'));
  expect(next.probe).toBe(Object.getPrototypeOf(next).probe);
  a.dispose();
  expect(chosen.probe).toBe(Object.getPrototypeOf(chosen).probe);
});

it('picks nothing and frees the clock when the mix left on it cannot be labeled', () => {
  const show = transport();
  const gone = mix<unknown, { x: number }>(K, { transport: show, name: 'label-gone' });
  let fail = true;
  const left = mix<unknown, { x: number }>(K, {
    transport: show,
    name: 'label-left',
    labelOf: () => {
      if (fail) throw new Error('no label');
      return 'subject';
    },
  });
  disposers.push(() => left.close());
  left.cue({
    patch: patch<unknown, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    subjects: [{}],
  });
  show.sync(0);
  const { a, last, idOf, holdOn } = setup();
  holdOn('label-gone');
  const id = idOf('label-left');
  // The registry throws a listener's error in a microtask of its own.
  const later: (() => void)[] = [];
  vi.stubGlobal('queueMicrotask', (fn: () => void) => later.push(fn));
  gone.close();
  expect(() => later[0]?.()).toThrow('no label');
  expect(last('picked')?.mix).toBeNull();
  expect(heldOn(id)).toBe(false);
  fail = false;
  a.send({ kind: 'mix', id });
  expect(last('picked')?.mix).toBe(id);
  expect(last('subjects')?.subjects[0]?.label).toBe('subject');
});

/** A mix named `name` on `show`, with a voice, and closed after the test. */
function on(show: ReturnType<typeof transport>, name: string) {
  const m = mix<unknown, { x: number }>(K, { transport: show, name });
  disposers.push(() => m.close());
  m.cue({ patch: patch<unknown, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }) });
  return m;
}

it('frees a hold whose mix was dropped from its transport before the next command or tick', () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
  try {
    const show = transport({ history: { ms: 1000 } });
    const gone = on(show, 'dropped');
    const staying = on(show, 'staying');
    show.sync(0);
    show.sync(100);
    const { a, last, idOf, holdOn } = setup();
    holdOn('dropped');
    show.drop(gone);
    a.send({ kind: 'step', ms: 50 });
    expect(show.now).toBe(100);
    expect(last('hold')?.hold.state).toBe('free');
    expect(heldOn(idOf('staying'))).toBe(false);
    holdOn('staying');
    show.drop(staying);
    vi.advanceTimersByTime(500);
    expect(last('hold')?.hold.state).toBe('free');
    expect(heldOn(idOf('staying'))).toBe(false);
  } finally {
    vi.useRealTimers();
  }
});

it('frees a hold being taken when the app selects a mix off its clock and comes back', () => {
  const show = transport();
  const m = on(show, 'left-and-back');
  on(show, 'on-its-clock');
  made('off-its-clock');
  show.sync(0);
  const { a, last, idOf } = setup();
  const select = (name: string) => a.send({ kind: 'mix', id: idOf(name) });
  for (const [by, state] of [
    ['off-its-clock', 'free'],
    ['on-its-clock', 'held'],
  ] as const) {
    select('left-and-back');
    const off = m.onWake(() => {
      select(by);
      select('left-and-back');
    });
    a.send({ kind: 'hold', on: true });
    off();
    expect(last('picked')?.mix).toBe(idOf('left-and-back'));
    expect(last('hold')?.hold.state).toBe(state);
    expect(heldOn(idOf('left-and-back'))).toBe(state === 'held');
  }
});

it('passes a hold to a mix left on its clock when the one asked for closes as it is taken', () => {
  const show = transport();
  const closing = on(show, 'closes-as-held');
  on(show, 'sibling');
  made('unrelated');
  show.sync(0);
  const { a, last, idOf } = setup();
  a.send({ kind: 'mix', id: idOf('closes-as-held') });
  const off = closing.onWake(() => closing.close());
  a.send({ kind: 'hold', on: true });
  off();
  expect(last('picked')?.mix).toBe(idOf('sibling'));
  expect(last('hold')?.hold.state).toBe('held');
  show.sync(100);
  expect(show.now).toBe(0);
});

it('lists the subjects the app cues as a mix switch frees the old clock', () => {
  const old = made('cues-on-free');
  const next = made('cued-on-free');
  const { a, last, idOf, holdOn } = setup();
  holdOn('cues-on-free');
  const off = old.onWake(() => {
    next.cue({
      patch: patch<unknown, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
      subjects: [{ name: 'late' }],
    });
  });
  a.send({ kind: 'mix', id: idOf('cued-on-free') });
  off();
  expect(last('subjects')?.subjects.map((s) => s.label)).toContain('late');
});

it('holds the new mix when the app asks for a hold as a mix switch frees the old clock', () => {
  const old = made('asks-from');
  const next = made('asks-to');
  const { a, last, idOf, holdOn } = setup();
  holdOn('asks-from');
  const off = old.onWake(() => {
    off();
    a.send({ kind: 'hold', on: true });
  });
  a.send({ kind: 'mix', id: idOf('asks-to') });
  expect(last('picked')?.mix).toBe(idOf('asks-to'));
  expect(last('hold')?.hold.state).toBe('held');
  expect([heldOn(idOf('asks-from')), heldOn(idOf('asks-to'))]).toEqual([false, true]);
  a.send({ kind: 'step', ms: 50 });
  expect([old.now, next.now]).toEqual([0, 50]);
});

it.each(['dispose', 'hold off', 'mix switch'] as const)(
  'frees the clock once the read is done when a patch the panel reads asks for a %s',
  async (how) => {
    let ask: (() => void) | null = null;
    const m = mix<unknown, { x: number }>(K, { name: 'asks-in-read' });
    disposers.push(() => m.close());
    m.cue({
      patch: patch<unknown, { x: number }>(
        100_000,
        () => {
          const now = ask;
          ask = null;
          now?.();
          return { x: 1 };
        },
        { writes: ['x'] },
      ),
      subjects: ['s'],
    });
    m.sync(0);
    made('asked-in-read');
    const { a, last, idOf, holdOn } = setup();
    holdOn('asks-in-read');
    a.send({ kind: 'subject', id: last('subjects')?.subjects[0]?.id as number });
    let threw: unknown;
    const wrong: string[] = [];
    ask = () => {
      try {
        if (how === 'dispose') a.dispose();
        else if (how === 'hold off') a.send({ kind: 'hold', on: false });
        else a.send({ kind: 'mix', id: idOf('asked-in-read') });
      } catch (err) {
        threw = err;
      }
    };
    const id = idOf('asks-in-read');
    a.subscribe((e) => {
      if (how === 'hold off' && e.kind === 'hold' && e.hold.state === 'free' && heldOn(id))
        wrong.push('told free while held');
    });
    // The host reads another subject, so the panel reads the picked one for itself.
    m.probe('other');
    m.sync(16);
    expect(ask).toBeNull();
    expect(threw).toBeUndefined();
    await settle();
    expect(heldOn(id)).toBe(false);
    expect(wrong).toEqual([]);
    if (how !== 'dispose') expect(last('hold')?.hold.state).toBe('free');
    m.sync(32);
    m.sync(48);
    // Commands release after the read, within the sync. Immediate disposal retries on a microtask.
    expect(m.now).toBe(how === 'dispose' ? 16 : 32);
  },
);

it('disables the grid control when a legacy hold cannot write the mix grid', () => {
  const show = transport();
  const m = mix<unknown, { x: number }>(K, { transport: show, name: 'legacy-grid', grid: 40 });
  disposers.push(() => m.close());
  show.sync(0);
  const entry = watched()
    .entries()
    .find((e) => e.mix === m);
  if (entry === undefined) throw new Error('missing watched mix');
  const hold = entry.hold;
  vi.spyOn(entry, 'hold').mockImplementation(() => {
    const handle = hold();
    const legacy = {
      mixes: handle.mixes,
      get now() {
        return handle.now;
      },
      get reach() {
        return handle.reach;
      },
      get rate() {
        return handle.rate;
      },
      set rate(rate) {
        handle.rate = rate;
      },
      get grid() {
        return handle.grid ?? 0;
      },
      set grid(grid) {
        handle.grid = grid;
      },
      step: handle.step,
      seek: handle.seek,
      free: handle.free,
    };
    return legacy;
  });
  try {
    const { a, last, holdOn } = setup();
    holdOn('legacy-grid');
    expect(last('hold')?.hold).toMatchObject({ grid: 40, canSetGrid: false });
    a.send({ kind: 'grid', grid: 0 });
    expect(m.grid).toBe(40);
  } finally {
    vi.restoreAllMocks();
  }
});

it('delivers a dropped mix’s pending sample before a wake callback switches the plot', () => {
  const show = transport();
  const old = on(show, 'pending-frame');
  const sibling = on(show, 'waking-sibling');
  const next = made('new-plot');
  for (const [m, x] of [
    [old, 10],
    [next, 20],
  ] as const)
    m.cue({
      patch: patch<unknown, { x: number }>(1000, () => ({ x }), { writes: ['x'] }),
      subjects: ['shared'],
    });
  show.sync(0);
  next.sync(1);
  const { a, events, last, idOf, holdOn } = setup();
  const subject = () =>
    a.send({ kind: 'subject', id: last('subjects')?.subjects[0]?.id as number });
  holdOn('pending-frame');
  subject();
  const shared = last('picked')?.subject as number;
  old.probe('shared');
  show.drop(old);
  const nextId = idOf('new-plot');
  const off = sibling.onWake(() => {
    a.send({ kind: 'mix', id: nextId });
    a.send({ kind: 'subject', id: shared });
  });
  events.length = 0;
  show.sync(16);
  off();
  const switchAt = events.findIndex((e) => e.kind === 'picked' && e.mix === nextId);
  const sampleAt = events.findIndex(
    (e) => e.kind === 'samples' && !e.reset && e.samples.length > 0,
  );
  expect(sampleAt).toBeGreaterThanOrEqual(0);
  expect(events[sampleAt]).toMatchObject({ samples: [{ values: { x: 11 } }] });
  expect(switchAt).toBeGreaterThan(sampleAt);
});

it('retries freeing a clock when an unlisted member is being read', async () => {
  const show = transport();
  const listed = on(show, 'listed');
  const hidden = mix<string, { x: number }>(K, { transport: show, listed: false });
  disposers.push(() => hidden.close());
  let release = () => {};
  hidden.cue({
    patch: patch<string, { x: number }>(
      1000,
      () => {
        release();
        return { x: 1 };
      },
      { writes: ['x'] },
    ),
    subjects: ['s'],
  });
  show.sync(0);
  const { a, holdOn } = setup();
  holdOn('listed');
  show.drop(listed);
  release = () => a.send({ kind: 'hold', on: false });
  expect(messages(thrownLater(() => hidden.probe('s')))).toEqual([]);
  await settle();
  show.sync(100);
  show.sync(200);
  expect(hidden.now).toBe(100);
});

it('keeps a subject picked on the sole replacement before its hold is restored', async () => {
  const old = made('again');
  const { a, last, holdOn } = setup();
  holdOn('again');
  old.close();
  const next = mix<string, { x: number }>(K, { name: 'again' });
  disposers.push(() => next.close());
  next.cue({
    patch: patch<string, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    subjects: ['replacement'],
  });
  const off = a.subscribe((event) => {
    if (event.kind === 'subjects' && event.subjects[0] !== undefined)
      a.send({ kind: 'subject', id: event.subjects[0].id });
  });
  off();
  const subject = last('picked')?.subject;
  expect(subject).toEqual(expect.any(Number));
  await settle();
  expect(last('hold')?.hold.state).toBe('held');
  expect(last('picked')?.subject).toBe(subject);
});

it.each([false, true])(
  'restores a hold to a mix rebuilt during close with an older namesake present: %s',
  async (namesake) => {
    const show = transport();
    const old = on(show, 'wake-rebuild');
    show.sync(0);
    const { a, last, idOf, holdOn } = setup();
    holdOn('wake-rebuild');
    a.send({ kind: 'rate', rate: 0.5 });
    const original = idOf('wake-rebuild');
    if (namesake) made('wake-rebuild');
    const off = show.onWake(() => {
      off();
      made('wake-rebuild');
    });
    old.close();
    await settle();
    const replacement = last('mixes')
      ?.mixes.filter((m) => m.name === 'wake-rebuild' && m.id !== original)
      .at(-1)?.id;
    expect(replacement).toBeDefined();
    expect(last('picked')?.mix).toBe(replacement);
    expect(last('hold')?.hold).toMatchObject({ state: 'held', rate: 0.5 });
  },
);
