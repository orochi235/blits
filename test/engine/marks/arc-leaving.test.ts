import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import type { Mixer } from '../../../src/engine/mix/mixer.js';
import type { ArcHandle, Handle } from '../../../src/types.js';
import { keys } from '../../../src/values/motion/patch.js';
import { at, type M, make, marksOf, type Pose, part, type Row, r } from '../../arc-fixtures.js';

const history = { ms: 10_000, tape };

/** Syncs to `to`, in one frame or a frame every ms, from `from`. */
const run = (m: M, from: number, to: number, fine: boolean) => {
  if (fine) for (let t = from + 1; t < to; t++) m.sync(t);
  m.sync(to);
};

const cases = [true, false].flatMap((fine) => [true, false].map((kept) => ({ fine, kept })));

/** An arc's `end`, which a mix with no history lists until the arc is gone. */
describe.each(cases)('an arc its clock takes out (fine $fine, history $kept)', ({ fine, kept }) => {
  const arcAt50 = (own: Parameters<M['arc']>[0] = { active: { patch: part('b', 300) } }) => {
    const m = make(kept ? { history } : {});
    const owner = m.owns({});
    // Keeps the owner in the mix once the arc has gone.
    m.cue({ owner, patch: part('a', 100), loop: true });
    const h: ArcHandle<Row> = m.arc({ name: 'arc', owner, ...own } as Parameters<M['arc']>[0]);
    m.sync(50);
    return { m, h, owner };
  };

  it('leaves where it dips back through its start, and does not play again', async () => {
    for (const whose of ['own', 'owner'] as const) {
      const { m, h, owner } = arcAt50();
      const clock = whose === 'own' ? h : owner;
      clock.rate = -1;
      clock.ramp(1, 240);
      const end = marksOf(m, 'arc').end as number;
      // Back 50 ms by a ramp that would take it back 60.
      expect(end).toBeCloseTo(50 + 120 - Math.sqrt(120 * 20), 2);
      run(m, 50, 290, fine);
      expect(h.state).toBe('done');
      await expect(h.played).resolves.toBe(true);
      if (kept) expect(marksOf(m, 'arc').end).toBe(end);
    }
  });

  it('leaves where a ramp stops at its start', () => {
    const { m, h } = arcAt50();
    h.rate = -1;
    h.ramp(0, 100);
    run(m, 50, 200, fine);
    expect(h.state).toBe('done');
    if (kept) expect(marksOf(m, 'arc').end).toBe(150);
  });

  it('stays at its start where it has stood since its cue', () => {
    const m = make(kept ? { history } : {});
    const h = m.arc({ active: { patch: part('b', 300) }, rate: 0 });
    run(m, 0, 40, fine);
    expect(h.state).toBe('live');
    h.rate = -1;
    m.sync(41);
    expect(h.state).toBe('done');
  });

  it('is played where it ran back to its start before a fade ended', async () => {
    const { m, h } = arcAt50();
    h.fade({ over: 150 });
    h.rate = -1;
    run(m, 50, 220, fine);
    await expect(h.played).resolves.toBe(true);
    if (kept) expect(marksOf(m, 'arc').end).toBe(100);
  });

  it('is played where it left before a fade set for later', async () => {
    const { m, h } = arcAt50({ active: { patch: part('b', 100) } });
    h.ramp(-1, 240);
    h.fade({ at: 200, over: 300 });
    const { out, end } = marksOf(m, 'arc');
    expect(out).toBe(end);
    run(m, 50, 220, fine);
    expect(h.state).toBe('done');
    await expect(h.played).resolves.toBe(true);
  });

  it('keeps out a part its clock went past before turning', () => {
    const m = make(kept ? { history } : {});
    const h = m.arc({
      enter: { patch: part('a', 100) },
      active: { patch: part('b', 400) },
    });
    m.sync(50);
    h.ramp(-1, 240);
    run(m, 50, 240, fine);
    // Under history a part stays with its arc, and comes back.
    expect(at(m, 240)[0]).toBe(kept ? 1 : 0);
  });
});

it('lists no mark of a reversing arc that falls after it is back at its start', () => {
  const m = make();
  const h = m.arc({ name: 'arc', active: { patch: part('b', 500) }, fade: { in: 300 } });
  m.sync(50);
  h.rate = -1;
  h.fade({ at: 150, over: 0 });
  expect(marksOf(m, 'arc')).toEqual({ start: 0, end: 100 });
});

