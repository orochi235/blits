import { compile } from '@pg/blits/compile';
import type { Composition } from '@pg/blits/composition';
import { FRAME } from '@pg/blits/frame';
import { CHANNELS } from '@pg/blits/kit';
import { placedAnnouncements } from '@pg/blits/placed';
import { type Columns, Player, WINDOW } from '@pg/blits/player';
import { subjectsOf } from '@pg/blits/stage';
import { describe, expect, it, vi } from 'vitest';
import { comp as compOf, group, play, step, voice } from './helpers';

const c: Composition = {
  version: 1,
  title: 't',
  stage: { kind: 'dots', cols: 4, rows: 1 },
  length: 3000,
  levels: [{ name: 'k', value: 1, min: 0, max: 1 }],
  voices: [
    {
      id: 'sp',
      name: 'sp',
      hue: 0,
      start: 0,
      rate: 1,
      loop: true,
      weight: {
        code: 'slew((s, x) => (x.elapsed < 300 ? 0 : level("k")(s, x)), { riseMs: 400, fallMs: 400 })',
      },
      fade: {},
      patch: {
        kind: 'spring',
        channel: 'offset',
        opts: { to: { code: '(s) => [s.col * 20, 5]' }, from: [0, 0] },
      },
    },
  ],
};
const subjects = subjectsOf(c.stage);
const player = () => new Player(() => compile(c, subjects, { solos: true }), subjects);

/** Every channel's bits, so -0, NaN payloads and the last ulp all count. */
const bits = (cols: Columns) =>
  CHANNELS.map((k) => [...new BigUint64Array(cols[k].slice().buffer)].map((b) => b.toString(16)));

