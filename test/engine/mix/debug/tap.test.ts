import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { kit, sum } from '../../../../src/engine/fold/channels.js';
import { watched } from '../../../../src/engine/mix/debug/watch.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import { transport } from '../../../../src/engine/time/transport/transport.js';
import type { Mix, Watched, WatchedFrame } from '../../../../src/types.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
interface Part {
  id: string;
}
const a: Part = { id: 'a' };
const b: Part = { id: 'b' };

/** x reads the voice's elapsed ms, for 100 s. */
const clock = patch<Part, Pose>(100_000, (p) => ({ x: p * 100_000 }), { writes: ['x'] });

const entryOf = <I, O>(m: Mix<I, O>) =>
  watched()
    .entries()
    .find((e) => e.mix === (m as unknown)) as Watched<I, O>;

describe('watching', () => {
  it('hands the watcher its pending frame after the mix leaves the transport', () => {
    const t = transport();
    const m = mix<Part, Pose>(K, { transport: t });
    const frames: WatchedFrame<Part, Pose>[] = [];
    const stop = entryOf(m).watch((frame) => frames.push(frame));
    t.sync(0);
    m.probe(a);
    t.drop(m);
    t.sync(16);
    t.sync(32);
    expect(frames).toHaveLength(1);
    expect(frames[0]?.probed.map((p) => p.subject)).toEqual([a]);
    stop();
    m.close();
  });

  it('keeps one watch going when another with the same callback stops', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: clock, start: 0 });
    const e = entryOf(m);
    const nows: number[] = [];
    const fn = (f: WatchedFrame<Part, Pose>) => nows.push(f.now);
    const first = e.watch(fn);
    const second = e.watch(fn);
    second();
    m.sync(0);
    m.probe(a);
    m.sync(100);
    expect(nows).toEqual([0]);
    first();
    m.close();
  });

  it('gives each watcher its own frame records', () => {
    const m = mix<Part, Pose>(K);
    m.cue({ patch: clock, start: 0 });
    const entry = entryOf(m);
    const frames: WatchedFrame<Part, Pose>[] = [];
    const stopFirst = entry.watch((frame) => {
      const probe = frame.probed.pop();
      if (probe) probe.pose.x = -1;
      const pull = frame.pulled[0];
      if (pull) {
        pull.subjects.pop();
        const column = pull.columns.x;
        if (column) column[0] = -1;
        if (pull.axes) pull.axes.x = 2;
      }
    });
    const stopSecond = entry.watch((frame) => frames.push(frame));

    try {
      m.sync(0);
      m.sync(10);
      m.probe(a);
      m.pull([b], { x: new Float64Array(1) });
      m.sync(20);

      expect(frames[0]?.probed).toEqual([{ subject: a, pose: { x: 10 } }]);
      expect(frames[0]?.probed[0]?.subject).toBe(a);
      expect(frames[0]?.pulled).toEqual([
        { subjects: [b], columns: { x: new Float64Array([10]) }, axes: { x: 1 } },
      ]);
      expect(frames[0]?.pulled[0]?.subjects[0]).toBe(b);
    } finally {
      stopFirst();
      stopSecond();
      m.close();
    }
  });

  it('hands the watcher each event as drained, whatever the host does to its own record', () => {
    const m = mix<Part, Pose>(K);
    const pinger = patch<Part, Pose>(
      0,
      (_p, _s, st) => {
        st.send('ping');
        return { x: 1 };
      },
      { writes: ['x'] },
    );
    m.cue({ patch: pinger, start: 0 });
    const frames: WatchedFrame<Part, Pose>[] = [];
    const off = entryOf(m).watch((f) => frames.push(f));
    m.sync(0);
    m.probe(a);
    const got = m.drain() as { event: unknown; timestamp: number }[];
    const at = got[0]?.timestamp;
    for (const e of got) {
      e.event = 'edited';
      e.timestamp = -1;
    }
    m.sync(16);
    expect(frames[0]?.sent.map((e) => [e.event, e.timestamp])).toEqual([['ping', at]]);
    off();
    m.close();
  });

  it('keeps a read a watcher makes while handed the last frame in the frame it began', () => {
    const m = mix<Part, Pose>(K, { history: { ms: 10_000, tape } });
    m.cue({ patch: clock, start: 0 });
    m.sync(0);
    m.sync(100);
    const e = entryOf(m);
    const frames: WatchedFrame<Part, Pose>[] = [];
    const off = e.watch((f) => {
      frames.push(f);
      if (frames.length === 1) m.probe(b);
    });
    m.probe(a);
    m.seek(50);
    m.probe(a);
    m.sync(200);
    expect(frames[1]?.probed.map((p) => p.subject)).toEqual([b, a]);
    off();
    m.close();
  });

  it('takes the sync off a transport once a watched mix dropped from it is collected', async () => {
    setFlagsFromString('--expose_gc');
    const gc = runInNewContext('gc') as () => void;
    const t = transport();
    const ref = (() => {
      const m = mix<Part, Pose>(K, { transport: t });
      m.cue({ patch: clock, start: 0 });
      entryOf(m).watch(() => {});
      t.sync(0);
      t.drop(m);
      return new WeakRef(m);
    })();
    const own = Object.getPrototypeOf(t).sync;
    expect(t.sync).not.toBe(own);
    for (let i = 0; i < 20 && t.sync !== own; i++) {
      await new Promise((r) => setTimeout(r, 0));
      t.sync(16 * (i + 1));
      gc();
    }
    expect(ref.deref()).toBeUndefined();
    expect(t.sync).toBe(own);
  });
});