it('predicts the return of an arc whose ramp has yet to turn it', () => {
  const m = make();
  const h = m.arc({ name: 'arc', active: { patch: part('b', 500) } });
  m.sync(50);
  h.ramp(-1, 100);
  expect(marksOf(m, 'arc').end).toBe(200);
});

describe('a part’s end under reduced motion', () => {
  const blended = (reduce: () => boolean) => {
    const m = make({ history, reduce });
    m.arc({
      name: 'arc',
      enter: {
        name: 'enter',
        score: 's',
        patch: part('a', 300),
        duration: 100,
        marks: { inside: 115 },
      },
      active: { patch: part('b', 300) },
      blend: 40,
    });
    return m;
  };

  /** From the enter's start, which a seek of the mix moves on the host's clock. */
  const lasts = (m: M) => {
    const { start, end } = marksOf(m, 'enter');
    return (end as number) - (start as number);
  };

  it('goes by the host’s answer now while ahead, for marks and anchors alike', () => {
    let reduced = false;
    const m = blended(() => reduced);
    m.sync(50);
    expect(marksOf(m, 'enter').end).toBe(120);
    reduced = true;
    expect(marksOf(m, 'enter').end).toBe(100);
    const after = { name: 'enter', score: 's' };
    m.cue({ name: 'next', patch: part('c', 100), anchor: { start: { after } } });
    m.sync(105);
    m.sync(110);
    expect(marksOf(m, 'enter').end).toBe(100);
    expect(marksOf(m, 'next').start).toBe(100);
  });

  it('keeps the end it had once past, through a toggle, a seek back and a replay', () => {
    let reduced = false;
    const m = blended(() => reduced);
    m.sync(50);
    m.sync(125);
    expect(marksOf(m, 'enter')).toMatchObject({ inside: 115, end: 120 });
    reduced = true;
    m.sync(130);
    m.sync(200);
    expect(marksOf(m, 'enter')).toMatchObject({ inside: 115, end: 120 });
    reduced = false;
    m.sync(210);
    m.seek(140);
    expect(lasts(m)).toBe(120);
    // The seek back asks again, as ever, and what it goes past from there is by that answer.
    m.seek(60);
    reduced = true;
    expect(lasts(m)).toBe(100);
  });

  it('ends where a switch to reduced motion cut its blend short', () => {
    let reduced = false;
    const m = blended(() => reduced);
    m.sync(110);
    reduced = true;
    m.sync(130);
    expect(marksOf(m, 'enter').end).toBe(110);
  });
});

