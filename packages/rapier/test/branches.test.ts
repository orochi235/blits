import R2 from '@dimforge/rapier2d-compat';
import { type HistoryStore, kit, type Paged, patch } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { channels2, type Pose2, physics } from '../src/index.js';
import { at } from './scenes.js';

await R2.init();

/**
 * A 1 kg ball with gravity off, pushed by the host's `force` as each frame reads it, and kicked at
 * the frames in `kicks`. `play(to, force)` syncs on to frame `to`; `seek(f)` goes back to frame `f`.
 */
function ball(kicks: Record<number, number[]>, store?: HistoryStore) {
  const sim = physics<Pose2>(kit<Pose2>(channels2), {
    rapier: R2,
    gravity: [0, 0],
    history: {
      ms: store === undefined ? 10_000 : 100,
      every: 50,
      tape,
      ...(store === undefined ? {} : { store }),
    },
  });
  const b = sim.body(R2.RigidBodyDesc.dynamic(), R2.ColliderDesc.ball(0.5).setMass(1));
  let force = 0;
  b.drive({
    patch: patch<object, Pose2>(100_000, () => ({ force: [force, 0] }), { writes: ['force'] }),
  });
  let f = -1;
  let shift = 0;
  return {
    sim,
    play(to: number, read: (f: number) => number, kicking = true) {
      while (f < to) {
        f++;
        force = read(f);
        sim.sync(at(f) + shift);
        const kick = kicks[f];
        if (kicking && kick !== undefined) b.impulse(kick);
      }
    },
    kick: (v: number[]) => b.impulse(v),
    seek(to: number) {
      sim.mix.seek(at(to));
      shift += at(f) - at(to);
      f = to;
    },
    state() {
      const r = (sim.world() as unknown as R2.World).getRigidBody(0);
      return { ...r.translation(), v: r.linvel() };
    },
  };
}

it('pushes a branch picked again by the frames it logged, not those of the branch it left', () => {
  const kicks = { 20: [0, 1], 30: [0, 1] };
  const want = ball(kicks);
  // Back on the first branch, the frame the tape makes a call again in, the one after the frame
  // it was made in, reads what that branch read.
  want.play(40, (f) => (f <= 10 || f === 21 || f === 31 ? 1 : 0));

  const got = ball(kicks);
  got.play(40, () => 1);
  got.seek(10);
  // A call of the host's leaves the first branch aside, and this one logs other frames.
  got.play(15, () => -1, false);
  got.kick([0, -1]);
  got.play(40, () => -1, false);
  got.seek(10);
  const first = got.sim.mix.tape?.branches().find((b) => !b.current);
  got.sim.mix.tape?.switchBranch(first?.id as number);
  got.play(40, () => 0, false);
  expect(got.state()).toEqual(want.state());
});

it('distinguishes tape branches with the same first-call timestamp', () => {
  const old = { 20: [0, 1] };
  const want = ball(old);
  want.play(40, (f) => (f <= 10 || f === 21 ? 1 : 0));
  const got = ball(old);
  got.play(40, () => 1);
  got.seek(10);
  got.play(20, () => -1, false);
  got.kick([0, -1]);
  got.play(40, () => -1, false);
  got.seek(10);
  const tape = got.sim.mix.tape;
  const branches = tape?.branches() ?? [];
  expect(branches).toHaveLength(2);
  expect(branches[0]?.timestamp).toBe(branches[1]?.timestamp);
  tape?.switchBranch(branches[0]?.id as number);
  got.play(40, () => 0, false);
  expect(got.state()).toEqual(want.state());
});

it('loads an evicted branch’s recorded controls under its stable id', async () => {
  const records: Paged[] = [];
  const store: HistoryStore = {
    page: (out) => {
      records.push(...(JSON.parse(JSON.stringify(out)) as Paged[]));
    },
    cut: (seq) => {
      for (let n = records.length - 1; n >= 0; n--)
        if ((records[n] as Paged).seq > seq) records.splice(n, 1);
    },
    load: async () => records,
  };
  const old = { 12: [0, 1] };
  const want = ball(old);
  want.play(40, (f) => (f <= 10 || f === 13 ? 1 : 0));
  const got = ball(old, store);
  got.play(16, () => 1);
  got.seek(10);
  got.play(11, () => -1, false);
  got.kick([0, -1]);
  got.play(40, () => -1, false);
  expect(
    records.some(
      (r) => typeof r.subject === 'string' && /^blits-rapier branch \d+$/.test(r.subject),
    ),
  ).toBe(true);
  await got.sim.mix.prepare(at(10));
  got.seek(10);
  const tape = got.sim.mix.tape;
  tape?.switchBranch(tape.branches().find((b) => !b.current)?.id as number);
  got.play(40, () => 0, false);
  expect(got.state()).toEqual(want.state());
});