describe('Player', () => {
  it('keeps the published columns and reports distinct solo and full read errors', () => {
    const p = player();
    p.seek(700);
    const complete = bits(p.columns);
    const solo = p.built.solos.get('sp');
    if (!solo) throw new Error('missing solo');
    vi.spyOn(solo, 'pull').mockImplementation(() => {
      throw new Error('solo read');
    });
    vi.spyOn(p.built.mix, 'pull').mockImplementation((_subjects, out) => {
      (out as Columns).turn[0] = 999;
      throw new Error('full read');
    });
    p.sync(16);
    expect(bits(p.columns)).toEqual(complete);
    expect(p.built.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ voice: 'sp', error: 'solo read' }),
        expect.objectContaining({ voice: null, error: 'full read' }),
      ]),
    );
  });

  it('reports a failed picked-subject read without stopping playback', () => {
    const p = player();
    vi.spyOn(p.built.mix, 'probe').mockImplementation(() => {
      throw new Error('bad subject pose');
    });
    expect(() => p.pick(0)).not.toThrow();
    expect(() => p.sync(16)).not.toThrow();
    expect(p.built.errors).toContainEqual(expect.objectContaining({ error: 'bad subject pose' }));
    const { picked, samples } = p.getSnapshot();
    expect(picked).toBe(0);
    expect(samples.map((s) => s.t)).toEqual([0, 16]);
    expect(samples.every((s) => s.full === undefined && s.weights.size === 0)).toBe(true);
  });

  it('rejects invalid seek times without replacing the live build', () => {
    const p = player();
    p.seek(500);
    const built = p.built;
    for (const time of [-1, Number.NaN, Number.POSITIVE_INFINITY]) expect(p.seek(time)).toBe(false);
    expect(p.built).toBe(built);
    expect(p.t).toBe(500);
  });

  it('rebuilds a native rewind at the original host timestamp', () => {
    const p = player();
    for (const at of [100, 200, 300]) p.sync(at);
    expect(p.seek(150)).toBe(true);
    p.sync(316);
    expect(p.t).toBe(166);
    p.rebuild();
    expect(p.t).toBe(166);
    p.sync(332);
    expect(p.t).toBe(182);
  });

  it('rebuilds the new rate when a native seek forward restores it from the tape', () => {
    const p = player();
    for (const at of [100, 200, 300]) p.sync(at);
    p.setRate(2);
    p.sync(450);
    p.seek(200);
    expect(p.rate).toBe(1);
    p.seek(400);
    expect(p.rate).toBe(2);
    p.rebuild();
    expect(p.rate).toBe(2);
  });

  it('takes its lap ramp from the transport after a forward seek', () => {
    const p = player();
    p.built.transport.ramp(3, 1000);
    p.seek(500);
    const before = p.built.transport.ramping;
    expect(before?.to).toBe(3);
    expect(before?.left).toBeLessThan(1000);
    p.lap(400);
    expect(p.built.transport.ramping).toEqual(before);
  });

  it('scrubbing back over a spring and a slew weight lands on the pose playback showed, to the bit', () => {
    const live = player();
    live.seekBy = 'replay';
    const snaps = new Map<number, string[][]>();
    const offsets = new Map<number, number[]>();
    for (let f = 0; f <= 90; f++) {
      live.seek(f * FRAME);
      if (f % 15 === 0) {
        snaps.set(f, bits(live.columns));
        offsets.set(f, [...live.columns.offset]);
      }
    }
    // The weight is still 0 at frame 15 and mid-rise at 30, the spring mid-flight.
    expect(offsets.get(15)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(offsets.get(30)?.[7]).toBeGreaterThan(0);
    expect(offsets.get(30)?.[7]).toBeLessThan(5);
    for (const f of [60, 30, 45, 15, 0]) {
      live.seek(f * FRAME);
      expect(bits(live.columns)).toEqual(snaps.get(f));
    }
    const fresh = player();
    fresh.seek(60 * FRAME);
    expect(bits(fresh.columns)).toEqual(snaps.get(60));
  });

  it('seeking back with mix.seek lands near what playback showed, and says how sure it is', () => {
    const replay = player();
    replay.seekBy = 'replay';
    const seeker = player();
    seeker.pick(3);
    seeker.seekBy = 'seek';
    for (let f = 0; f <= 90; f++) {
      replay.seek(f * FRAME);
      seeker.seek(f * FRAME);
    }
    const at90 = [...replay.columns.offset];
    replay.seek(40 * FRAME);
    seeker.seek(40 * FRAME);
    expect(seeker.t).toBe(40 * FRAME);
    const want = [...replay.columns.offset];
    const got = [...seeker.columns.offset];
    for (let i = 0; i < want.length; i++) expect(got[i]).toBeCloseTo(want[i] as number, 6);
    // The weight reads a level when it runs, so it is an input, whose value blits holds.
    expect(seeker.doubts()).toMatchObject({ offset: 'held', scale: 'exact' });
    for (let f = 41; f <= 90; f++) seeker.seek(f * FRAME);
    const back = [...seeker.columns.offset];
    for (let i = 0; i < at90.length; i++) expect(back[i]).toBeCloseTo(at90[i] as number, 6);
  });

  it('a live change survives a seek back by mix.seek, and plays again going forward', () => {
    const p = player();
    p.seekBy = 'seek';
    p.seek(30 * FRAME);
    p.live('sp', (h) => {
      h.weight = 0;
    });
    p.seek(40 * FRAME);
    expect(p.built.handles.get('sp')?.weight).toBe(0);
    p.seek(20 * FRAME);
    expect(p.built.handles.get('sp')?.weight).toBe(1);
    expect(p.livened).toBe(false);
    expect(p.liveAhead).toBe(true);
    p.seek(40 * FRAME);
    expect(p.built.handles.get('sp')?.weight).toBe(0);
    expect(p.livened).toBe(true);
  });

  it('leaves live status alone when a completed voice cannot take a change', () => {
    const finite = compOf([
      voice({
        id: 'finite',
        loop: 1,
        patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { glow: 1 } }] },
      }),
    ]);
    const p = new Player((listed) => compile(finite, subjects, { listed }), subjects);
    play(p, 500);
    expect(p.handleOf('finite')?.state).toBe('done');
    const act = vi.fn();
    p.live('finite', act);
    p.liveRate('finite', 0.5);
    expect(act).not.toHaveBeenCalled();
    expect(p.livened).toBe(false);
    expect(p.liveAhead).toBe(false);
  });

  it('steps back to a retained frame and falls back to an interval after a jump', () => {
    const p = player();
    p.sync(0);
    p.setRate(0.5);
    p.sync(FRAME);
    const first = p.t;
    p.sync(2 * FRAME);
    expect(p.stepTime(-1)).toBe(first);
    p.seek(p.stepTime(-1));
    expect(p.stepTime(-1)).toBeCloseTo(0);
    expect(p.stepTime(1)).toBeCloseTo(first + FRAME / 2);

    const held = player();
    held.setRate(0);
    held.seek(1000);
    expect(held.stepTime(-1)).toBeCloseTo(1000 - FRAME);
    expect(held.stepTime(1)).toBeCloseTo(1000 + FRAME);
  });

  it("runs at the transport's rate, which every mix shares, a seek ahead jumps at 0, and a rebuild keeps", () => {
    const p = player();
    play(p, 300);
    p.setRate(0.5);
    expect(p.rate).toBe(0.5);
    for (const m of [p.built.mix, ...p.built.solos.values()]) expect(m.rate).toBe(0.5);
    const t = p.t;
    step(p, 6);
    expect(p.t).toBeCloseTo(t + 3 * FRAME, 9);
    p.rebuild(c.levels);
    expect(p.rate).toBe(0.5);
    expect(p.t).toBeCloseTo(t + 3 * FRAME, 9);
    p.setRate(0);
    const held = p.t;
    step(p, 5);
    expect(p.t).toBe(held);
    expect(p.seek(held + 100)).toBe(true);
    expect(p.t).toBe(held + 100);
    step(p, 5);
    expect(p.t).toBe(held + 100);
  });

  it('a seek back restores the rate recorded then, and a lap keeps the rate it ends at', () => {
    const p = player();
    play(p, 300);
    p.setRate(2);
    play(p, 600);
    p.seek(200);
    expect(p.rate).toBe(1);
    p.seek(400);
    expect(p.rate).toBe(2);
    p.seek(3000);
    p.lap(3000);
    expect(p.t).toBe(0);
    expect(p.rate).toBe(2);
  });

  it('a ramp under way at the end of a lap runs on through the next', () => {
    for (const seekBy of ['seek', 'replay'] as const) {
      const p = player();
      p.seekBy = seekBy;
      play(p, 2900);
      p.setRate(3, 1000);
      while (p.t < 3000) step(p);
      const rate = p.rate;
      expect(rate).toBeGreaterThan(1);
      expect(rate).toBeLessThan(3);
      p.lap(3000);
      expect(p.rate).toBeCloseTo(rate, 9);
      step(p, 60);
      expect(p.rate).toBe(3);
    }
  });

  it('a lap drops rate changes that cancelled out within the lap before', () => {
    const p = player();
    play(p, 500);
    p.setRate(0.5);
    play(p, 1000);
    p.setRate(1);
    play(p, 3000);
    p.lap(3000);
    while (p.t < 1500) {
      step(p);
      expect(p.rate).toBe(1);
    }
  });

  it('a scrub back by replay while playing plays on from where it lands', () => {
    const p = player();
    p.seekBy = 'replay';
    play(p, 1000);
    const host = p.host;
    p.seek(900);
    // The replay's syncs were at the record's host times; the next real frame is one past the last.
    p.sync(host + FRAME);
    expect(p.t).toBeCloseTo(900 + FRAME, 6);
    expect(p.following).toBe(false);
    p.sync(host + 2 * FRAME);
    expect(p.t).toBeCloseTo(900 + 2 * FRAME, 6);
  });

  it('a replay at each lap and edit plays straight on, holding no frame', () => {
    const p = player();
    p.seekBy = 'replay';
    play(p, 2000);
    const host = p.host;
    const t = p.t;
    p.rebuild();
    p.sync(host + FRAME);
    expect(p.t).toBeCloseTo(t + FRAME, 6);
    p.lap(2000);
    const at = p.t;
    p.sync(host + 2 * FRAME);
    expect(p.t).toBeCloseTo(at + FRAME, 6);
  });

  it('a frame after a rebase follows the score rather than reading as moved elsewhere', () => {
    const p = player();
    play(p, 500);
    p.rebase();
    p.sync(p.host + FRAME);
    expect(p.following).toBe(false);
  });

  it('a rebase still counts when a rate change comes before the next frame', () => {
    const p = player();
    play(p, 500);
    p.rebase();
    p.setRate(0.5);
    p.sync(p.host + FRAME);
    expect(p.following).toBe(false);
  });

  it('a replayed lap reads as following on the frame after it', () => {
    const p = player();
    p.seekBy = 'replay';
    play(p, 2000);
    p.lap(2000);
    step(p);
    expect(p.following).toBe(false);
  });

  it('a scrub back replays a moved level at its current value', () => {
    const moved = player();
    moved.seekBy = 'replay';
    moved.setLevel('k', 0.5);
    moved.seek(40 * FRAME);
    const want = bits(moved.columns);
    moved.seek(10 * FRAME);
    moved.seek(40 * FRAME);
    expect(bits(moved.columns)).toEqual(want);
    const still = player();
    still.seek(40 * FRAME);
    expect(bits(still.columns)).not.toEqual(want);
  });

  it('redraws the paused stage and plots when a live level changes', () => {
    const comp: Composition = {
      ...c,
      voices: c.voices.map((v) => ({ ...v, weight: { code: 'level("k")' } })),
    };
    const p = new Player(() => compile(comp, subjects, { solos: true }), subjects);
    p.pick(1);
    p.seek(750);
    const before = p.columns.offset[2] as number;
    expect(before).toBeGreaterThan(0);
    p.setLevel('k', 0);
    expect(p.t).toBe(750);
    expect(p.columns.offset[2]).toBe(0);
    expect(p.getSnapshot().samples.at(-1)?.weights.get('sp')).toBe(0);
  });

  it('an edit to a level drops its slider move; an unchanged level keeps it', () => {
    let comp = c;
    const p = new Player(() => compile(comp, subjects, { solos: true }), subjects);
    const at = (k: number) => {
      const q = player();
      q.setLevel('k', k);
      q.seek(40 * FRAME);
      return bits(q.columns);
    };
    p.rebuild(comp.levels);
    p.setLevel('k', 0.5);
    p.seek(40 * FRAME);
    comp = { ...comp, title: 'renamed' };
    p.rebuild(comp.levels);
    expect(bits(p.columns)).toEqual(at(0.5));
    comp = { ...comp, levels: [{ name: 'k', value: 0.25, min: 0, max: 1 }] };
    p.rebuild(comp.levels);
    expect(p.moved.has('k')).toBe(false);
    expect(bits(p.columns)).toEqual(at(0.25));
    p.setLevel('k', 0.5);
    comp = { ...comp, levels: [] };
    p.rebuild(comp.levels);
    comp = { ...comp, levels: [{ name: 'k', value: 0.25, min: 0, max: 1 }] };
    p.rebuild(comp.levels);
    expect(bits(p.columns)).toEqual(at(0.25));
  });

  it('clamps a live level when the authored limits narrow', () => {
    let comp = c;
    const p = new Player(() => compile(comp, subjects), subjects, { levels: comp.levels });
    p.setLevel('k', 0.5);
    comp = { ...comp, levels: [{ name: 'k', value: 1, min: 0.75, max: 1 }] };
    p.rebuild(comp.levels);
    expect(p.moved.get('k')).toBe(0.75);
  });

  it('a player taking over keeps the playhead and moves, unless the level was edited', () => {
    const old = new Player(() => compile(c, subjects), subjects, { levels: c.levels });
    old.setLevel('k', 0.5);
    old.seek(40 * FRAME);
    const same = new Player(() => compile(c, subjects), subjects, { levels: c.levels, from: old });
    expect(same.t).toBe(old.t);
    expect(same.moved.get('k')).toBe(0.5);
    expect(bits(same.columns)).toEqual(bits(old.columns));
    const levels = [{ name: 'k', value: 0.25, min: 0, max: 1 }];
    const edited = new Player(() => compile(c, subjects), subjects, { levels, from: old });
    expect(edited.moved.has('k')).toBe(false);
  });

  it('a player taking over keeps the booker tag of the one it replaces', () => {
    const old = new Player(() => compile(c, subjects), subjects, { levels: c.levels });
    old.events.tag = 'lead';
    const next = new Player(() => compile(c, subjects), subjects, { levels: c.levels, from: old });
    expect(next.events.tag).toBe('lead');
  });

  it('clamps the playhead to the new length on a rebuild or stage replacement', () => {
    let comp = c;
    const build = () => compile(comp, subjects);
    const p = new Player(build, subjects, { levels: comp.levels });
    p.seek(750);
    comp = { ...comp, length: 500 };
    const next = new Player(build, subjects, { levels: comp.levels, from: p, length: comp.length });
    p.rebuild(comp.levels, comp.length);
    expect(p.t).toBe(500);
    expect(next.t).toBe(500);
  });

  it('rebuild keeps the playhead and the pose', () => {
    const p = player();
    p.seek(500);
    const t = p.t;
    const want = bits(p.columns);
    p.rebuild();
    expect(p.t).toBe(t);
    expect(bits(p.columns)).toEqual(want);
  });

  it('a solo pulls one voice', () => {
    const p = player();
    p.seek(400);
    const out = Player.columnsFor(subjects.length);
    p.solo('sp', out);
    expect(bits(out)).toEqual(bits(p.columns));
  });

  it('a live retarget reaches the full mix and the solo, and a seek back by replay or a rebuild drops it', () => {
    const p = player();
    p.seekBy = 'replay';
    p.seek(1500);
    const plain = player();
    plain.seek(1500);
    const before = [...p.columns.offset];
    p.live('sp', (_, patch) => {
      for (const s of subjects)
        (patch as unknown as { to(s: unknown, v: number[]): void }).to(s, [0, 80]);
    });
    expect(p.livened).toBe(true);
    p.seek(2500);
    plain.seek(2500);
    expect(p.columns.offset[1]).toBeGreaterThan(40);
    const solo = Player.columnsFor(subjects.length);
    p.solo('sp', solo);
    expect(bits(solo)).toEqual(bits(p.columns));
    p.seek(1500);
    expect(p.livened).toBe(false);
    expect([...p.columns.offset]).toEqual(before);
    p.live('sp', (h) => {
      h.weight = 0;
    });
    p.rebuild();
    expect(p.livened).toBe(false);
    p.seek(2500);
    expect(bits(p.columns)).toEqual(bits(plain.columns));
  });

  it('a live fade reaches the voice in every solo, so one anchored to its end starts there too', () => {
    const keysVoice = (id: string, delta: Record<string, number>) => ({
      id,
      name: id,
      hue: 0,
      start: 0,
      rate: 1,
      loop: true as const,
      weight: 1,
      fade: { out: 300 },
      patch: { kind: 'keys' as const, period: 1000, stops: [{ at: 0, delta }] },
    });
    const comp: Composition = {
      ...c,
      levels: [],
      voices: [
        keysVoice('b', { turn: 30 }),
        { ...keysVoice('x', { glow: 0.7 }), anchor: { start: { after: 'b' } } },
      ],
    };
    const p = new Player(() => compile(comp, subjects, { solos: true }), subjects);
    p.seek(500);
    p.live('b', (h) => h.fade());
    p.seek(1500);
    const solo = Player.columnsFor(subjects.length);
    p.solo('x', solo);
    expect(p.columns.glow[0]).toBeGreaterThan(0);
    expect(bits({ ...solo, turn: p.columns.turn })).toEqual(bits(p.columns));
  });

  it('a live change to a group reaches its handle in the full mix and every solo, weight included', () => {
    const keys = (id: string, delta: Record<string, number>) =>
      voice({ id, patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta }] } });
    const g = {
      ...compOf(
        [{ ...keys('a', { glow: 0.7 }), owner: 'o' }, keys('b', { turn: 30 })],
        [group({ id: 'o' })],
      ),
      stage: c.stage,
    };
    const p = new Player(() => compile(g, subjects, { solos: true }), subjects);
    p.seek(500);
    expect(p.handleOf('o')).toBe(p.built.groupHandles.get('o'));
    const heard: boolean[] = [];
    const full: boolean[] = [];
    p.live('o', (h, patch, loud, main) => {
      expect(patch).toBeUndefined();
      heard.push(loud);
      full.push(main);
      h.weight = 0;
    });
    expect(heard).toEqual([true, true, true]);
    expect(full).toEqual([true, false, false]);
    p.seek(1000);
    expect(p.columns.glow[0]).toBe(0);
    expect(p.columns.turn[0]).toBeGreaterThan(0);
    const solo = Player.columnsFor(subjects.length);
    p.solo('a', solo);
    expect(solo.glow[0]).toBe(0);
  });

  it("records each group's weightOf beside its voices'", () => {
    const g = {
      ...compOf(
        [
          {
            ...voice({ id: 'a', patch: { kind: 'keys', period: 1000, stops: [] } }),
            owner: 'o',
          },
        ],
        [group({ id: 'o', weight: 0.5 })],
      ),
      stage: c.stage,
    };
    const p = new Player(() => compile(g, subjects, { solos: true }), subjects);
    p.pick(0);
    p.seek(500);
    const last = p.getSnapshot().samples.at(-1);
    expect(last?.weights.get('o')).toBe(0.5);
    expect(last?.weights.get('a')).toBe(0.5);
  });

  it('records the picked subject through play, a seek back and a rebuild, keeping the last window', () => {
    const p = player();
    p.seekBy = 'replay';
    const seen: number[] = [];
    const stop = p.subscribe(() => seen.push(p.getSnapshot().samples.length));
    p.pick(1);
    play(p, 4000);
    const h = p.getSnapshot();
    expect(h.picked).toBe(1);
    expect(h.samples[h.samples.length - 1]?.t).toBe(p.t);
    expect((h.samples[0]?.t ?? 0) >= p.t - WINDOW).toBe(true);
    const last = h.samples[h.samples.length - 1];
    expect(last?.solos.get('sp')?.offset).toEqual(last?.full?.offset);
    expect(last?.weights.get('sp')).toBeGreaterThan(0);
    p.seek(1000);
    const back = p.getSnapshot().samples;
    expect(back.at(-1)?.t).toBe(1000);
    expect(back.every((x) => x.t <= 1000)).toBe(true);
    expect(back.length).toBeGreaterThan(Math.floor(1000 / FRAME) - 1);
    const before = p.getSnapshot();
    p.rebuild();
    expect(p.getSnapshot()).not.toBe(before);
    expect(p.getSnapshot().samples.map((x) => x.full?.offset)).toEqual(
      before.samples.map((x) => x.full?.offset),
    );
    stop();
    expect(seen.length).toBeGreaterThan(2);
  });

  it('carries the history on through a lap, its clock still rising', () => {
    const p = player();
    p.pick(0);
    play(p, c.length + 5 * FRAME);
    const before = p.getSnapshot().samples;
    p.lap(c.length);
    const after = p.getSnapshot().samples;
    const times = after.map((s) => s.t);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(after.at(-1)?.t).toBeCloseTo(c.length + p.t, 6);
    expect(after[0]?.t).toBeGreaterThanOrEqual((after.at(-1)?.t ?? 0) - WINDOW);
    expect(before).toContain(after[0]);
  });
});

