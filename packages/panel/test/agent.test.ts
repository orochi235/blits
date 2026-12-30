// @vitest-environment happy-dom

import { kit, mix, patch, sum, transport, vec, watched } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { messages, thrownLater } from '../../../test/later.js';
import { agent } from '../src/agent.js';
import { picking } from '../src/picking.js';
import { flatten } from '../src/pose.js';
import type { Event } from '../src/protocol.js';
import { Samples } from '../src/store.js';

interface Pose {
  x: number;
  at: number[];
}
const K = kit<Pose>({ x: sum(), at: vec(2, sum()) });
/** x reads the voice's elapsed ms. */
const clock = patch<unknown, Pose>(100_000, (p) => ({ x: p * 100_000, at: [1, 2] }), {
  writes: ['x', 'at'],
});

const disposers: (() => void)[] = [];
afterEach(() => {
  for (const d of disposers.splice(0)) d();
  for (const el of document.querySelectorAll('[data-blits-panel]')) el.remove();
  document.body.innerHTML = '';
  Reflect.deleteProperty(document, 'elementFromPoint');
});

/** Has `el` under every point, as nothing is in a DOM with no layout. */
const under = (el: Element) => {
  document.elementFromPoint = () => el;
};

function setup(opts: Parameters<typeof agent>[0] = {}) {
  const a = agent(opts);
  disposers.push(() => a.dispose());
  const events: Event[] = [];
  a.subscribe((e) => events.push(e));
  const last = <K extends Event['kind']>(kind: K) =>
    [...events].reverse().find((e) => e.kind === kind) as Extract<Event, { kind: K }> | undefined;
  return { a, events, last };
}

describe('flatten', () => {
  it('keys each number of a pose by where it sits', () => {
    expect(flatten({ x: 1, at: [2, 3], c: { l: 0.5, name: 'n' } })).toEqual({
      x: 1,
      'at[0]': 2,
      'at[1]': 3,
      'c.l': 0.5,
    });
  });
});

