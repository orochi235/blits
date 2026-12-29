// @vitest-environment happy-dom

import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { kit, mix, patch, sum } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { agent } from '../src/agent.js';
import { Ids } from '../src/ids.js';

import type { Event } from '../src/protocol.js';

// What the app's own code picks while the panel is reading through it.

const K = kit<{ x: number }>({ x: sum() });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
});
const disposers: (() => void)[] = [];
afterEach(() => {
  for (const d of disposers.splice(0)) d();
  vi.useRealTimers();
});

function made(
  name: string,
  subjects: string[],
  at: (s: string) => number = () => 1,
  labelOf: (s: string) => string = (s) => s,
) {
  const m = mix<string, { x: number }>(K, { name, labelOf });
  disposers.push(() => m.close());
  m.cue({
    patch: patch<string, { x: number }>(100_000, (_, s) => ({ x: at(s) }), { writes: ['x'] }),
    subjects,
  });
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
  const select = (name: string) =>
    a.send({ kind: 'mix', id: last('mixes')?.mixes.find((x) => x.name === name)?.id as number });
  const idOf = (label: string) =>
    last('subjects')?.subjects.find((s) => s.label === label)?.id as number;
  return { a, events, last, select, idOf };
}

it('lists the subjects of the mix a label picks as the list is refreshed', () => {
  let pick: (() => void) | null = null;
  const labelOf = (s: string) => {
    const now = pick;
    pick = null;
    now?.();
    return s;
  };
  made('labels', ['a'], undefined, labelOf);
  made('picked-by-label', ['b']);
  const { last, select } = setup();
  select('labels');
  pick = () => select('picked-by-label');
  vi.advanceTimersByTime(500);
  expect(pick).toBeNull();
  expect(last('subjects')?.subjects.map((s) => s.label)).toEqual(['b']);
});

it('plots nothing of the old subject once a patch the panel reads picks another', () => {
  let pick: (() => void) | null = null;
  const m = made('reads', ['one', 'two', 'other'], (s) => {
    const now = pick;
    pick = null;
    now?.();
    return s === 'one' ? 1 : 2;
  });
  const { a, events, last, idOf, select } = setup();
  select('reads');
  const [one, two] = [idOf('one'), idOf('two')];
  a.send({ kind: 'subject', id: one });
  m.probe('other');
  events.length = 0;
  pick = () => a.send({ kind: 'subject', id: two });
  m.sync(16);
  expect(pick).toBeNull();
  expect(last('picked')?.subject).toBe(two);
  expect(last('samples')).toEqual({ kind: 'samples', samples: [], reset: true });
  m.probe('other');
  m.sync(32);
  expect(last('samples')?.samples.map((s) => s.values.x)).toEqual([2]);
});

it('lets go of the outline of a row in the old mix, and keeps one the new mix lists too', () => {
  const lefts: Record<string, number> = { shared: 10, former: 20 };
  made('outlined', ['shared', 'former']);
  made('outlined-next', ['shared']);
  const { a, last, idOf, select } = setup({
    outline: (s) => new DOMRect(lefts[s as string], 0, 5, 5),
  });
  const box = () => document.querySelector<HTMLElement>('[data-blits-panel="outline"]');
  const hover = (label: string, viewer: string) =>
    a.send({ kind: 'outline', subject: idOf(label), viewer });
  select('outlined');
  hover('former', 'one');
  expect(box()?.style.left).toBe('20px');
  select('outlined-next');
  expect(box()).toBeNull();
  select('outlined');
  hover('shared', 'one');
  hover('former', 'two');
  expect(box()?.style.left).toBe('20px');
  select('outlined-next');
  expect(last('picked')?.subject).toBeNull();
  expect(box()?.style.left).toBe('10px');
});

it.each(['switch', 'poll', 'subscribe'])(
  'omits a subject removed while labeling for a %s',
  (read) => {
    made('other', ['other']);
    let during = () => {};
    const m = mix<string, { x: number }>(K, {
      name: 'fading',
      labelOf: (subject) => {
        during();
        return subject;
      },
    });
    disposers.push(() => m.close());
    const { a, last, select } = setup();
    if (read !== 'switch') select('fading');
    const voice = m.cue({
      patch: patch<string, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
      subjects: ['fading'],
    });
    during = () => voice.fade({ over: 0 });
    const opening: Event[] = [];
    if (read === 'switch') select('fading');
    else if (read === 'poll') vi.advanceTimersByTime(500);
    else a.subscribe((event) => opening.push(event))();
    const list =
      read === 'subscribe' ? opening.find((e) => e.kind === 'subjects') : last('subjects');
    expect(list?.subjects).toEqual([]);
  },
);

