import { createHistory } from '@weasel-js/history';
import { shaderPatch } from '../../../src/gpu.js';
import {
  type Handle,
  kit,
  type Mix,
  mix,
  type OwnerHandle,
  patch,
  sum,
  tween,
} from '../../../src/index.js';

/**
 * Random owners, spans, waiting children and motions, with calls between frames, for what a seek back
 * and `project` read against straight play. The generator and the order it is drawn from are fixed:
 * the seeds `back.test.ts` lists name scenes by them.
 */

interface Pose {
  y: number;
  x: number;
}
interface Part {
  i: number;
}
type Read = [number, number][];

interface OwnerPlan {
  span: boolean;
  under: number;
  start: number | undefined;
  freeze: 'before' | 'both' | undefined;
  fade: number;
  order: 'queue' | 'together';
}
interface KidPlan {
  at: number;
  owner: number;
  ms: number;
  start: number | undefined;
  freeze: 'before' | 'both' | 'after';
  fade: number;
  stag: number;
  kind: 'wave' | 'tween' | 'state';
  after: boolean;
}
interface Call {
  who: ['o' | 'k', number];
  what: 'seek' | 'rate' | 'ramp' | 'fade';
  v: number;
  r: number;
  over: number;
}
interface Plan {
  owners: OwnerPlan[];
  kids: KidPlan[];
  calls: Record<number, Call[]>;
}

const STEP = 20;
const FRAMES = 30;

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function plan(seed: number): Plan {
  const f = mulberry(seed * 7919 + 3);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(f() * list.length)] as T;
  const owners: OwnerPlan[] = [];
  const kids: KidPlan[] = [];
  const calls: Record<number, Call[]> = {};
  const n = 1 + Math.floor(f() * 2);
  for (let i = 0; i < n; i++)
    owners.push({
      span: f() < 0.4,
      under: i > 0 && f() < 0.7 ? i - 1 : -1,
      start: pick([undefined, undefined, 60, 300]),
      freeze: pick([undefined, 'before', 'both']),
      fade: pick([0, 0, 150]),
      order: pick(['queue', 'together']),
    });
  for (const o of owners) if (owners[o.under]?.span) o.span = true;
  const k = 1 + Math.floor(f() * 3);
  for (let i = 0; i < k; i++)
    kids.push({
      at: pick([0, 0, 1, 4]),
      owner: pick([0, n - 1, -1]),
      ms: pick([60, 300]),
      start: pick([undefined, 100, 400]),
      freeze: pick(['before', 'before', 'both', 'after']),
      fade: pick([0, 100, 200]),
      stag: pick([0, 0, 50]),
      kind: pick(['wave', 'wave', 'tween', 'state']),
      after: f() < 0.3,
    });
  for (const c of kids) if (c.kind === 'tween' && owners[c.owner]?.span) c.kind = 'wave';
  for (let i = 1; i < FRAMES - 2; i++)
    if (f() < 0.25) {
      calls[i] = [
        {
          who: f() < 0.6 ? ['o', Math.floor(f() * n)] : ['k', Math.floor(f() * k)],
          what: pick(['seek', 'seek', 'rate', 'rate', 'ramp', 'fade']),
          v: pick([0, 80, 350, 700]),
          r: pick([-1, 0, 1, 2]),
          over: pick([30, 100]),
        },
      ];
    }
  return { owners, kids, calls };
}

const alive = <H extends Handle<Part> | OwnerHandle<Part>>(h: H | undefined): h is H =>
  h !== undefined && h.state !== 'done';

function patchOf(k: KidPlan) {
  if (k.kind === 'tween') return tween<Part, Pose>('x', { from: 1, to: 4, ms: k.ms });
  if (k.kind === 'wave')
    return shaderPatch<Part, Pose>(k.ms, {
      wgsl: 'out.y = phase;',
      at: (u) => ({ y: 1 + u }),
      writes: ['y'],
    });
  return patch<Part, Pose, { n: number }>(k.ms, (_u, _s, { state }) => ({ y: state.n / 1000 }), {
    writes: ['y'],
    state: () => ({ n: 0 }),
    step: (s, dt) => {
      if (!Number.isFinite(dt) || dt < 0) throw new Error(`dt ${dt}`);
      s.n += dt;
    },
  });
}