describe('the agent', () => {
  it('lists the mixes, and sends the picked subject each frame the host read', () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-a' });
    const el = document.createElement('div');
    document.body.appendChild(el);
    m.cue({ patch: clock, start: 0, subjects: [el], name: 'tick' });
    const { a, last, events } = setup();
    const info = last('mixes')?.mixes.find((x) => x.name === 'agent-a');
    expect(info?.channels).toEqual(['x', 'at']);
    a.send({ kind: 'mix', id: info?.id as number });
    const listed = last('subjects')?.subjects ?? [];
    expect(listed).toHaveLength(1);
    a.send({ kind: 'subject', id: listed[0]?.id as number });
    m.sync(0);
    m.probe(el);
    m.sync(100);
    m.probe(el);
    m.sync(200);
    const samples = events.flatMap((e) => (e.kind === 'samples' ? e.samples : []));
    expect(samples.map((s) => [s.now, s.values.x, s.read])).toEqual([
      [0, 0, false],
      [100, 100, false],
    ]);
    expect(samples[1]?.values['at[1]']).toBe(2);
    expect(last('voices')?.voices[0]?.name).toBe('tick');
    expect(JSON.parse(JSON.stringify(events))).toBeTruthy();
  });

  it('reads a subject the host did not read, and fills its past from history', () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-b', history: { ms: 1000 } });
    m.cue({ patch: clock, start: 0, subjects: ['s'] });
    m.sync(0);
    m.sync(500);
    const { a, last, events } = setup();
    const id = last('mixes')?.mixes.find((x) => x.name === 'agent-b')?.id as number;
    a.send({ kind: 'mix', id });
    a.send({ kind: 'subject', id: last('subjects')?.subjects[0]?.id as number });
    const fill = [...events].reverse().find((e) => e.kind === 'samples' && e.reset);
    expect(fill?.kind === 'samples' && fill.samples.map((s) => s.now)).toEqual([
      0, 100, 200, 300, 400,
    ]);
    m.probe('other');
    m.sync(516);
    const s = last('samples')?.samples[0];
    expect(s?.read).toBe(true);
    expect(s?.values.x).toBe(500);
    const snapshot: Event[] = [];
    a.subscribe((event) => snapshot.push(event))();
    const replay = snapshot.find((event) => event.kind === 'samples');
    expect(replay?.reset).toBe(true);
    expect(replay?.samples.map((sample) => sample.values.x)).toEqual([0, 100, 200, 300, 400, 500]);
  });

  it('holds, steps and frees the clock, and frees it on a switch to another mix', () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-c', history: { ms: 1000, tape } });
    const other = mix<unknown, Pose>(K, { name: 'agent-d' });
    m.cue({ patch: clock, start: 0 });
    m.sync(0);
    m.sync(100);
    const { a, last } = setup();
    const ids = last('mixes')?.mixes ?? [];
    a.send({ kind: 'mix', id: ids.find((x) => x.name === 'agent-c')?.id as number });
    a.send({ kind: 'hold', on: true });
    expect(last('hold')?.hold.state).toBe('held');
    a.send({ kind: 'step', ms: 50 });
    expect(m.now).toBe(150);
    a.send({ kind: 'seek', to: 20, seq: 3, viewer: 'panel-a' });
    expect(m.now).toBe(20);
    expect(last('hold')?.hold.seek).toBe(3);
    expect(last('hold')?.hold.seekAck).toEqual({ viewer: 'panel-a', seq: 3 });
    a.send({ kind: 'mix', id: ids.find((x) => x.name === 'agent-d')?.id as number });
    expect(last('hold')?.hold.state).toBe('free');
    expect(m.seek).toBe(Object.getPrototypeOf(m).seek);
    expect(other).toBeDefined();
  });

  it('reports whether the held mix can step at its own rate', () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-step-rate' });
    m.cue({ patch: clock, start: 0 });
    m.sync(0);
    m.sync(100);
    m.rate = 0;
    const { a, last } = setup();
    const id = last('mixes')?.mixes.find((x) => x.name === 'agent-step-rate')?.id as number;
    a.send({ kind: 'mix', id });
    a.send({ kind: 'hold', on: true });
    expect(last('hold')?.hold.canStep).toBe(false);
    a.send({ kind: 'hold', on: false });
    m.rate = 1;
    m.sync(200);
    a.send({ kind: 'hold', on: true });
    a.send({ kind: 'rate', rate: 0 });
    expect(last('hold')?.hold.canStep).toBe(true);
    // 5 ms of mix time to go, then 50.
    for (const [over, grid, can] of [
      [10, 0, false],
      [100, 0, true],
      [100, 60, false],
    ] as const) {
      a.send({ kind: 'hold', on: false });
      m.rate = 1;
      m.sync(m.timestamp + 100);
      m.grid = grid;
      m.ramp(0, over);
      a.send({ kind: 'hold', on: true });
      expect(last('hold')?.hold.canStep).toBe(can);
    }
  });

  it.each([
    ['no history', undefined],
    ['history with no tape', { ms: 1000 }],
  ])('says a paused mix with %s cannot play, held or free', (_, history) => {
    const m = mix<unknown, Pose>(K, { name: 'agent-plays', ...(history && { history }) });
    m.cue({ patch: clock });
    m.sync(0);
    const { a, last } = setup();
    const id = last('mixes')?.mixes.find((x) => x.name === 'agent-plays')?.id as number;
    a.send({ kind: 'mix', id });
    const says = () => {
      const free = last('hold')?.hold.canPlay;
      a.send({ kind: 'hold', on: true });
      const held = last('hold')?.hold;
      expect(held?.state).toBe('held');
      a.send({ kind: 'hold', on: false });
      return [free, held?.canPlay];
    };
    expect(says()).toEqual([true, true]);
    // The first sync after a hold only takes the clock back.
    m.sync(m.timestamp);
    m.ramp(0, 100);
    m.sync(m.timestamp + 99);
    // Too little of the ramp is left for a step, and still it plays.
    a.send({ kind: 'hold', on: true });
    expect(last('hold')?.hold).toMatchObject({ canStep: false, canPlay: true });
    a.send({ kind: 'hold', on: false });
    m.sync(m.timestamp + 1);
    m.rate = 0;
    m.sync(m.timestamp + 100);
    a.send({ kind: 'mix', id });
    expect(says()).toEqual([false, false]);
    m.close();
  });

  it('can step a held taped mix whose host rate is zero', () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-paused-tape', history: { ms: 1000, tape } });
    m.cue({ patch: clock });
    m.sync(0);
    m.sync(100);
    m.rate = 0;
    const { a, last } = setup();
    const id = last('mixes')?.mixes.find((x) => x.name === 'agent-paused-tape')?.id as number;
    a.send({ kind: 'mix', id });
    a.send({ kind: 'hold', on: true });
    expect(last('hold')?.hold.canStep).toBe(true);
  });

  it('keeps a held transport selected when its old mix is replaced', () => {
    const show = transport({ history: { ms: 1000, tape } });
    const old = mix<unknown, Pose>(K, { transport: show, name: 'old-held' });
    old.cue({ patch: clock });
    show.sync(0);
    show.sync(100);
    const { a, last } = setup();
    const idOf = (name: string) => last('mixes')?.mixes.find((x) => x.name === name)?.id as number;
    a.send({ kind: 'mix', id: idOf('old-held') });
    a.send({ kind: 'hold', on: true });
    const next = mix<unknown, Pose>(K, { transport: show, name: 'new-held' });
    next.cue({ patch: clock });
    show.drop(old);
    old.close();
    expect(last('picked')?.mix).toBe(idOf('new-held'));
    expect(last('hold')?.hold.state).toBe('held');
    show.sync(200);
    expect(show.now).toBe(100);
    next.close();
  });

  it('holds a transport: seeks and steps every mix on it, and keeps the hold across them', () => {
    const t = transport({ history: { ms: 1000, tape } });
    const m = mix<unknown, Pose>(K, { transport: t, name: 'agent-t1' });
    const n = mix<unknown, Pose>(K, { transport: t, name: 'agent-t2' });
    m.cue({ patch: clock, start: 0, subjects: ['s'], name: 'one' });
    n.cue({ patch: clock, start: 0, subjects: ['s'] });
    t.sync(0);
    t.sync(100);
    const { a, last } = setup();
    const ids = last('mixes')?.mixes ?? [];
    const idOf = (name: string) => ids.find((x) => x.name === name)?.id as number;
    a.send({ kind: 'mix', id: idOf('agent-t1') });
    expect(last('voices')?.voices[0]?.name).toBe('one');
    expect(last('marks')?.marks.find((k) => k.mark === 'start')?.at).toBe(0);
    a.send({ kind: 'hold', on: true });
    expect(last('hold')?.hold.state).toBe('held');
    a.send({ kind: 'step', ms: 50 });
    expect([m.now, n.now, t.now]).toEqual([150, 150, 150]);
    a.send({ kind: 'seek', to: 20 });
    expect([m.now, n.now]).toEqual([20, 20]);
    a.send({ kind: 'mix', id: idOf('agent-t2') });
    expect(last('hold')?.hold.state).toBe('held');
    a.send({ kind: 'hold', on: false });
    t.sync(200);
    t.sync(300);
    expect([m.now, n.now]).toEqual([120, 120]);
  });

  it('sends the plan ahead on the mix clock: voice marks, announced marks, and no end for a loop', () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-plan' });
    m.sync(0);
    m.sync(100);
    // Host time from here on runs 5000 ahead of mix time.
    m.rebase();
    m.sync(5100);
    const once = patch<unknown, Pose>(1000, () => ({ x: 1 }), { writes: ['x'] });
    const v = m.cue({ patch: once, start: 5600, subjects: ['s'], name: 'once' });
    const loop = m.cue({ patch: once, start: 5600, subjects: ['s'], name: 'loop', loop: true });
    m.announce('beat', { at: 6100 });
    const { a, last } = setup();
    a.send({
      kind: 'mix',
      id: last('mixes')?.mixes.find((x) => x.name === 'agent-plan')?.id as number,
    });
    const marks = last('marks')?.marks ?? [];
    const of = (id: number) => marks.filter((k) => k.voice === id);
    expect(of(v.id).find((k) => k.mark === 'start')?.at).toBe(600);
    expect(of(v.id).find((k) => k.mark === 'end')?.at).toBe(1600);
    expect(of(v.id)[0]?.name).toBe('once');
    expect(of(loop.id).map((k) => k.mark)).not.toContain('end');
    expect(marks.find((k) => k.voice === null)).toMatchObject({
      at: 1100,
      name: 'beat',
      mark: null,
    });
    expect(marks.map((k) => k.at)).toEqual([...marks.map((k) => k.at)].sort((x, y) => x - y));
  });

  it('places marks behind a paused mix at the mix time they fell on', () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-paused', history: { ms: 5000 } });
    m.sync(0);
    m.rate = 2;
    const once = patch<unknown, Pose>(200, () => ({ x: 1 }), { writes: ['x'] });
    const v = m.cue({ patch: once, start: 400, subjects: ['s'], name: 'once' });
    m.sync(500);
    m.rate = 0;
    m.sync(800);
    m.announce('later', { at: 900 });
    const { a, last } = setup();
    a.send({
      kind: 'mix',
      id: last('mixes')?.mixes.find((x) => x.name === 'agent-paused')?.id as number,
    });
    const marks = last('marks')?.marks ?? [];
    const of = marks.filter((k) => k.voice === v.id);
    expect(of.find((k) => k.mark === 'start')?.at).toBe(800);
    expect(of.find((k) => k.mark === 'end')?.at).toBe(1000);
    expect(marks.find((k) => k.name === 'later')).toBeUndefined();
  });

  it('says a clock is held elsewhere', () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-e' });
    m.sync(0);
    const { a, last } = setup();
    const { a: b } = setup();
    const id = last('mixes')?.mixes.find((x) => x.name === 'agent-e')?.id as number;
    b.send({ kind: 'mix', id });
    b.send({ kind: 'hold', on: true });
    a.send({ kind: 'mix', id });
    a.send({ kind: 'hold', on: true });
    expect(last('hold')?.hold.state).toBe('elsewhere');
    b.send({ kind: 'hold', on: false });
    m.probe('s');
    m.sync(16);
    expect(last('hold')?.hold.state).toBe('free');
    a.send({ kind: 'hold', on: true });
    expect(last('hold')?.hold.state).toBe('held');
  });

  it('picks a DOM subject on the page, from an element inside it', () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-f' });
    const card = document.createElement('section');
    const inner = document.createElement('span');
    card.appendChild(inner);
    document.body.appendChild(card);
    m.cue({ patch: clock, subjects: [card] });
    const { a, last } = setup();
    a.send({ kind: 'arm', on: true });
    expect(last('arming')?.on).toBe(true);
    under(inner);
    inner.dispatchEvent(
      new MouseEvent('click', { detail: 1, bubbles: true, clientX: 5, clientY: 5 }),
    );
    expect(last('arming')?.on).toBe(false);
    const picked = last('picked');
    expect(picked?.mix).toBe(last('mixes')?.mixes.find((x) => x.name === 'agent-f')?.id);
    expect(picked?.subject).not.toBeNull();
  });

  it('tells a panel that subscribes whether picking is armed', () => {
    const { a } = setup();
    const heard = () => {
      const events: Event[] = [];
      const off = a.subscribe((e) => events.push(e));
      off();
      return [...events].reverse().find((e) => e.kind === 'arming');
    };
    expect(heard()).toEqual({ kind: 'arming', on: false });
    a.send({ kind: 'arm', on: true });
    expect(heard()).toEqual({ kind: 'arming', on: true });
    a.send({ kind: 'arm', on: false });
    expect(heard()).toEqual({ kind: 'arming', on: false });
  });

  it('reports each disarm with the seq of the arm it ends', () => {
    const { a, events } = setup();
    const cancel = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    events.length = 0;
    a.send({ kind: 'arm', on: true, seq: 1 });
    cancel();
    a.send({ kind: 'arm', on: true, seq: 2 });
    a.send({ kind: 'arm', on: true, seq: 3 });
    cancel();
    expect(events.filter((e) => e.kind === 'arming')).toEqual([
      { kind: 'arming', on: true, seq: 1 },
      { kind: 'arming', on: false, seq: 1 },
      { kind: 'arming', on: true, seq: 2 },
      { kind: 'arming', on: true, seq: 3 },
      { kind: 'arming', on: false, seq: 3 },
    ]);
  });

  it('says whose arm stands, by viewer, and keeps it from another viewer’s disarm', () => {
    const { a, events } = setup();
    const heard = () => events.splice(0).filter((e) => e.kind === 'arming');
    heard();
    a.send({ kind: 'arm', on: true, seq: 5, viewer: 'a' });
    a.send({ kind: 'arm', on: true, seq: 1, viewer: 'b' });
    a.send({ kind: 'arm', on: false, viewer: 'a' });
    expect(heard()).toEqual([
      { kind: 'arming', on: true, seq: 5, viewer: 'a' },
      { kind: 'arming', on: true, seq: 1, viewer: 'b' },
    ]);
    a.send({ kind: 'arm', on: false });
    expect(heard()).toEqual([{ kind: 'arming', on: false, seq: 1, viewer: 'b' }]);
    a.send({ kind: 'arm', on: true, seq: 6, viewer: 'a' });
    a.send({ kind: 'arm', on: true });
    a.send({ kind: 'arm', on: false, viewer: 'a' });
    expect(heard()).toEqual([
      { kind: 'arming', on: true, seq: 6, viewer: 'a' },
      { kind: 'arming', on: true },
    ]);
    a.send({ kind: 'arm', on: false });
    expect(heard()).toEqual([{ kind: 'arming', on: false }]);
  });

  it('picks through the app’s own function for subjects the DOM cannot see', () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-g' });
    const mesh = { name: 'mesh' };
    m.cue({ patch: clock, subjects: [mesh] });
    const { a, last } = setup({ pick: () => mesh });
    a.send({ kind: 'arm', on: true });
    document.body.dispatchEvent(
      new MouseEvent('click', { detail: 1, bubbles: true, clientX: 1, clientY: 1 }),
    );
    expect(last('subjects')?.subjects.find((s) => s.id === last('picked')?.subject)?.label).toBe(
      'mesh',
    );
  });

  it('picks a subject another mix reads only through pull, and switches to that mix', () => {
    const meshes = mix<unknown, Pose>(K, { name: 'agent-meshes' });
    meshes.cue({ patch: clock, subjects: [{ name: 'part' }] });
    const field = mix<number, Pose>(K, { name: 'agent-field' });
    field.cue({ patch: clock, loop: true });
    field.sync(0);
    field.pull([0, 1, 2, 3], { x: new Float64Array(4) });
    const { a, last } = setup({ pick: () => 2 });
    const ids = last('mixes')?.mixes ?? [];
    a.send({ kind: 'mix', id: ids.find((x) => x.name === 'agent-meshes')?.id as number });
    a.send({ kind: 'arm', on: true });
    document.body.dispatchEvent(
      new MouseEvent('click', { detail: 1, bubbles: true, clientX: 1, clientY: 1 }),
    );
    expect(last('picked')?.mix).toBe(ids.find((x) => x.name === 'agent-field')?.id);
    expect(last('picked')?.subject).not.toBeNull();
  });

  it("draws each bounded voice's circle on the page, through the app's screen, while asked, and no finder's", () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-h' });
    const dot = { name: 'dot' };
    m.plot([dot], new Float64Array([0, 0]));
    const area = { x: 10, y: 20, r: 5 };
    m.cue({ patch: clock, weight: () => 1, within: area });
    m.cue({ patch: clock, subjects: [dot] });
    m.cue({ patch: clock, weight: () => 1, within: { find: () => 0 } });
    const { a, last } = setup({ screen: (x, y) => ({ x: -3 * y, y: 2 * x }) });
    a.send({
      kind: 'mix',
      id: last('mixes')?.mixes.find((x) => x.name === 'agent-h')?.id as number,
    });
    expect(last('voices')?.voices.map((v) => v.bounded)).toEqual([true, false, true]);
    expect(last('voices')?.voices.map((v) => v.circled)).toEqual([true, false, false]);
    const svg = () => document.querySelector('[data-blits-panel="circles"]');
    expect(svg()).toBeNull();
    a.send({ kind: 'circles', on: true });
    expect(last('circles')?.on).toBe(true);
    const c = () => svg()?.querySelector('path')?.getAttribute('d') ?? '';
    // Each point drawn, taken back through the screen, is on the voice's own circle.
    const expectOn = (d: string, at: typeof area) => {
      const points = [...d.matchAll(/[ML](\S+) ([^MLZ]+)/g)].map((p) => [
        Number(p[1]),
        Number(p[2]),
      ]);
      expect(points.length).toBeGreaterThan(16);
      expect(d.endsWith('Z')).toBe(true);
      for (const [x = 0, y = 0] of points)
        expect(Math.hypot(y / 2 - at.x, x / -3 - at.y)).toBeCloseTo(at.r, 6);
    };
    expectOn(c(), area);
    expect(svg()?.querySelectorAll('path').length).toBe(1);
    area.x = 15;
    m.sync(0);
    m.probe(dot);
    m.sync(16);
    expectOn(c(), { x: 15, y: 20, r: 5 });
    a.send({ kind: 'circles', on: false });
    expect(svg()).toBeNull();
  });

  it('lists an `around` voice as bounded from its cue, before and after the mix is plotted', () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-around' });
    m.cue({ patch: clock, weight: m.around({ x: 0, y: 0, r: 1 }) });
    const { a, last } = setup();
    a.send({
      kind: 'mix',
      id: last('mixes')?.mixes.find((x) => x.name === 'agent-around')?.id as number,
    });
    expect(last('voices')?.voices.map((v) => v.bounded)).toEqual([true]);
    m.plot([{}], new Float64Array([0, 0]));
    const seen: Event[] = [];
    a.subscribe((e) => seen.push(e));
    const voices = seen.find((e) => e.kind === 'voices') as Extract<Event, { kind: 'voices' }>;
    expect(voices.voices.map((v) => v.bounded)).toEqual([true]);
  });

  it('notices the bound an older copy of blits reports only once the mix is plotted', () => {
    const m = mix<unknown, Pose>(K, { name: 'agent-around-older' });
    m.cue({ patch: clock, weight: m.around({ x: 0, y: 0, r: 1 }) });
    const entry = watched()
      .entries()
      .find((e) => e.mix === m);
    if (entry === undefined) throw new Error('the mix is not watched');
    const voice = entry.voice.bind(entry);
    let plotted = false;
    vi.spyOn(entry, 'voice').mockImplementation((h) => {
      const v = voice(h);
      return v === undefined || plotted ? v : { ...v, within: undefined };
    });
    const { a, last } = setup();
    a.send({
      kind: 'mix',
      id: last('mixes')?.mixes.find((x) => x.name === 'agent-around-older')?.id as number,
    });
    expect(last('voices')?.voices.map((v) => v.bounded)).toEqual([false]);
    m.plot([{}], new Float64Array([0, 0]));
    plotted = true;
    const seen: Event[] = [];
    a.subscribe((e) => seen.push(e));
    const voices = seen.find((e) => e.kind === 'voices') as Extract<Event, { kind: 'voices' }>;
    expect(voices.voices.map((v) => v.bounded)).toEqual([true]);
  });
});

