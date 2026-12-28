// Small mixes for the census tests, each for state `census-scene.ts` never moves: sleeping mixes,
// owners run back, spans that skip, fades turned around.
import { createHistory as tape } from '@weasel-js/history';
import { kit, last, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Handle, Kit } from '../../../src/types.js';
import { spring } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';
import { type AnyMixer, type AnyVoice, type Part, type Pose, parts } from './census-scene.js';

/** A mix played to a frame, then on from it, for a test to seek back between the two. */
export interface Small {
  name: string;
  m: AnyMixer;
  voices: Map<string, AnyVoice>;
  first(): void;
  on(): void;
  reduce(): void;
}

const [a, b] = parts as [Part, Part];
const ramp = (ms: number) =>
  keys<Part, Pose>(ms, [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 10 } },
  ]);
const still = patch<Part, Pose>(0, () => ({ y: 1 }), { writes: ['y'] });

type Play = (
  m: AnyMixer,
  to: (time: number, read?: boolean) => void,
  reduce: () => void,
) => Omit<Small, 'name' | 'm' | 'voices' | 'reduce'>;

function small(name: string, play: Play): Small {
  const K = kit({ x: sum(), y: sum(), g: last() } as never) as unknown as Kit<Pose>;
  let reduced = false;
  const m = mix<Part, Pose>(K, {
    name,
    history: { ms: 1e6, every: 40, tape },
    reduce: () => reduced,
  }) as AnyMixer;
  const voices = new Map<string, AnyVoice>();
  const note = () => {
    for (const v of [...m.cued, ...m.gone])
      if (v.spec.name !== undefined) voices.set(v.spec.name, v);
  };
  const to = (time: number, read = true) => {
    m.sync(time);
    if (read) for (const p of [a, b]) m.probe(p);
    note();
  };
  const reduce = () => {
    reduced = true;
  };
  const { first, on } = play(m, to, reduce);
  return {
    name,
    m,
    voices,
    reduce,
    first: () => {
      first();
      note();
    },
    on: () => {
      on();
      note();
    },
  };
}

/** Every kind of change a sleep holds for its wake. */
function sleeper(m: AnyMixer) {
  const s = spring<Part, Pose, number>('y', { from: 0, to: 0 });
  const h = m.cue({ patch: ramp(1000), freeze: 'after', name: 'sleeps' });
  // Written before the sleep too, so its change is not the first its clock lists.
  h.rate = 2;
  const arc = m.arc({ active: { patch: ramp(100), loop: false }, hold: 'open', name: 'arc' });
  m.cue({ patch: s, name: 'spring' });
  return () => {
    if (!m.inert) throw new Error('the mix is meant to sleep here');
    h.seek(200);
    arc.release();
    s.to(a, 50);
  };
}