describe('a release', () => {
  const held = (exit: boolean, blend = 0) => {
    const m = make({ history });
    const h = m.arc({
      name: 'arc',
      active: { name: 'active', patch: part('b', 100), loop: false },
      ...(exit && { exit: { name: 'exit', patch: part('c', 100) } }),
      hold: 'open',
      blend,
    });
    return { m, h };
  };

  it('ends a paused arc when it was made, not when the clock stopped', () => {
    for (const asleep of [false, true]) {
      const { m, h } = held(false);
      m.sync(100);
      h.rate = 0;
      m.sync(300);
      if (asleep) expect(m.inert).toBe(true);
      else m.cue({ patch: part('a', 50), loop: true });
      if (!asleep) m.sync(301);
      h.release();
      const now = asleep ? 400 : 301;
      if (!asleep) expect(marksOf(m, 'arc')).toMatchObject({ coast: 301, out: 301, end: 301 });
      m.sync(400);
      expect(h.state).toBe('done');
      expect(marksOf(m, 'arc')).toMatchObject({ coast: now, out: now, end: now });
      expect(marksOf(m, 'active').end).toBe(now);
    }
  });

  it('starts a paused arc’s exit when it was made, and plays it as the clock runs on', () => {
    const { m, h } = held(true);
    m.sync(100);
    h.rate = 0;
    m.cue({ patch: part('a', 50), loop: true });
    m.sync(300);
    h.release();
    expect(marksOf(m, 'arc')).toMatchObject({ coast: 300, out: 300 });
    expect(marksOf(m, 'exit').start).toBe(300);
    expect(marksOf(m, 'active').end).toBe(300);
    m.sync(400);
    h.rate = 1;
    expect(marksOf(m, 'arc')).toMatchObject({ coast: 300, end: 500 });
    expect(at(m, 450).slice(1)).toEqual([0, 1]);
    // Put back by its handle, it comes to the same place on its clock again.
    h.seek(50);
    expect(marksOf(m, 'arc')).toMatchObject({ coast: 500, out: 500, end: 600 });
    expect(marksOf(m, 'exit').start).toBe(500);
  });

  it('ends an arc on its way back when it was made', () => {
    const { m, h } = held(false);
    m.sync(200);
    h.rate = -1;
    m.sync(250);
    h.release();
    expect(marksOf(m, 'arc')).toMatchObject({ coast: 250, out: 250, end: 250 });
    m.sync(260);
    expect(h.state).toBe('done');
    expect(marksOf(m, 'arc').end).toBe(250);
  });

  it('ends at release while reversing inside the enter with no exit', async () => {
    const m = make({ history });
    const h = m.arc({ name: 'arc', enter: { patch: part('a', 100) }, hold: 'open' });
    at(m, 150);
    h.rate = -1;
    at(m, 225);
    h.release();
    expect(marksOf(m, 'arc')).toMatchObject({ coast: 225, out: 225, end: 225 });
    m.sync(230);
    expect(h.state).toBe('done');
    await expect(h.played).resolves.toBe(true);
  });

  it('dates a reversing release’s exit at its next forward crossing', () => {
    const { m, h } = held(true);
    at(m, 100);
    h.rate = -1;
    at(m, 120);
    h.release();
    expect(marksOf(m, 'exit').start).toBeUndefined();
    h.ramp(1, 40);
    expect(marksOf(m, 'exit').start).toBe(160);
    expect(at(m, 170)[2]).toBe(1);
  });

  it('reaches no exit on its way back to the start', () => {
    const { m, h } = held(true, 40);
    m.sync(200);
    h.rate = -1;
    m.sync(250);
    h.release();
    expect(marksOf(m, 'arc')).toEqual({ start: 0, in: 0, end: 400 });
    m.sync(410);
    expect(marksOf(m, 'arc').end).toBe(400);
  });

  it('is taken back by a seek of the mix to before it', () => {
    const { m, h } = held(false);
    m.cue({ patch: part('a', 50), loop: true });
    m.sync(100);
    h.rate = 0;
    m.sync(200);
    m.sync(300);
    h.release();
    m.sync(310);
    m.seek(200);
    expect(marksOf(m, 'arc').end).toBeUndefined();
    expect(h.state).toBe('live');
  });
});

describe('a fade begun as an arc blends', () => {
  const three = (opts: Parameters<typeof make>[0], hold = 200) => {
    const m = make(opts);
    const h = m.arc({
      name: 'arc',
      enter: { name: 'enter', patch: part('a', 100) },
      active: { name: 'active', patch: part('b', 300) },
      exit: { name: 'exit', patch: part('c', 100) },
      hold,
      blend: 100,
    });
    return { m, h };
  };

  it.each([true, false])('fades from the pose it shows, history %s', (kept) => {
    // Into the active, then into the exit, on either side of each boundary.
    for (const cut of [60, 90, 110, 140, 260, 290, 310]) {
      const { m, h } = three(kept ? { history } : {});
      const shown = at(m, cut);
      h.fade({ over: 1e6 });
      expect(at(m, cut)).toEqual(shown);
      const next = at(m, cut + 1);
      for (const [i, w] of shown.entries())
        expect(Math.abs((next[i] as number) - w)).toBeLessThan(0.02);
    }
  });

  it('plays on the part it was blending into, and none after', () => {
    const { m, h } = three({}, 100);
    at(m, 90);
    h.fade({ over: 1e6 });
    expect(at(m, 100)).toEqual([0.5, 0.5, 0]);
    expect(marksOf(m, 'enter').end).toBe(150);
    expect(at(m, 400)).toEqual([0, 1, 0]);
  });

  it('keeps an exit it began to blend in, and leaves with it', () => {
    const { m, h } = three({});
    h.fade({ at: 260, over: 1000 });
    const planned = marksOf(m, 'arc');
    expect(planned).toMatchObject({ out: 260, end: 400 });
    expect(planned.coast).toBeUndefined();
    at(m, 270);
    expect(marksOf(m, 'arc')).toEqual(planned);
    expect(marksOf(m, 'exit').start).toBe(300);
    expect(at(m, 320)[2]).toBeGreaterThan(0.6);
    m.sync(401);
    expect(h.state).toBe('done');
  });

  it('carries the part still playing where the one at a backdated cut has left', () => {
    const m = make();
    const h = m.arc({
      enter: { patch: part('a', 100) },
      active: { patch: part('b', 300) },
      exit: { patch: part('c', 100) },
    });
    m.sync(150);
    h.fade({ at: 50, over: 200 });
    expect(at(m, 150)).toEqual([0, 0.5, 0]);
    expect(at(m, 200)).toEqual([0, 0.25, 0]);
  });

  it('carries the same parts when read ahead, and after a seek back', () => {
    const { m, h } = three({ history });
    at(m, 90);
    h.fade({ over: 100 });
    const p = m.project(150).probe(r);
    expect([p.a, p.b, p.c].map((v) => Math.round(v * 1000) / 1000)).toEqual(at(m, 150));
    at(m, 180);
    m.seek(150);
    const back = m.probe(r);
    expect(Math.round(back.b * 1000) / 1000).toBe(0.4);
  });
});