it('refreshes the columns and plots after an immediate live change while paused', () => {
  const source = compOf([
    voice({
      id: 'lit',
      loop: true,
      patch: { kind: 'keys', period: 1000, stops: [{ at: 0, delta: { glow: 1 } }] },
    }),
  ]);
  const p = new Player((listed) => compile(source, subjects, { listed }), subjects);
  p.pick(0);
  expect(p.columns.glow[0]).toBe(1);
  const before = p.t;
  p.live('lit', (h) => {
    h.weight = 0;
  });
  expect(p.t).toBe(before);
  expect(p.columns.glow[0]).toBe(0);
  expect(p.getSnapshot().samples.at(-1)?.full?.glow).toBe(0);
  p.list(false);
});

it('keeps following an external seek at an endpoint while the clock stands still', () => {
  const p = player();
  p.setRate(0);
  p.built.transport.seek(c.length);
  step(p);
  expect(p.following).toBe(true);
  step(p, 3);
  expect(p.following).toBe(true);
  expect(p.t).toBe(c.length);
  p.setRate(1);
  step(p);
  expect(p.following).toBe(false);
  p.list(false);
});

it('corrects playback overshoot without rebuilding by the user’s scrub policy', () => {
  const p = player();
  p.seekBy = 'replay';
  p.seek(550);
  const handle = p.handleOf('sp');
  p.live('sp', (h) => {
    h.weight = 0;
  });
  p.seek(600);
  p.finishAt(599);
  expect(p.t).toBe(599);
  expect(p.handleOf('sp')).toBe(handle);
  expect(handle?.weight).toBe(0);
  expect(p.livened).toBe(true);
  p.list(false);
});