it('keeps voice tags independent between subscribers and refreshes', () => {
  const m = mix<unknown, Pose>(K, { name: 'agent-tags' });
  disposers.push(() => m.close());
  m.cue({ patch: clock, tags: ['first', 'second'] });
  const { a, last } = setup();
  const id = last('mixes')?.mixes.find((x) => x.name === 'agent-tags')?.id as number;
  a.send({ kind: 'mix', id });
  a.subscribe((e) => {
    if (e.kind === 'voices') e.voices[0]?.tags.splice(0);
  });
  const tags: string[][] = [];
  a.subscribe((e) => {
    if (e.kind === 'voices' && e.voices[0]) tags.push(e.voices[0].tags);
  });
  a.send({ kind: 'circles', on: false });
  expect(tags).toEqual([
    ['first', 'second'],
    ['first', 'second'],
  ]);
});

it('reports the held rate after rejecting a negative rate command', () => {
  const m = mix<unknown, Pose>(K, { name: 'agent-rate-rejection' });
  disposers.push(() => m.close());
  m.sync(0);
  const { a, events, last } = setup();
  const id = last('mixes')?.mixes.find((x) => x.name === 'agent-rate-rejection')?.id as number;
  a.send({ kind: 'mix', id });
  a.send({ kind: 'hold', on: true });
  events.length = 0;
  expect(() => a.send({ kind: 'rate', rate: -1 })).not.toThrow();
  expect(last('hold')?.hold).toMatchObject({ state: 'held', rate: 0 });
});