describe.each([true, false])('an enter its arc holds where it has no active, lanes %s', (lanes) => {
  /** Writes how far through its 300 ms it is, so a probe reads its time. */
  const climb = keys<Row, Pose>(300, [
    { at: 0, delta: { a: 0 } },
    { at: 1, delta: { a: 300 } },
  ]);
  const standing = (own: Partial<Parameters<M['arc']>[0]> = {}) => {
    const m = make({ history, lanes });
    const h = m.arc({
      name: 'arc',
      enter: {
        name: 'enter',
        tags: ['t'],
        patch: climb,
        duration: 100,
        marks: { inside: 80, past: 150 },
      },
      hold: 300,
      ...own,
    } as Parameters<M['arc']>[0]);
    return { m, h };
  };
  const pose = (m: M, t: number) => at(m, t)[0];

  it('holds the pose at the enter’s end, in a read ahead, a seek back and its marks', () => {
    const { m, h } = standing({ exit: { patch: part('c', 100) }, blend: 40 });
    expect(pose(m, 60)).toBe(60);
    expect(m.project(200).probe(r).a).toBeCloseTo(100, 6);
    expect(marksOf(m, 'enter')).toEqual({ start: 0, in: 0, inside: 80, out: 420, end: 420 });
    expect(pose(m, 150)).toBe(100);
    const enter = m.voices('t')[0];
    if (enter === undefined) throw new Error('no enter');
    expect(m.timing(enter)).toMatchObject({ rate: 0, shows: { from: 0, to: 420 } });
    expect(pose(m, 370)).toBe(100);
    expect(pose(m, 400)).toBe(50);
    m.seek(200);
    expect(m.probe(r).a).toBe(100);
    m.seek(70);
    expect(m.probe(r).a).toBeCloseTo(70, 6);
    // Its clock running back plays it back.
    h.seek(150);
    h.rate = -1;
    const now = m.timestamp;
    expect(pose(m, now + 20)).toBe(100);
    expect(pose(m, now + 80)).toBe(70);
  });

  it('plays on through a fade begun in it, and stays held through one begun after', () => {
    for (const set of [true, false]) {
      const { m, h } = standing();
      if (set) h.fade({ at: 50, over: 1e9 });
      m.sync(50);
      if (!set) h.fade({ over: 1e9 });
      expect(marksOf(m, 'enter').past).toBe(150);
      expect(pose(m, 200)).toBeCloseTo(200, 2);
      h.rise({ over: 0 });
      expect(pose(m, 210)).toBe(100);
    }
    const { m, h } = standing();
    m.sync(150);
    h.fade({ over: 1e9 });
    expect(marksOf(m, 'enter').past).toBeUndefined();
    expect(pose(m, 200)).toBeCloseTo(100, 2);
  });

  it('holds the pose of the clock it ran on there, its rate changed since in a fade it was raised from', () => {
    const { m, h } = standing();
    m.sync(50);
    h.fade({ over: 1e9 });
    m.sync(150);
    const enter = m.voices('t')[0] as Handle<Row>;
    enter.rate = 2;
    expect(pose(m, 180)).toBeCloseTo(210, 2);
    h.rise({ over: 0 });
    const x = () => m.probe(r).a;
    // A read before the next sync too.
    expect([x(), enter.elapsed]).toEqual([100, 100]);
    expect(m.project(190).probe(r).a).toBe(100);
    expect(pose(m, 200)).toBe(100);
    m.seek(170);
    expect(x()).toBeCloseTo(190, 2);
    m.seek(200);
    expect(x()).toBe(100);
    // A fade set back in the enter plays it on, and takes the change again.
    h.fade({ at: 50, over: 1e9 });
    expect(x()).toBeCloseTo(250, 2);
    expect(pose(m, 210)).toBeCloseTo(270, 2);
  });

  it('leaves a stagger to run on where the patch fits its enter', () => {
    const m = make({ lanes });
    m.arc({ enter: { patch: climb, stagger: () => 50 }, hold: 300 });
    expect(pose(m, 320)).toBe(270);
  });
});