it('includes all the loops crossed between two frames in plot time', () => {
  const p = player();
  p.pick(0);
  p.setRate(4);
  step(p);
  const elapsed = p.t;
  expect(elapsed).toBeGreaterThan(60);
  p.lap(10);
  expect(p.t).toBeCloseTo(elapsed % 10, 9);
  expect(p.getSnapshot().samples.at(-1)?.t).toBeCloseTo(elapsed, 9);
  p.list(false);
});

it('grows ordered color buffers through edits and retains capacity on a narrower rule', () => {
  const colored = Array.from({ length: 6 }, (_, i) =>
    voice({
      id: `color-${i}`,
      patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { color: 0xff0000 + i } }] },
    }),
  );
  let c = compOf(colored.slice(0, 5));
  const p = new Player(() => compile(c, subjects, { solos: true, listed: false }), subjects);
  c = { ...c, rules: { color: { rule: 'overlay', type: 'color' } } };
  p.rebuild();
  expect(p.columns.color[1]).toBe(5);
  expect(p.built.errors).toEqual([]);
  c = { ...c, voices: colored };
  p.rebuild();
  expect(p.columns.color[1]).toBe(6);
  expect(p.built.errors).toEqual([]);
  const capacity = p.columns.color.length;
  c = { ...c, rules: {} };
  p.rebuild();
  expect(p.colorAxes).toBe(p.built.colorAxes);
  expect(p.columns.color.length).toBe(capacity);
  expect(p.built.errors).toEqual([]);
});