it('selects and samples an undefined subject from the mix list', () => {
  const m = mix<unknown, Pose>(K, { name: 'agent-undefined' });
  disposers.push(() => m.close());
  m.cue({ patch: clock, subjects: [undefined] });
  const { a, last } = setup();
  a.send({
    kind: 'mix',
    id: last('mixes')?.mixes.find((x) => x.name === 'agent-undefined')?.id as number,
  });
  const id = last('subjects')?.subjects.find((x) => x.label === 'undefined')?.id as number;
  a.send({ kind: 'subject', id });
  expect(last('picked')?.subject).toBe(id);
  m.sync(0);
  m.probe(undefined);
  m.sync(16);
  expect(last('samples')?.samples[0]?.read).toBe(false);
  const seen: Event[] = [];
  a.subscribe((e) => seen.push(e))();
  expect(seen.find((e) => e.kind === 'picked')).toMatchObject({ subject: id });
});

it('keeps a picked NaN subject’s ID and recognizes its host probes', () => {
  const m = mix<unknown, Pose>(K, { name: 'agent-nan' });
  disposers.push(() => m.close());
  vi.useFakeTimers();
  try {
    const { a, last } = setup();
    a.send({
      kind: 'mix',
      id: last('mixes')?.mixes.find((x) => x.name === 'agent-nan')?.id as number,
    });
    m.sync(0);
    m.probe(NaN);
    vi.advanceTimersByTime(500);
    const id = last('subjects')?.subjects.find((x) => x.label === 'NaN')?.id as number;
    a.send({ kind: 'subject', id });
    m.sync(16);
    expect(last('samples')?.samples[0]?.read).toBe(false);
    for (const t of [32, 48, 64, 80]) m.sync(t);
    vi.advanceTimersByTime(500);
    const seen: Event[] = [];
    a.subscribe((e) => seen.push(e))();
    expect(seen.find((e) => e.kind === 'picked')).toMatchObject({ subject: id });
    a.dispose();
  } finally {
    vi.useRealTimers();
  }
});