it('assigns no subject IDs after a label disposes the agent', () => {
  let during = () => {};
  const m = mix<string, { x: number }>(K, {
    labelOf: (subject) => {
      during();
      return subject;
    },
  });
  disposers.push(() => m.close());
  const { a } = setup();
  m.cue({
    patch: patch<string, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    subjects: ['first', 'later'],
  });
  const ids = vi.spyOn(Ids.prototype, 'of');
  during = () => a.dispose();
  try {
    vi.advanceTimersByTime(500);
    expect(ids).not.toHaveBeenCalled();
  } finally {
    ids.mockRestore();
  }
});

it('opens with the selected mix’s voices before switching from an opening label', () => {
  let during = () => {};
  made('opening', ['one'], undefined, (s) => {
    during();
    return s;
  });
  const two = made('replacement', ['two']);
  two.cue({ patch: patch<string, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }) });
  const { a, select } = setup();
  select('opening');
  during = () => {
    during = () => {};
    select('replacement');
  };
  const opening: Event[] = [];
  a.subscribe((e) => opening.push(e))();
  expect(opening.filter((e) => e.kind === 'voices').map((e) => e.voices.length)).toEqual([1, 2]);
});

it('finishes a poll before handling the selected mix closing from its label', () => {
  let during = () => {};
  const m = made('closing-label', ['one'], undefined, (subject) => {
    during();
    return subject;
  });
  made('left-open', ['two']);
  const { events, last, select } = setup();
  const left = last('mixes')?.mixes.find((e) => e.name === 'left-open')?.id;
  select('closing-label');
  const start = events.length;
  during = () => {
    during = () => {};
    m.close();
  };
  vi.advanceTimersByTime(500);
  expect(
    events
      .slice(start)
      .filter((e) => e.kind === 'picked')
      .map((e) => e.mix),
  ).toEqual([null, left]);
  expect(last('subjects')?.subjects.map((s) => s.label)).toEqual(['two']);
});

it('drops a retired row outline and falls back to the latest surviving hover', () => {
  const m = made('outlined-retire', ['staying']);
  const voice = m.cue({
    patch: patch<string, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
    subjects: ['retiring'],
  });
  const { a, idOf } = setup({
    outline: (s) => new DOMRect(s === 'staying' ? 10 : 20, 0, 5, 5),
  });
  const box = () => document.querySelector<HTMLElement>('[data-blits-panel="outline"]');
  a.send({ kind: 'outline', subject: idOf('staying'), viewer: 'one' });
  a.send({ kind: 'outline', subject: idOf('retiring'), viewer: 'two' });
  expect(box()?.style.left).toBe('20px');
  voice.fade({ over: 0 });
  vi.advanceTimersByTime(500);
  expect(box()?.style.left).toBe('10px');
});

it('lets an unselected mix and its self-referencing subject be collected', async () => {
  setFlagsFromString('--expose_gc');
  const gc = runInNewContext('gc') as () => void;
  made('selected', []);
  const { last, select } = setup();
  const ref = (() => {
    const m = mix<unknown, { x: number }>(K, { name: 'collectible' });
    m.cue({
      patch: patch<unknown, { x: number }>(1000, () => ({ x: 1 }), { writes: ['x'] }),
      subjects: [{ mix: m }],
    });
    return new WeakRef(m);
  })();
  select('selected');
  expect(last('mixes')?.mixes.some((m) => m.name === 'collectible')).toBe(true);
  for (let i = 0; i < 20; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    gc();
    vi.advanceTimersByTime(500);
    if (ref.deref() === undefined) break;
  }
  expect(ref.deref()).toBeUndefined();
  expect(last('mixes')?.mixes.map((m) => m.name)).toEqual(['selected']);
});

it('keeps the selected subject and hold when the target closes during labeling', () => {
  made('staying', ['keep']);
  const m = made('closing-target', ['gone'], undefined, (subject) => {
    m.close();
    return subject;
  });
  const { a, events, last, select, idOf } = setup();
  select('staying');
  a.send({ kind: 'subject', id: idOf('keep') });
  a.send({ kind: 'hold', on: true });
  const subject = idOf('keep');
  expect(last('picked')?.subject).toBe(subject);
  events.length = 0;
  select('closing-target');
  expect(events.filter((e) => e.kind === 'picked' || e.kind === 'samples')).toEqual([]);
  a.send({ kind: 'rate', rate: 0.5 });
  expect(last('hold')?.hold).toMatchObject({ state: 'held', rate: 0.5 });
  a.subscribe((event) => {
    if (event.kind === 'picked') expect(event.subject).toBe(subject);
  })();
});