it('keeps an authored mark landing after the engine lets go of the announcement', () => {
  const c = { ...compOf([]), length: 500, announced: [{ name: 'beat', at: 100 }] };
  const p = new Player(() => compile(c, subjects, { listed: false }), subjects);
  p.sync(100);
  expect([...placedAnnouncements(p.built).values()]).toEqual([{ host: 100, at: 100 }]);
  for (let host = 200; host <= 3000; host += 100) p.sync(host);
  expect(p.built.mix.marks(-Infinity, Infinity).some((m) => m.name === 'beat')).toBe(false);
  expect([...placedAnnouncements(p.built).values()]).toEqual([{ host: 100, at: 100 }]);
  p.rebuild();
  expect([...placedAnnouncements(p.built).values()]).toEqual([{ host: 100, at: 100 }]);
});

it.each(['seek', 'replay'] as const)(
  'keeps playback gain across a lap by %s and a rebuild',
  (seekBy) => {
    const p = player();
    p.seekBy = seekBy;
    p.setPlaybackGain(0.25);
    for (let host = 100; host <= 500; host += 100) p.sync(host);
    p.lap(400);
    expect(p.built.mix.gain).toBe(0.25);
    expect([...p.built.solos.values()].map((mix) => mix.gain)).toEqual([0.25]);
    p.setPlaybackGain(0);
    p.rebuild();
    expect(p.built.mix.gain).toBe(0);
    expect([...p.built.solos.values()].map((mix) => mix.gain)).toEqual([0]);
    p.list(false);
  },
);