it('finishes backfilling when consecutive desired sample times round to the same number', () => {
  const m = mix<unknown, Pose>(K, { name: 'agent-wide-time', history: { ms: 1000, tape } });
  disposers.push(() => m.close());
  m.cue({ patch: clock, subjects: ['s'], loop: true });
  m.sync(0);
  m.sync(2 ** 60);
  const { a, last } = setup();
  a.send({
    kind: 'mix',
    id: last('mixes')?.mixes.find((x) => x.name === 'agent-wide-time')?.id as number,
  });
  a.send({ kind: 'subject', id: last('subjects')?.subjects[0]?.id as number });
  expect(last('samples')?.samples.map((s) => s.now)).toContain(2 ** 60 - 1024);
});

it('uses recorded host pull rows from oversized and partial column buffers', () => {
  const m = mix<unknown, Pose>(K, { name: 'agent-pull-rows' });
  disposers.push(() => m.close());
  m.cue({ patch: clock, subjects: ['left', 'right'] });
  const { a, last } = setup();
  a.send({
    kind: 'mix',
    id: last('mixes')?.mixes.find((x) => x.name === 'agent-pull-rows')?.id as number,
  });
  const id = last('subjects')?.subjects.find((x) => x.label === 'right')?.id as number;
  a.send({ kind: 'subject', id });
  m.sync(0);
  m.pull(['left', 'right'], { x: new Float64Array(6).fill(-1) });
  m.pull(['left', 'right'], { at: new Float64Array(12).fill(-2) });
  m.sync(16);
  expect(last('samples')?.samples[0]).toMatchObject({
    read: false,
    values: { x: 0, 'at[0]': 1, 'at[1]': 2 },
  });
});

it('clears a delayed subject command from a mix that is no longer selected', () => {
  const aMix = mix<unknown, Pose>(K, { name: 'agent-former-mix' });
  const bMix = mix<unknown, Pose>(K, { name: 'agent-current-mix' });
  disposers.push(
    () => aMix.close(),
    () => bMix.close(),
  );
  aMix.cue({ patch: clock, subjects: [{ name: 'former subject' }] });
  const { a, last } = setup();
  const mixId = (name: string | undefined) =>
    last('mixes')?.mixes.find((x) => x.name === name)?.id as number;
  a.send({ kind: 'mix', id: mixId('agent-former-mix') });
  const old = last('subjects')?.subjects.find((s) => s.label === 'former subject')?.id as number;
  a.send({ kind: 'mix', id: mixId('agent-current-mix') });
  a.send({ kind: 'subject', id: old });
  expect(last('picked')).toMatchObject({ mix: mixId('agent-current-mix'), subject: null });
});

it('clears the outline on a delayed outline command from a mix that is no longer selected', () => {
  const aMix = mix<unknown, Pose>(K, { name: 'agent-outline-former' });
  const bMix = mix<unknown, Pose>(K, { name: 'agent-outline-current' });
  disposers.push(
    () => aMix.close(),
    () => bMix.close(),
  );
  aMix.cue({ patch: clock, subjects: [{ name: 'former subject' }] });
  bMix.cue({ patch: clock, subjects: [undefined] });
  const { a, last } = setup({ outline: () => new DOMRect(1, 2, 3, 4) });
  const pickMix = (name: string) =>
    a.send({ kind: 'mix', id: last('mixes')?.mixes.find((x) => x.name === name)?.id as number });
  const box = () => document.querySelector('[data-blits-panel="outline"]');
  pickMix('agent-outline-former');
  const old = last('subjects')?.subjects[0]?.id as number;
  pickMix('agent-outline-current');
  a.send({ kind: 'outline', subject: last('subjects')?.subjects[0]?.id as number });
  expect(box()).not.toBeNull();
  a.send({ kind: 'outline', subject: old });
  expect(box()).toBeNull();
});

it('leaves no outline when the app disposes the agent from its own outline or pick', () => {
  const el = document.body.appendChild(document.createElement('i'));
  const m = mix<unknown, Pose>(K, { name: 'agent-dispose-callbacks' });
  disposers.push(() => m.close());
  m.cue({ patch: clock, subjects: [el] });
  const rect = () => new DOMRect(1, 2, 3, 4);
  const box = () => document.querySelector('[data-blits-panel="outline"]');
  const outlined = setup({
    outline: () => {
      outlined.a.dispose();
      return rect();
    },
  });
  const id = outlined.last('mixes')?.mixes.find((x) => x.name === 'agent-dispose-callbacks')?.id;
  outlined.a.send({ kind: 'mix', id: id as number });
  const subject = outlined.last('subjects')?.subjects[0]?.id as number;
  outlined.a.send({ kind: 'outline', subject });
  expect(box()).toBeNull();
  const picking = setup({
    outline: rect,
    pick: () => {
      picking.a.dispose();
      return el;
    },
  });
  picking.a.send({ kind: 'arm', on: true });
  el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
  expect(box()).toBeNull();
});