it('holds an enter at the reading reached at its boundary with a delayed seek', () => {
  const m = make();
  const climb = keys<Row, Pose>(100, [
    { at: 0, delta: { a: 0 } },
    { at: 1, delta: { a: 100 } },
  ]);
  m.arc({ enter: { patch: climb, seek: -50 }, hold: 300 });
  expect(at(m, 100)[0]).toBe(50);
  expect(at(m, 150)[0]).toBe(50);
});

it.each([true, false])(
  'lists the opening of an active-only arc fading before it starts (history %s)',
  (kept) => {
    const m = make(kept ? { history } : {});
    m.sync(0);
    const h = m.arc({ start: 100, active: { name: 'active', patch: part('b', 300) } });
    h.fade({ at: 50, over: 200 });
    expect(marksOf(m, 'active').start).toBe(100);
    expect(at(m, 150)[1]).toBe(0.5);
  },
);

it('carries a surviving exit when a fade is backdated into a hold with no active', () => {
  const m = make();
  const h = m.arc({
    name: 'arc',
    enter: { patch: part('a', 100) },
    hold: 300,
    exit: { patch: part('c', 200) },
  });
  expect(at(m, 450)[2]).toBe(1);
  h.fade({ at: 250, over: 300 });
  expect(at(m, 475)[2]).toBe(0.25);
});

it('lists the end of an exit canceled while its arc is still open', () => {
  const m = make({ history });
  const h = m.arc({
    active: { patch: part('b', 100) },
    hold: 'open',
    exit: { name: 'exit', tags: ['exit'], patch: part('c', 100) },
  });
  const exit = m.voices('exit')[0];
  if (exit === undefined) throw new Error('missing exit');
  expect(marksOf(m, 'exit')).toEqual({});
  m.sync(50);
  exit.fade({ at: 80, over: 20 });
  expect(marksOf(m, 'exit')).toEqual({ out: 80, end: 100 });
  m.sync(100);
  expect(marksOf(m, 'exit').end).toBe(100);
  h.release();
  expect(marksOf(m, 'exit')).not.toHaveProperty('start');
});

it('keeps no reduced-motion history for an arc with no blend', () => {
  let reduced = true;
  const m = make({ history, reduce: () => reduced }) as Mixer<Row, Pose>;
  m.arc({ active: { patch: part('b', 100) }, hold: 'open' });
  for (let t = 1; t <= 200; t++) {
    reduced = !reduced;
    m.sync(t);
  }
  const arc = m.cued.find((voice) => voice.arc !== null);
  expect(arc?.stilled).toBeNull();
});

it.each([0, 200])('leaves at the natural end when a fade of %s starts there', async (over) => {
  const m = make({ history });
  const voice = m.arc({ name: 'arc', active: { patch: part('b', 100) } });
  m.sync(0);
  voice.fade({ at: 100, over });
  expect(marksOf(m, 'arc').end).toBe(100);
  m.sync(150);
  expect(voice.state).toBe('done');
  await expect(voice.played).resolves.toBe(true);
});

it('uses the reduced-motion sample made at the paused time for a backdated fade', () => {
  let reduced = false;
  const m = make({ history, reduce: () => reduced }) as Mixer<Row, Pose>;
  const h = m.arc({
    enter: { patch: part('a', 100) },
    active: { patch: part('b', 300) },
    blend: 40,
  });
  at(m, 90);
  m.rate = 0;
  reduced = true;
  m.stir();
  at(m, 110);
  m.rate = 1;
  at(m, 130);
  h.fade({ at: 90, over: 200 });
  const arc = m.cued.find((voice) => voice.arc !== null);
  expect(arc?.out?.arcPart).toBe(0);
});

it('keeps the enter’s handoff fixed once its arc is over', () => {
  let reduced = true;
  const m = make({ history, reduce: () => reduced });
  m.arc({
    enter: { name: 'enter', patch: part('a', 300), duration: 100, marks: { inside: 105 } },
    active: { patch: part('b', 10) },
    blend: 100,
  });
  at(m, 110);
  expect(marksOf(m, 'enter').end).toBe(100);
  reduced = false;
  at(m, 130);
  expect(marksOf(m, 'enter').end).toBe(100);
  expect(marksOf(m, 'enter').inside).toBeUndefined();
});
