// A mix with every kind of voice on it, whose frames change as much of the engine's state as one
// scene can, for the census tests to seek back through and project.
import { createHistory as tape } from '@weasel-js/history';
import { kit, mul, sum, vec } from '../../../src/engine/fold/channels.js';
import { type Mixer, mix } from '../../../src/engine/mix/mixer.js';
import { slew } from '../../../src/engine/mix/signals/follow.js';
import { level } from '../../../src/engine/mix/signals/signals.js';
import { type Transport, transport } from '../../../src/engine/time/transport/transport.js';
import type { Voice } from '../../../src/engine/voice/voice.js';
import type {
  ArcHandle,
  Handle,
  MixOptions,
  OwnerHandle,
  SpanHandle,
  Transport as TransportApi,
} from '../../../src/types.js';
import { glide, spring, tween } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';
import { memoryStore } from '../../store.js';

export interface Part {
  id: string;
}
export interface Pose {
  x: number;
  y: number;
  g: number;
  /** Written by voices a lane can run, and no other. */
  z: number;
  p: number[];
}

export const parts: readonly Part[] = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
const [a, b, c, d] = parts as [Part, Part, Part, Part];

export type AnyMixer = Mixer<Part, Pose>;
export type AnyVoice = Voice<Part, Pose>;

export interface Ways {
  lanes: boolean;
  /** Pages what leaves memory, with a window short enough that most of it does. */
  store?: boolean;
  /** On a transport two mixes share, the second dropped partway. */
  shared?: boolean;
}

export interface Scene {
  m: AnyMixer;
  t: Transport;
  /** The second mix on a shared transport, dropped partway. */
  other?: AnyMixer;
  /** The voices by name, including those that have left. */
  voices: Map<string, AnyVoice>;
  /** Plays the next frame: the sync, the host's calls at it, and its reads. */
  next(): number;
  /** Plays frames until the clock reads `time`. */
  until(time: number): void;
}

const STEP = 20;