it('picks from the current live mix when the old listed owner closes', () => {
  const el = document.createElement('i');
  document.body.appendChild(el);
  const old = mix<unknown, Pose>(K, { name: 'agent-closed-owner' });
  const live = mix<unknown, Pose>(K, { name: 'agent-live-owner' });
  disposers.push(
    () => old.close(),
    () => live.close(),
  );
  old.cue({ patch: clock, subjects: [el] });
  live.sync(0);
  live.pull([el], { x: new Float64Array(1) });
  const { a, last } = setup({ pick: () => el });
  const id = last('mixes')?.mixes.find((x) => x.name === 'agent-live-owner')?.id as number;
  a.send({ kind: 'mix', id });
  a.send({ kind: 'arm', on: true });
  old.close();
  el.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }));
  expect(last('picked')).toMatchObject({ mix: id, subject: expect.any(Number) });
});

it('removes a subscriber when its initial snapshot fails', () => {
  const m = mix<unknown, Pose>(K, { name: 'agent-subscribe-fail' });
  disposers.push(() => m.close());
  const { a, last } = setup();
  a.send({
    kind: 'mix',
    id: last('mixes')?.mixes.find((x) => x.name === 'agent-subscribe-fail')?.id as number,
  });
  let initial = true;
  const callback = vi.fn(() => {
    if (initial) throw new Error('snapshot');
  });
  expect(() => a.subscribe(callback)).toThrow('snapshot');
  initial = false;
  a.send({ kind: 'arm', on: true });
  expect(callback).toHaveBeenCalledTimes(1);
});

it('tells every subscriber, and finishes a command, past a subscriber that throws', () => {
  const m = mix<unknown, Pose>(K, { name: 'agent-tells-all' });
  disposers.push(() => m.close());
  m.cue({ patch: clock, start: 0, subjects: ['s'] });
  m.sync(0);
  const a = agent();
  disposers.push(() => a.dispose());
  let throws = false;
  a.subscribe(() => {
    if (throws) throw new Error('listener');
  });
  const heard: Event[] = [];
  a.subscribe((e) => heard.push(e));
  const listed = heard.find((e) => e.kind === 'mixes');
  const id =
    listed?.kind === 'mixes' ? listed.mixes.find((x) => x.name === 'agent-tells-all') : null;
  a.send({ kind: 'mix', id: null });
  heard.length = 0;
  throws = true;
  const errors = thrownLater(() => a.send({ kind: 'mix', id: id?.id as number }));
  throws = false;
  const kinds = heard.map((e) => e.kind);
  expect(kinds).toEqual(
    expect.arrayContaining(['picked', 'samples', 'subjects', 'voices', 'hold']),
  );
  expect(messages(errors)).toEqual(kinds.map(() => 'listener'));
});

it('completes disposal when a disarming subscriber throws', () => {
  const m = mix<unknown, Pose>(K, { name: 'agent-dispose-throws' });
  disposers.push(() => m.close());
  m.sync(0);
  const { a, last } = setup();
  a.send({
    kind: 'mix',
    id: last('mixes')?.mixes.find((x) => x.name === 'agent-dispose-throws')?.id as number,
  });
  a.send({ kind: 'hold', on: true });
  a.send({ kind: 'arm', on: true });
  a.send({ kind: 'circles', on: true });
  a.subscribe((e) => {
    if (e.kind === 'arming' && !e.on) throw new Error('disarm');
  });
  expect(messages(thrownLater(() => a.dispose()))).toEqual(['disarm']);
  expect(m.probe).toBe(Object.getPrototypeOf(m).probe);
  expect(document.querySelector('[data-blits-panel="circles"]')).toBeNull();
  expect(last('hold')?.hold.state).toBe('held');
  m.sync(16);
  m.sync(32);
  expect(m.now).toBeGreaterThan(0);
  expect(() => a.dispose()).not.toThrow();
});

it('picks a registered child in an open shadow root', () => {
  const host = document.createElement('div');
  const shadow = host.attachShadow({ mode: 'open' });
  const button = document.createElement('button');
  shadow.append(button);
  document.body.append(host);
  const m = mix<unknown, Pose>(K, { name: 'agent-shadow' });
  disposers.push(() => m.close());
  m.cue({ patch: clock, subjects: [button] });
  const { a, last } = setup();
  const id = last('mixes')?.mixes.find((x) => x.name === 'agent-shadow')?.id as number;
  a.send({ kind: 'mix', id });
  a.send({ kind: 'arm', on: true });
  under(host);
  Object.assign(shadow, { elementFromPoint: () => button });
  button.dispatchEvent(new MouseEvent('click', { detail: 1, composed: true, bubbles: true }));
  expect(last('picked')).toMatchObject({ mix: id, subject: expect.any(Number) });
});

it('clears the page hover outline on entering the panel', () => {
  const el = document.createElement('span');
  const panel = document.createElement('div');
  document.body.append(el, panel);
  const m = mix<unknown, Pose>(K, { name: 'agent-panel-hover' });
  disposers.push(() => m.close());
  m.cue({ patch: clock, subjects: [el] });
  const { a } = setup({ ignore: panel, pick: () => el });
  a.send({ kind: 'arm', on: true });
  under(el);
  el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
  const outline = () => document.querySelector('[data-blits-panel="outline"]');
  expect(outline()).not.toBeNull();
  under(panel);
  panel.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
  expect(outline()).toBeNull();
});

it('disarms and leaves the click alone if custom picking throws', () => {
  const el = document.createElement('button');
  document.body.appendChild(el);
  const pick = vi.fn(() => {
    throw new Error('pick failed');
  });
  const { a, last } = setup({ pick });
  a.send({ kind: 'arm', on: true });
  const click = vi.fn();
  el.addEventListener('click', click);
  expect(
    el.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true, cancelable: true })),
  ).toBe(true);
  expect(last('arming')?.on).toBe(false);
  el.click();
  expect(click).toHaveBeenCalledTimes(2);
  expect(pick).toHaveBeenCalledTimes(1);
});

it('leaves a keyboard click alone while picking, unless it lands on a subject', () => {
  const card = document.body.appendChild(document.createElement('section'));
  const inside = card.appendChild(document.createElement('button'));
  const other = document.body.appendChild(document.createElement('button'));
  const mesh = { name: 'mesh' };
  const m = mix<unknown, Pose>(K, { name: 'agent-keyboard' });
  disposers.push(() => m.close());
  m.cue({ patch: clock, subjects: [card, mesh] });
  const pick = vi.fn(() => mesh);
  const { a, last } = setup({ pick });
  a.send({ kind: 'arm', on: true });
  // As Enter on a focused button: no `detail`, and 0,0 for a place.
  const press = (el: Element) =>
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(press(other)).toBe(true);
  expect(last('arming')?.on).toBe(true);
  expect(press(inside)).toBe(false);
  expect(last('arming')?.on).toBe(false);
  expect(last('subjects')?.subjects.find((s) => s.id === last('picked')?.subject)?.label).toBe(
    'section',
  );
  expect(pick).not.toHaveBeenCalled();
});

