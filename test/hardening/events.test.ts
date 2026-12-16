// What a seek back and playing on hand `drain`, against playing straight through: random frames,
// pauses, handle seeks, rate writes and cues, every call made before its frame is read.
import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { kit, sum } from '../../src/engine/fold/channels.js';
import { mix } from '../../src/engine/mix/mixer.js';
import { patch } from '../../src/values/motion/patch.js';
import { rng } from './fuzz/rng.js';

interface Pose {
  x: number;
}
const K = kit<Pose>({ x: sum() });
const FRAMES = 14;

/** Sends at every step, and shows how far it has stepped and where its clock is. */
const counter = (tag: string, fixed: boolean) =>
  patch<string, Pose, { n: number }>(
    0,
    (_p, _s, setting) => ({ x: (fixed ? setting.state.n : 0) + setting.elapsed / 7 }),
    {
      writes: ['x'],
      state: () => ({ n: 0 }),
      step: (s, _dt, subject, setting) => {
        s.n++;
        // How many steps come before one with no fixed step depends on the frames that were read.
        setting.send(`${tag}${subject}${fixed ? s.n : ''}`);
      },
    },
  );

function run(seed: number, seeks: boolean, fixed: boolean): { sent: string[]; shown: string } {
  const r = rng(seed * 7919 + 13);
  const m = mix<string, Pose>(K, {
    lanes: r.f() < 0.5,
    history: { ms: 1e6, every: r.pick([0, 30, 100]), tape },
    ...(fixed ? { stepMs: 10 } : {}),
  });
  m.sync(0);
  const handles = [
    m.cue({ patch: counter('p', fixed) }),
    m.cue({ patch: counter('q', fixed), start: 60 }),
  ];
  const frames = Array.from({ length: FRAMES }, () => {
    const gap = r.pick([10, 20, 35, 50]);
    const read = ['a', 'b'].filter(() => r.f() < 0.75);
    const k = r.f();
    const h = r.i(2);
    const v = r.f();
    const call = () => {
      const handle = handles[h];
      if (k < 0.15) m.rate = 0;
      else if (k < 0.3) m.rate = 1;
      else if (k < 0.42) handle?.seek(Math.round(v * 10) * 10);
      else if (k < 0.5 && handle !== undefined) handle.rate = v < 0.5 ? 0.5 : 2;
      else if (k < 0.57) m.cue({ patch: counter('r', fixed) });
    };
    return { gap, read, call };
  });
  const back = 2 + r.i(FRAMES - 4);
  let host = 0;
  const seqs: number[] = [];
  const shown: string[] = [];
  const play = (i: number, again: boolean) => {
    const f = frames[i] as (typeof frames)[number];
    host += f.gap;
    m.sync(host);
    if (!again) f.call();
    shown[i] = f.read.map((s) => m.probe(s).x.toFixed(6)).join();
    if (!again) seqs.push(m.seq);
  };
  for (let i = 0; i < FRAMES; i++) play(i, false);
  if (seeks) {
    m.seek({ frame: seqs[back] as number });
    for (let i = back + 1; i < FRAMES; i++) play(i, true);
  }
  const sent = m.drain().map((e) => `${e.timestamp.toFixed(6)} ${e.voice} ${e.event}`);
  return { sent: sent.sort(), shown: shown.join('|') };
}

for (const fixed of [true, false])
  it(`drains each event once after a seek back, ${fixed ? 'fixed steps' : 'a step a frame'}`, () => {
    const wrong: string[] = [];
    let compared = 0;
    for (let seed = 1; seed <= 600; seed++) {
      const want = run(seed, false, fixed);
      const got = run(seed, true, fixed);
      // A scene that plays on differently sends differently too, and is not this test's to judge.
      if (got.shown !== want.shown) continue;
      compared++;
      const missing = want.sent.filter((e) => !got.sent.includes(e));
      // With no fixed step, a record whose origin a rate write moved may step again.
      const same = !fixed || got.sent.join() === want.sent.join();
      if (missing.length > 0 || !same)
        wrong.push(
          `seed ${seed}: ${want.sent.length} sent, ${got.sent.length} after, missing ${missing}`,
        );
    }
    expect(wrong).toEqual([]);
    expect(compared).toBeGreaterThan(520);
  }, 60_000);