it('publishes a lap only after restoring the plot history', () => {
  const p = player();
  p.seekBy = 'replay';
  p.pick(0);
  for (let t = 20; t <= 1000; t += 20) p.sync(t);
  const first = p.getSnapshot().samples[0]?.t;
  const published: (number | undefined)[] = [];
  p.subscribe(() => published.push(p.getSnapshot().samples[0]?.t));
  p.lap(1000);
  expect(published).toEqual([first]);
  p.list(false);
});

it('restores the authored value when releasing an unrecorded level', () => {
  const score = compOf([
    voice({
      id: 'a',
      patch: {
        kind: 'fn',
        period: 1000,
        writes: ['turn'],
        at: '(p, s, x) => ({ turn: level("k")(s, x) })',
      },
    }),
  ]);
  score.levels = c.levels;
  const p = new Player(() => compile(score, subjects), subjects);
  p.sync(100);
  expect(p.columns.turn[0]).toBe(1);
  p.setLevel('k', 0);
  p.sync(120);
  expect(p.columns.turn[0]).toBe(0);
  p.release('k');
  p.sync(140);
  expect(p.columns.turn[0]).toBe(1);
  p.list(false);
});

it('rebuilds with the rate a sync plays again after rewinding', () => {
  const p = player();
  for (const at of [100, 200, 300]) p.sync(at);
  p.setRate(2);
  p.sync(450);
  p.seek(200);
  p.sync(600);
  expect(p.rate).toBe(2);
  const t = p.t;
  p.rebuild();
  expect(p.rate).toBe(2);
  expect(p.t).toBeCloseTo(t);
  p.list(false);
});