export const smalls: (() => Small)[] = [
  () =>
    small('a pending endless voice whose direction changes', (m, to) => {
      let handle: Handle<Part>;
      let otherWay: Handle<Part>;
      let paused: Handle<Part>;
      return {
        first: () => {
          m.sync(0);
          handle = m.cue({ name: 'endless', patch: ramp(100), start: 400, loop: true });
          otherWay = m.cue({ name: 'back', patch: ramp(100), start: 400, loop: true, rate: -1 });
          paused = m.cue({ name: 'paused', patch: ramp(100), start: 400, rate: -1 });
          to(100);
        },
        on: () => {
          to(150);
          handle.rate = -1;
          otherWay.rate = 1;
          paused.rate = 0;
          to(200);
        },
      };
    }),
  () =>
    small(
      'motion reduced under an arc, and an enter held for one with no active',
      (m, to, reduce) => {
        let holds: Handle<Part> | undefined;
        return {
          first: () => {
            m.sync(0);
            holds = m.arc({
              enter: { patch: ramp(300), duration: 100, name: 'held' },
              hold: 200,
              name: 'holds',
            });
            m.arc({
              enter: { patch: ramp(100), name: 'enter' },
              active: { patch: ramp(400), name: 'active' },
              blend: 40,
              name: 'arc',
            });
            to(50);
          },
          on: () => {
            to(60);
            holds?.fade({ over: 200 });
            to(70);
            reduce();
            to(110);
          },
        };
      },
    ),
  () =>
    small('changed in a sleep', (m, to) => {
      let change = () => {};
      return {
        first: () => {
          m.sync(0);
          change = sleeper(m);
          to(500);
          to(1500);
        },
        on: () => {
          to(2000);
          change();
        },
      };
    }),
  () =>
    small('woken', (m, to) => ({
      first: () => {
        m.sync(0);
        const change = sleeper(m);
        to(500);
        to(2000);
        change();
      },
      on: () => {
        to(3000);
        to(3100);
      },
    })),
  () =>
    small('a fade turned around', (m, to) => {
      const h: Record<string, Handle<Part>> = {};
      return {
        first: () => {
          m.sync(0);
          h.turned = m.cue({ patch: still, name: 'turned', fade: { in: 200, out: 100 } });
          h.ends = m.cue({ patch: ramp(150), name: 'ends', loop: true });
          // At rest on one subject only, so it plays on for the other.
          h.rests = m.cue({
            patch: patch<Part, Pose>(0, (_p, s) => ({ x: s === a ? 0 : 1 }), { writes: ['x'] }),
            name: 'rests',
          });
          h.waits = m.cue({ patch: ramp(100), name: 'waits', start: 500 });
          to(60);
        },
        on: () => {
          to(80);
          h.turned?.fade();
          h.rests?.fade({ at: 'rest' });
          h.waits?.seek(30, { state: 'keep' });
          // Asked for by the host, and settled before the seek.
          void h.ends?.done;
          void h.ends?.played;
          h.ends?.fade({ over: 0 });
          to(100);
          h.turned?.rise();
          to(120);
        },
      };
    }),
  () =>
    small('owners run back', (m, to) => {
      const h: Record<string, Handle<Part>> = {};
      return {
        first: () => {
          m.sync(0);
          const owner = m.owns({ name: 'owner', start: 50, score: 's' });
          h.owner = owner;
          // Answered while its owner stands still, so it starts no sooner than the mark.
          const held = m.owns({ name: 'held', score: 's' });
          m.cue({
            patch: ramp(400),
            owner: held,
            name: 'floored',
            anchor: { start: { after: { name: 'bell', score: 's' } } },
          });
          const span = m.span({ duration: 300, name: 'span' });
          h.span = span;
          h.turns = m.cue({ patch: ramp(250), owner: span, name: 'turns' });
          m.cue({ patch: ramp(50), owner: span, name: 'spilled', ballast: true });
          h.often = m.cue({
            patch: patch<Part, Pose, { n: number }>(0, (_p, _s, s) => ({ y: s.state.n }), {
              writes: ['y'],
              state: () => ({ n: 0 }),
              step: (s) => {
                s.n++;
              },
            }),
            name: 'often',
          });
          to(20);
          held.rate = 0;
          to(40);
        },
        on: () => {
          to(60);
          m.announce('bell', { score: 's' });
          to(80);
          to(100);
          if (h.turns !== undefined) h.turns.rate = 0.5;
          m.cue({
            patch: ramp(200),
            owner: h.span as never,
            name: 'late',
            priority: 'required',
          });
          // Past the clocks a voice keeps, the oldest move to a list of their own.
          for (let i = 0; i < 300; i++) if (h.often !== undefined) h.often.rate = 1 + (i % 3) / 2;
          to(140);
          if (h.span !== undefined) h.span.rate = -1;
          to(200);
          to(220);
        },
      };
    }),
  () =>
    small('cued and pulled later', (m, to) => {
      const h: Record<string, Handle<Part>> = {};
      const pull = (list: readonly Part[], ...channels: ('x' | 'y')[]) =>
        m.pull(
          list,
          Object.fromEntries(channels.map((c) => [c, new Float64Array(list.length)])) as never,
        );
      return {
        first: () => {
          m.sync(0);
          h.lead = m.cue({ patch: ramp(100), name: 'lead', fade: { in: 50 } });
          h.owner = m.owns({ name: 'owner' });
          m.cue({ patch: ramp(100), name: 'child', owner: h.owner as never, start: 400 });
          m.cue({
            patch: still,
            name: 'joined',
            anchor: { start: { all: [{ after: 'lead' }, { after: 'cue' }] } },
          });
          to(20);
          pull([a, b], 'x');
          to(40);
        },
        on: () => {
          to(50);
          m.cue({ patch: still, score: 'new', name: 'scored' });
          m.cue({ patch: still, role: 'stride', name: 'role' });
          m.announce('cue', { at: m.timestamp + 10 });
          to(60);
          pull([b], 'x', 'y');
          m.cue({ patch: still, name: 'after', anchor: { start: { after: 'lead' } } });
          to(200);
          // Not yet passed by a frame.
          h.owner?.seek(500);
        },
      };
    }),
];