/** A scene with its history kept: `frame` syncs, cues and reads one frame, `act` makes its calls. */
function scene(p: Plan, lanes: boolean) {
  const m: Mix<Part, Pose> = mix<Part, Pose>(kit<Pose>({ y: sum(), x: sum() }), {
    lanes,
    history: { ms: 1e5, every: 100, tape: createHistory },
  });
  const parts: Part[] = [{ i: 0 }, { i: 1 }];
  const os: OwnerHandle<Part>[] = [];
  const ks: Handle<Part>[] = [];

  m.sync(0);
  p.owners.forEach((o, i) => {
    const under = os[o.under];
    const spec = {
      ...(o.start !== undefined && { start: o.start }),
      ...(alive(under) && { owner: under }),
      ...(o.freeze && { freeze: o.freeze }),
      ...(o.fade && { fade: { in: o.fade } }),
      name: `o${i}`,
    };
    os.push(o.span ? m.span({ ...spec, duration: 2000, order: o.order }) : m.owns(spec));
  });

  const cue = (k: KidPlan, i: number): Handle<Part> => {
    const under = os[k.owner];
    const owner = alive(under) ? under : undefined;
    const span = owner !== undefined && p.owners[k.owner]?.span === true;
    const placed =
      k.start !== undefined
        ? span
          ? { earliest: k.start }
          : { start: owner ? k.start : m.now + k.start }
        : span && k.after && i > 0
          ? { earliest: { after: 'k0' } }
          : {};
    return m.cue({
      patch: patchOf(k),
      loop: false,
      ...(owner && { owner }),
      name: `k${i}`,
      fade: { in: k.fade },
      ...(k.kind !== 'tween' && { freeze: k.freeze }),
      ...(k.stag && { stagger: (c: Part) => c.i * k.stag }),
      ...placed,
    } as Parameters<typeof m.cue>[0]);
  };

  const read = (): Read =>
    parts.map((c) => {
      const pose = m.probe(c);
      return [+pose.x.toFixed(7), +pose.y.toFixed(7)];
    });
  const frame = (i: number): Read => {
    if (i > 0) m.sync(i * STEP);
    p.kids.forEach((k, j) => {
      if (k.at === i) ks[j] = cue(k, j);
    });
    return read();
  };
  const act = (i: number): void => {
    for (const c of p.calls[i] ?? []) {
      const h = c.who[0] === 'o' ? os[c.who[1]] : ks[c.who[1]];
      if (!alive(h)) continue;
      if (c.what === 'seek') h.seek(c.v);
      else if (c.what === 'rate') h.rate = c.r;
      else if (c.what === 'ramp') h.ramp(c.r, c.over);
      else h.fade({ over: c.over });
    }
  };
  return { m, parts, frame, act, read };
}

const near = (a: Read, b: Read | undefined): boolean =>
  a.every((p, i) =>
    p.every((v, j) => {
      const w = b?.[i]?.[j] as number;
      return Math.abs(v - w) < 1e-5 || (Number.isNaN(v) && Number.isNaN(w));
    }),
  );

/**
 * How scene `seed` fails, or null. `back`: after a mix seek back, the replay reads what play read once
 * each frame's calls had run. `project`: a frame projected reads that, or what it read before them.
 */
export function check(seed: number, kind: 'back' | 'project', p = plan(seed)): string | null {
  const s = scene(p, seed % 2 === 0);
  const before: Read[] = [];
  const seen: Read[] = [];
  for (let i = 0; i < FRAMES; i++) {
    before.push(s.frame(i));
    if (i < FRAMES - 1) s.act(i);
    seen.push(s.read());
  }
  if (kind === 'project') {
    for (let i = 1; i < FRAMES; i++) {
      const ahead = s.m.project(i * STEP);
      const got: Read = s.parts.map((c) => {
        const q = ahead.probe(c);
        return [q.x, q.y];
      });
      if (!near(got, seen[i]) && !near(got, before[i]))
        return `at ${i}: ${JSON.stringify(got)}, played ${JSON.stringify(seen[i])}`;
    }
    return null;
  }
  let host = (FRAMES - 1) * STEP;
  for (const to of [25, 12, 5]) {
    s.m.seek(to * STEP);
    for (let i = to + 1; i < FRAMES; i++) {
      host += STEP;
      s.m.sync(host);
      const got = s.read();
      if (!near(got, seen[i]))
        return `back to ${to}, at ${i}: ${JSON.stringify(got)}, played ${JSON.stringify(seen[i])}`;
    }
  }
  return null;
}