it('outlines a projected rectangle with flipped axes', () => {
  const s = { name: 'flipped' };
  const m = mix<unknown, Pose>(K, { name: 'agent-outline-flipped' });
  disposers.push(() => m.close());
  m.cue({ patch: clock, subjects: [s] });
  const { a, last } = setup({ outline: () => new DOMRect(100, 50, -20, -30) });
  const id = last('mixes')?.mixes.find((x) => x.name === 'agent-outline-flipped')?.id as number;
  a.send({ kind: 'mix', id });
  a.send({ kind: 'outline', subject: last('subjects')?.subjects[0]?.id ?? null });
  const box = document.querySelector<HTMLElement>('[data-blits-panel="outline"]');
  expect([box?.style.width, box?.style.height]).toEqual(['20px', '30px']);
});

it('frees a hold when its wake synchronously disposes the agent', () => {
  const m = mix<unknown, Pose>(K, { name: 'agent-disposed-by-hold' });
  m.sync(0);
  const { a, last } = setup();
  const id = last('mixes')?.mixes.find((x) => x.name === 'agent-disposed-by-hold')?.id as number;
  a.send({ kind: 'mix', id });
  const onWake = vi.fn(() => a.dispose());
  const cleanup = m.onWake(onWake);
  a.send({ kind: 'hold', on: true });
  cleanup();
  expect(onWake).toHaveBeenCalled();
  expect(
    watched()
      .entries()
      .find((entry) => entry.id === id)?.held,
  ).toBe(false);
});

it("says which of the picked subject's channels the panel read, channel by channel", () => {
  const m = mix<unknown, Pose>(K, { name: 'agent-read-keys', history: { ms: 1000 } });
  m.cue({ patch: clock, start: 0, subjects: ['s'] });
  m.sync(0);
  m.sync(100);
  const { a, events, last } = setup();
  a.send({
    kind: 'mix',
    id: last('mixes')?.mixes.find((x) => x.name === 'agent-read-keys')?.id as number,
  });
  a.send({ kind: 'subject', id: last('subjects')?.subjects[0]?.id as number });
  const kept = new Samples();
  const drain = () => {
    for (const e of events.splice(0))
      if (e.kind === 'samples') for (const s of e.samples) kept.push(s);
    return [...kept.series().panelRead];
  };
  const all = ['x', 'at[0]', 'at[1]'];
  expect(drain()).toEqual(all); // backfilled
  const reads: [() => void, string[]][] = [
    [() => m.probe('s'), []],
    [() => m.pull(['s'], { x: new Float64Array(1), at: new Float64Array(2) }), []],
    [() => m.pull(['s'], { x: new Float64Array(1) }), ['at[0]', 'at[1]']],
    [() => m.pull(['s'], { at: new Float64Array(2) }), ['x']],
    [() => m.probe('another'), all],
  ];
  m.sync(200);
  drain();
  reads.forEach(([read, panel], i) => {
    read();
    m.sync(300 + i * 100);
    expect(drain()).toEqual(panel);
  });
});

it('says whether picking is armed though the labels it refreshes throw or disarm', () => {
  let onLabel = () => {};
  const m = mix<unknown, Pose>(K, {
    name: 'agent-arm-label',
    labelOf: () => {
      onLabel();
      return 's';
    },
  });
  disposers.push(() => m.close());
  m.cue({ patch: clock, subjects: ['s'] });
  const { a, last } = setup({ pick: () => 's' });
  const id = last('mixes')?.mixes.find((x) => x.name === 'agent-arm-label')?.id as number;
  a.send({ kind: 'mix', id });
  const click = () =>
    document.body.dispatchEvent(
      new MouseEvent('click', { detail: 1, bubbles: true, cancelable: true }),
    );
  onLabel = () => {
    throw new Error('label');
  };
  expect(() => a.send({ kind: 'arm', on: true })).toThrow('label');
  expect(last('arming')?.on).toBe(true);
  onLabel = () => {};
  expect(click()).toBe(false);
  expect(last('arming')?.on).toBe(false);
  onLabel = () => a.send({ kind: 'arm', on: false });
  a.send({ kind: 'arm', on: true });
  expect(last('arming')?.on).toBe(false);
  expect(click()).toBe(true);
});

it('answers every numbered toggle and reports the arm owner separately', () => {
  const page = agent();
  disposers.push(() => page.dispose());
  const events: Event[] = [];
  page.subscribe((event) => events.push(event));
  events.length = 0;
  const first = { viewer: 'first', seq: 1 };
  const second = { viewer: 'second', seq: 1 };
  const ignored = { viewer: 'first', seq: 2 };
  const cancel = { viewer: 'first', seq: 3 };
  const idle = { viewer: 'first', seq: 4 };
  page.send({ kind: 'arm', on: true, ...first, request: first });
  page.send({ kind: 'arm', on: true, ...second, request: second });
  page.send({ kind: 'arm', on: false, viewer: first.viewer, request: ignored });
  page.send({ kind: 'arm', on: false, request: cancel });
  page.send({ kind: 'arm', on: false, request: idle });
  page.send({ kind: 'circles', on: false, request: { viewer: 'first', seq: 5 } });
  expect(events.filter((e) => e.kind === 'arming' || e.kind === 'circles')).toEqual([
    { kind: 'arming', on: true, ...first, answer: first },
    { kind: 'arming', on: true, ...second, answer: second },
    { kind: 'arming', on: true, ...second, answer: ignored },
    { kind: 'arming', on: false, ...second, answer: cancel },
    { kind: 'arming', on: false, ...second, answer: idle },
    { kind: 'circles', on: false, answer: { viewer: 'first', seq: 5 } },
  ]);
});

