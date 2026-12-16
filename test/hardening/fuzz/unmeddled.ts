import { kit, sum } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { slew } from '../../../src/engine/mix/signals/follow.js';
import type { Handle, OwnerHandle } from '../../../src/types.js';
import { spring, tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';
import { rng } from './rng.js';

/**
 * Two random programs with nothing thrown and no answer ignored, for what `callbacks.ts` cannot see:
 * it compares a run with itself meddled with, so a fault both runs have, or one that shows only where
 * a callback uses what it read, passes there.
 */

interface Pose {
  a: number;
  x: number;
}
interface Part {
  id: number;
}
const K = () => kit<Pose>({ a: sum(), x: sum() });

/**
 * Plays voices under spans and owners, each weighted by a follower of a signal that stands at 1, while
 * the voices around them are cued, cut, sped up, sought and touched. Answers the first reading where a
 * follower fell while its voice stayed, which only starting again does. Nothing here seeks a follower's
 * own voice or an owner, which would start it again as documented, as a fit that skips it does.
 */
export function follower(seed: number, lanes: boolean): string | undefined {
  const r = rng(seed * 7919 + 101);
  const m = mix<Part, Pose>(K(), { lanes });
  const parts: Part[] = [0, 1].map((id) => ({ id }));
  const other: Part = { id: 9 };
  const line = (ms: number, a: number) => patch<Part, Pose>(ms, () => ({ a }), { writes: ['a'] });
  const owner = m.owns({ rate: r.pick([1, 1, 0.5, 0]) });
  const span = m.span({
    duration: r.pick([600, 1500, 3000]),
    order: r.pick(['queue', 'together', 'stagger'] as const),
    ...(r.p(0.4) && { owner }),
  });
  const leads: Handle<Part>[] = [];
  /** Cues into an owner, unless it has left with its last child. */
  const into = (list: Handle<Part>[], under: OwnerHandle<Part>, make: () => Handle<Part>) => {
    if (under.state !== 'done') list.push(make());
  };
  const lead = () =>
    into(leads, span, () =>
      m.cue({
        patch: line(r.pick([100, 400]), 0),
        owner: span,
        subjects: [other],
        name: `lead${leads.length}`,
        rank: r.pick([0, 0, -1]),
        ...(r.p(0.3) && { priority: 'required' as const }),
      }),
    );
  const followers: Handle<Part>[] = [];
  const follow = (under: OwnerHandle<Part>, fitted: boolean) =>
    into(followers, under, () =>
      m.cue({
        patch: line(fitted ? 400 : 0, 1),
        owner: under,
        freeze: r.pick(['before', 'before', 'both'] as const),
        ...(fitted && r.p(0.6) && { earliest: { after: 'lead0' } }),
        ...(fitted && r.p(0.3) && { faster: 2 }),
        weight: slew(() => 1, { riseMs: 100, from: 0 }),
      }),
    );
  lead();
  const most = new Map<string, number>();
  let t = 0;
  const frames = 12 + r.i(20);
  const step = r.pick([8, 16, 33, 100]);
  for (let f = 0; f < frames; f++) {
    if (f < 2 || r.p(0.1)) {
      const fitted = r.p(0.7);
      follow(fitted ? span : owner, fitted);
    }
    if (r.p(0.35)) {
      const h = r.pick(leads);
      const what = r.pick(['rate', 'seek', 'cut', 'ramp', 'cue', 'touch', 'owner'] as const);
      if (what === 'rate') h.rate = r.pick([0.5, 2, 4]);
      else if (what === 'seek') h.seek(r.i(400));
      else if (what === 'cut') h.fade({ over: r.pick([0, 20]) });
      else if (what === 'ramp') h.ramp(3, 60);
      else if (what === 'cue') lead();
      else if (what === 'touch') m.touch();
      else owner.rate = r.pick([0, 0.5, 1, 2]);
    }
    m.sync(t);
    for (const s of parts) m.probe(s);
    for (const [i, h] of followers.entries()) {
      // A fit that skips a voice jumps it to its end, which makes its state again.
      const voice = (m as unknown as Mixer<Part, Pose>).cued.find((v) => v.id === h.id);
      if (h.state === 'done' || voice === undefined || voice.skipped) continue;
      for (const s of parts) {
        const key = `${i} ${s.id}`;
        const w = h.weightOf(s);
        const was = most.get(key) ?? 0;
        // One a fit has wait again, or skips to its end, shows nothing then, and that is no restart.
        if (w === 0 && m.probe(s).a === 0) continue;
        if (w < was - 1e-9 && w > 0) return `follower ${key} at ${t}: ${was} then ${w}`;
        most.set(key, Math.max(was, w));
      }
    }
    t += step;
  }
  m.close();
  return undefined;
}

/**
 * Plays a lead that is cued and cut, often `from: 'current'`, and a camera whose patch reads it, and
 * answers what the camera gives each frame. With `host` the host reads the lead itself too, which
 * should not change it.
 */
export function camera(seed: number, lanes: boolean, host: boolean): number[] {
  const r = rng(seed * 7919 + 211);
  const m = mix<Part, Pose>(K(), { lanes, retargets: r.p(0.5) });
  const lead: Part = { id: 0 };
  const eye: Part = { id: 1 };
  const into = { a: new Float64Array(1) };
  const pulls = r.p(0.4);
  const look = (): number => {
    if (!pulls) return m.probe(lead).a;
    m.pull([lead], into);
    return into.a[0] as number;
  };
  m.cue({ patch: patch(0, () => ({ x: look() }), { writes: ['x'] }), subjects: [eye] });
  const playing: Handle<Part>[] = [];
  const out: number[] = [];
  let t = 0;
  for (let f = 0; f < 14; f++) {
    if (f === 0 || r.p(0.35)) {
      if (playing.length > 0 && r.p(0.7)) r.pick(playing).fade({ over: r.pick([0, 0, 60]) });
      const kind = r.pick(['keys', 'keys', 'keys', 'tween', 'spring'] as const);
      const from = r.i(50);
      const to = r.i(100);
      const current = kind === 'keys' && r.p(0.7);
      playing.push(
        m.cue({
          patch:
            kind === 'keys'
              ? keys<Part, Pose>(r.pick([100, 300]), [
                  { at: 0, delta: { a: from } },
                  { at: 1, delta: { a: to } },
                ])
              : kind === 'tween'
                ? tween<Part, Pose>('a', { from, to, ms: 200 })
                : spring<Part, Pose>('a', { from, to }),
          ...(r.p(0.7) && { subjects: [lead] }),
          ...(current && { from: 'current' as const }),
          ...(r.p(0.5) && kind === 'keys' && { freeze: 'after' as const }),
          ...(r.p(0.3) && { weight: 0.5 }),
        }),
      );
    }
    m.sync(t);
    if (host) m.probe(lead);
    out.push(m.probe(eye).x);
    t += r.pick([16, 33, 50]);
  }
  m.close();
  return out;
}