it('retains the frames that ran recorded level changes before an old replay scrub', () => {
  const score = {
    ...c,
    levels: [
      {
        name: 'k',
        value: 1,
        min: 0,
        max: 1,
        moves: [
          { at: 400, value: 0 },
          { at: 550, value: 1 },
        ],
      },
    ],
  };
  const p = new Player(() => compile(score, subjects), subjects, { levels: score.levels });
  p.seekBy = 'replay';
  let pose = 0;
  for (let t = 20; t <= 9000; t += 20) {
    p.sync(t);
    if (t === 700) pose = p.columns.offset[2] as number;
  }
  expect(pose).not.toBe(0);
  p.rebuild();
  p.seek(700);
  expect(p.columns.offset[2]).toBe(pose);
  p.list(false);
});

it('rebuilds with the remainder of a ramp restored by a rewind', () => {
  const p = player();
  p.sync(100);
  p.setRate(2, 400);
  for (const at of [200, 300, 400, 500, 600]) p.sync(at);
  p.seek(300);
  const remaining = p.built.transport.ramping;
  expect(remaining?.to).toBe(2);
  expect(remaining?.left).toBeGreaterThan(0);
  p.rebuild();
  expect(p.built.transport.ramping?.to).toBe(2);
  expect(p.built.transport.ramping?.left).toBeCloseTo(remaining?.left ?? 0);
  for (let i = 0; i < 5; i++) p.sync(p.host + 100);
  expect(p.rate).toBe(2);
  p.list(false);
});