it('reports the mix clock direction while free and while held at rate zero', () => {
  const name = 'panel-clock-direction';
  const m = mix<unknown, Pose>(K, { name, history: { ms: 10_000, tape } });
  disposers.push(() => m.close());
  m.sync(0);
  m.sync(100);
  m.rate = -1;
  const page = agent();
  disposers.push(() => page.dispose());
  page.subscribe((event) => {
    if (event.kind !== 'mixes') return;
    const entry = event.mixes.find((entry) => entry.name === name);
    if (entry !== undefined) page.send({ kind: 'mix', id: entry.id });
  })();
  const read = () => {
    const events: Event[] = [];
    page.subscribe((e) => events.push(e))();
    return events.find((e) => e.kind === 'hold')?.hold;
  };
  expect(read()).toMatchObject({ state: 'free', backward: true });
  page.send({ kind: 'hold', on: true });
  page.send({ kind: 'rate', rate: 0 });
  expect(read()).toMatchObject({ state: 'held', rate: 0, backward: true });
  page.send({ kind: 'hold', on: false });
  m.rate = 0;
  expect(read()?.backward).toBeUndefined();
  m.ramp(-1, 100);
  expect(read()?.backward).toBe(true);
  m.rate = 1;
  expect(read()?.backward).toBeUndefined();
});

it.each(['frame', 'poll'])('refreshes shared history metadata on a %s', (when) => {
  vi.useFakeTimers();
  const t = transport({ history: { ms: 10_000, tape } });
  const first = mix<unknown, Pose>(K, { name: 'history-first', transport: t });
  const second = mix<unknown, Pose>(K, { name: 'history-second', transport: t });
  const subject = document.body.appendChild(document.createElement('div'));
  first.cue({ patch: clock, subjects: [subject] });
  const { a, last } = setup();
  try {
    const history = () =>
      last('mixes')
        ?.mixes.filter((m) => m.name.startsWith('history-'))
        .map((m) => m.history?.ms);
    t.sync(0);
    expect(history()).toEqual([10_000, 10_000]);
    const selected = last('mixes')?.mixes.find((m) => m.name === 'history-first');
    if (selected === undefined) throw new Error('missing mix');
    a.send({ kind: 'mix', id: selected.id });
    const target = last('subjects')?.subjects[0];
    if (target === undefined) throw new Error('missing subject');
    a.send({ kind: 'subject', id: target.id });
    first.probe(subject);
    t.historyMs = 2000;
    if (when === 'frame') {
      t.sync(16);
      first.probe(subject);
      t.sync(32);
    } else vi.advanceTimersByTime(500);
    expect(history()).toEqual([2000, 2000]);
  } finally {
    a.dispose();
    first.close();
    second.close();
    vi.useRealTimers();
  }
});

it('completes a page pick when refreshing another subject’s label throws', () => {
  const button = document.createElement('button');
  document.body.appendChild(button);
  const m = mix<unknown, Pose>(K, {
    name: 'label-failure-pick',
    labelOf: (subject) => {
      if (broken && subject !== button) throw new Error('label failed');
      return subject === button ? 'button' : 'other';
    },
  });
  let broken = false;
  disposers.push(() => m.close());
  m.cue({ patch: clock, subjects: [button, {}] });
  const { a, last } = setup();
  const entry = last('mixes')?.mixes.find((mix) => mix.name === 'label-failure-pick');
  a.send({ kind: 'mix', id: entry?.id as number });
  a.send({ kind: 'arm', on: true });
  const id = last('subjects')?.subjects.find((s) => s.label === 'button')?.id;
  expect(id).toBeDefined();
  broken = true;
  try {
    const errors = thrownLater(() => button.click());
    expect(last('arming')?.on).toBe(false);
    expect(last('picked')?.subject).toBe(id);
    expect(messages(errors)).toEqual(['label failed']);
  } finally {
    button.remove();
  }
});

it('keeps the unreported clock position in the frontier when seeking back', () => {
  const m = mix<unknown, Pose>(K, { name: 'unreported-frontier', history: { ms: 1000, tape } });
  disposers.push(() => m.close());
  m.sync(0);
  const { a, last } = setup();
  const entry = last('mixes')?.mixes.find((mix) => mix.name === 'unreported-frontier');
  a.send({ kind: 'mix', id: entry?.id as number });
  a.send({ kind: 'hold', on: true });
  a.send({ kind: 'rate', rate: 1 });
  m.sync(100);
  a.send({ kind: 'rate', rate: 1 });
  expect(last('hold')?.hold.frontier).toBe(100);
  m.sync(200);
  expect(last('hold')?.hold.frontier).toBe(100);
  a.send({ kind: 'seek', to: 50 });
  expect(last('hold')?.hold).toMatchObject({ now: 50, frontier: 200 });
});

describe('page picking hover ownership', () => {
  function picker() {
    const left = document.body.appendChild(document.createElement('button'));
    const right = document.body.appendChild(document.createElement('button'));
    document.elementFromPoint = (x) => (x < 10 ? left : right);
    const listed = new Set<unknown>([left, right]);
    const page = picking(
      { outline: (subject) => new DOMRect(subject === left ? 1 : 11, 2, 4, 8) },
      {
        owner: (subject) => (listed.has(subject) ? 1 : undefined),
        lists: (subject) => listed.has(subject),
        arming: () => {},
        picked: () => {},
        follow: () => {},
        unit: (fn) => fn,
      },
    );
    disposers.push(() => {
      page.arm(false);
      page.outline(null, undefined);
    });
    const location = () =>
      document.querySelector<HTMLElement>('[data-blits-panel="outline"]')?.style.left;
    return { page, left, right, listed, location };
  }

  it('consumes an armed Escape before the page can dismiss a dialog', () => {
    const { page } = picker();
    page.arm(true);
    const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    expect(document.dispatchEvent(event)).toBe(false);
    expect(page.armed()).toBe(false);
  });

  it('keeps the newest pointer on other exits and falls back when that pointer leaves', () => {
    const { page, location } = picker();
    const pointer = (type: string, pointerId: number, clientX = 0) =>
      document.dispatchEvent(new PointerEvent(type, { pointerId, clientX }));
    page.arm(true);
    pointer('pointermove', 1, 5);
    pointer('pointermove', 2, 15);
    pointer('pointerout', 1);
    expect(location()).toBe('11px');
    pointer('pointermove', 1, 5);
    pointer('pointercancel', 1);
    expect(location()).toBe('11px');
    pointer('pointerout', 2);
    expect(page.following()).toBe(false);
    expect(location()).toBeUndefined();
  });

  it.each(['refresh', 'background exit'])('releases a dropped foreground row on %s', (action) => {
    const { page, left, right, listed, location } = picker();
    page.outline({ subject: left }, 'left');
    page.outline({ subject: right }, 'right');
    expect(location()).toBe('11px');
    listed.delete(right);
    if (action === 'refresh') {
      page.refresh();
      expect(location()).toBe('1px');
      page.outline(null, 'left');
    } else page.outline(null, 'left');
    expect(page.following()).toBe(false);
    expect(location()).toBeUndefined();
  });
});