/** Frames of 20 ms from 0; the host's calls at each are in `calls`. */
export function scene(ways: Ways): Scene {
  const K = kit<Pose>({ x: sum(), y: sum(), g: mul(), z: sum(), p: vec(2, sum()) });
  const history: MixOptions['history'] = {
    ms: ways.store ? 100 : 1e6,
    every: 40,
    inputs: true,
    tape,
    ...(ways.store ? { store: memoryStore() } : {}),
  };
  const host = { wind: 1 };
  const opts: MixOptions = {
    lanes: ways.lanes,
    host,
    stepMs: 10,
    name: 'main',
    keyOf: (p: unknown) => (p as Part).id,
  };
  let shared: TransportApi | undefined;
  if (ways.shared) shared = transport({ history });
  const made = mix<Part, Pose>(
    K,
    shared === undefined ? { ...opts, history } : { ...opts, transport: shared },
  );
  const m = made as AnyMixer;
  const other =
    shared === undefined
      ? undefined
      : mix<Part, Pose>(K, { ...opts, name: 'other', transport: shared });
  const voices = new Map<string, AnyVoice>();
  const h: Record<string, Handle<Part>> = {};
  const note = () => {
    for (const v of [...m.cued, ...m.gone])
      if (v.spec.name !== undefined) voices.set(v.spec.name, v);
  };

  const ramp = (ms: number) =>
    keys<Part, Pose>(ms, [
      { at: 0, delta: { x: 0 } },
      { at: 1, delta: { x: 10 } },
    ]);
  const still = patch<Part, Pose>(0, () => ({ y: 1 }), { writes: ['y'] });
  const counter = patch<Part, Pose, { n: number }>(0, (_p, _s, s) => ({ y: s.state.n }), {
    writes: ['y'],
    state: () => ({ n: 0 }),
    pack: (s) => s.n,
    unpack: (n) => ({ n: n as number }),
    step: (s, _dt, _subject, setting) => {
      s.n++;
      setting.send(s.n);
    },
  });
  const windy = patch<Part, Pose, unknown>(
    0,
    (_p, _s, setting) => ({ y: (setting.host as typeof host).wind }),
    { writes: ['y'], reads: ['wind'] },
  );
  const keeper = {};
  const keeps = patch<Part, Pose>(
    0,
    (_p, _s, setting) => {
      const kept = setting.keep(keeper, () => ({ n: 0 }));
      kept.n++;
      return { y: kept.n };
    },
    { writes: ['y'] },
  );
  const bounce = spring<Part, Pose, number>('x', { from: 0, to: 10, stiffness: 120, damping: 12 });
  const throws = glide<Part, Pose, number>('y', { from: 0, velocity: 20 });
  const rides = keys<Part, Pose>(250, [
    { at: 0, delta: { z: 1 } },
    { at: 1, delta: { z: 5 } },
  ]);
  const slides = (to: number) => tween<Part, Pose, number>('z', { from: 0, to, ms: 350 });
  const push = level<Part>(0.4);
  const felt = Object.assign(() => 0.5 + m.now / 1000, { input: true as const });
  const stagger = (s: Part) => (s === b ? -20 : parts.indexOf(s) * 30);

  const calls: Record<number, () => void> = {
    0: () => {
      m.plot(parts, new Float64Array([0, 0, 1, 0, 2, 0, 3, 0]));
      h.keys = m.cue({ patch: ramp(90), loop: true, name: 'keys', tags: ['k'] });
      h.named = m.cue({ patch: ramp(150), loop: true, subjects: [a, b], name: 'named', stagger });
      h.counter = m.cue({ patch: counter, name: 'counter', stagger });
      // A record still ahead at the frame sought, whose origin has passed by the later one.
      m.cue({ patch: ramp(100), loop: true, name: 'ahead', stagger: (s) => (s === c ? 250 : 0) });
      h.spring = m.cue({ patch: bounce, name: 'spring', stagger });
      h.lane = m.cue({ patch: rides, loop: true, name: 'lane' });
      parts.forEach((s, i) => {
        h[`solo${i}`] = m.cue({ patch: slides(i), subjects: [s], name: `solo${i}` });
      });
      h.bounce = m.cue({ patch: bounce, name: 'bounce', subjects: [a, b] });
      h.glide = m.cue({ patch: throws, name: 'glide', subjects: [a, b, c] });
      h.windy = m.cue({ patch: windy, name: 'windy', weight: felt });
      h.keeps = m.cue({ patch: keeps, name: 'keeps' });
      h.around = m.cue({
        patch: still,
        name: 'around',
        weight: m.around({ x: 0, y: 0, r: 1.5 }),
      });
      h.role = m.cue({ patch: ramp(200), loop: true, role: 'stride', name: 'role', weight: 0.5 });
      h.roles = m.cue({ patch: ramp(170), loop: true, role: 'stride', name: 'roles', weight: 1 });
      h.slewed = m.cue({
        patch: still,
        name: 'slewed',
        weight: slew(push, { riseMs: 100, fallMs: 50 }),
      });
      m.blend([ramp(100), still], push, { name: 'blend', loop: true });
      h.owner = m.owns({ name: 'owner' });
      const owner = h.owner as OwnerHandle<Part>;
      h.child = m.cue({ patch: ramp(400), owner, name: 'child', freeze: 'after' });
      h.later = m.cue({ patch: ramp(100), owner, start: 380, name: 'later', seek: 20 });
      h.span = m.span({ duration: 500, name: 'span', score: 's', order: 'together' });
      const span = h.span as SpanHandle<Part>;
      m.cue({ patch: ramp(150), owner: span, name: 'first', faster: 2 });
      h.second = m.cue({ patch: ramp(250), owner: span, name: 'second', faster: 2 });
      m.cue({
        patch: ramp(100),
        owner: span,
        name: 'third',
        earliest: { after: { name: 'chime', score: 's' }, by: 10 },
      });
      h.arc = m.arc({
        enter: { patch: ramp(60) },
        active: { patch: ramp(80), loop: true },
        exit: { patch: ramp(60) },
        hold: 'open',
        name: 'arc',
      });
      m.cue({ patch: ramp(60), name: 'gone' });
      m.cue({ patch: ramp(230), name: 'leaves', fade: { out: 20 }, marks: { hit: 50 } });
      h.waits = m.cue({ patch: ramp(100), name: 'waits', start: 360 });
      m.cue({ patch: still, name: 'anchored', anchor: { start: { after: 'leaves', by: 10 } } });
      m.cue({
        patch: still,
        name: 'joined',
        anchor: { start: { all: [{ after: 'gone' }, { of: 'leaves', mark: 'hit' }] } },
      });
      m.cue({ patch: still, name: 'ends', anchor: { out: { of: 'waits', mark: 'start' } } });
      h.faded = m.cue({ patch: still, name: 'faded', fade: { in: 200, out: 120 } });
      m.onWake(() => {});
      m.onSeek(() => {});
      h.rested = m.cue({
        patch: patch<Part, Pose>(100, (p) => ({ y: p < 0.5 ? 1 : 0 }), { writes: ['y'] }),
        loop: true,
        name: 'rested',
      });
      h.alone = m.cue({ patch: still, name: 'alone' });
      other?.cue({ patch: ramp(100), loop: true, name: 'elsewhere' });
    },
    60: () => {
      bounce.to(a, 20);
      h.keys?.ramp(2, 100);
      h.alone?.fade({ subject: b, over: 200 });
      m.cue({ patch: keys<Part, Pose>(300, [{ at: 1, delta: { x: 5 } }]), from: 'current' });
    },
    100: () => {
      m.book({ clock: () => m.timestamp, ahead: 50, late: 20, take: () => {} });
      m.announce('bell', { at: m.timestamp + 150 });
      h.faded?.fade();
      push.set(0.9);
    },
    140: () => {
      h.faded?.rise();
    },
    // Everything below is after the frame the tests go back to.
    220: () => {
      m.cue({ patch: ramp(100), loop: true, name: 'late', stagger: (s) => (s === c ? 120 : 0) });
      bounce.to(b, -20);
      throws.push(a, 50);
      h.keys?.seek(30);
      h.counter?.seek(40);
      host.wind = 2;
      m.touch();
      m.announce('chime', { score: 's' });
      h.keeps?.fade({ over: 50, at: m.now + 30 });
    },
    240: () => {
      if (h.named !== undefined) h.named.weight = 0.5;
      h.role?.fade({ over: 100 });
      h.rested?.fade({ at: 'rest' });
      (h.owner as OwnerHandle<Part>).rate = 1.5;
      h.alone?.fade({ subject: a, over: 20 });
      (h.arc as ArcHandle<Part>).release();
      push.set(0.2);
      m.touch(a);
      m.gain = 0.5;
      if (h.lane !== undefined) h.lane.rate = -1;
      if (h.second !== undefined) h.second.rate = 0.5;
      h.bounce?.fade({ over: 0 });
    },
    260: () => {
      m.drop(d);
      (h.owner as OwnerHandle<Part>).seek(390);
      m.announce('gong', { at: m.timestamp + 10 });
      if (shared === undefined) m.rate = 0.5;
      else shared.rate = 0.5;
      if (other !== undefined) shared?.drop(other);
    },
    280: () => {
      m.grid = 30;
      h.around?.fade({ subject: b, over: 500 });
    },
  };

  const sys = shared ?? m;
  let at = -STEP;
  const next = () => {
    at += STEP;
    sys.sync(at);
    if (at > 0) m.probe(a);
    calls[at]?.();
    note();
    for (const s of parts) if (!(at >= 260 && s === d)) m.probe(s);
    m.pull([a, b, c], { x: new Float64Array(3) } as never);
    m.atRest(a);
    if (other !== undefined && sys.now < 260) other.probe(a);
    note();
    return at;
  };
  return {
    m,
    t: m.transport,
    ...(other === undefined ? {} : { other: other as AnyMixer }),
    voices,
    next,
    until: (time) => {
      while (at < time) next();
    },
  };
}