it('grows the full and solo color columns on a same-stage rebuild', () => {
  const score = compOf(
    Array.from({ length: 4 }, (_, i) =>
      voice({
        id: `color-${i}`,
        patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { color: 0xff0000 + i } }] },
      }),
    ),
  );
  score.rules = { color: { rule: 'overlay', type: 'color' } };
  const p = new Player(() => compile(score, subjects, { solos: true }), subjects);
  score.voices.push(
    voice({
      id: 'color-4',
      patch: { kind: 'keys', period: 100, stops: [{ at: 0, delta: { color: 0xff0004 } }] },
    }),
  );
  p.rebuild();
  expect(p.columns.color.length).toBeGreaterThanOrEqual(subjects.length * p.built.colorAxes);
  expect(p.built.errors).toEqual([]);
  expect(p.columns.color[1]).toBe(5);
  p.list(false);
});

it('tells jump listeners once of a clock moved outside the player, and of the seek after it', async () => {
  const p = player();
  for (const at of [100, 200, 300]) p.sync(at);
  const jumps: [number, number][] = [];
  p.onJump((from, to) => jumps.push([from, to]));
  p.built.transport.seek(100);
  p.seek(200);
  await Promise.resolve();
  expect(jumps).toEqual([
    [300, 100],
    [100, 200],
  ]);
  p.list(false);
});
