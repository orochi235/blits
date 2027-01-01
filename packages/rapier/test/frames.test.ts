import type { Tape } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { FrameLog } from '../src/frames.js';
import { madeSince, standOf } from '../src/tape.js';

it('can find an exact frame when an older frame is on the open tolerance boundary', () => {
  const frames = new FrameLog(
    'test',
    Math.floor,
    () => ({ now: 0, timestamp: 0 }),
    () => 0,
  );
  for (const at of [0, 1]) frames.record({ at, seq: at, pushes: {}, holds: {}, goals: {} }, at - 1);
  expect(frames.has(1, 1)).toBe(true);
  expect(frames.has(2, 1)).toBe(false);
});

it('prefers an exact frame to an earlier frame inside the tolerance', () => {
  const frames = new FrameLog(
    'test',
    Math.floor,
    () => ({ now: 0, timestamp: 0 }),
    () => 0,
  );
  for (const at of [0, 0.5, 1])
    frames.record({ at, seq: at * 2, pushes: {}, holds: {}, goals: {} }, at - 0.5);
  expect(frames.near(1, 1)?.at).toBe(1);
  expect(frames.near(0.75, 1)?.at).toBe(0);
});

it.each([true, false])(
  'stores distinct frames for equal tape timestamps with idAt=%s',
  (withId) => {
    const history = createHistory({}, { branching: true, now: () => 1 });
    const tape: Tape = withId
      ? {
          ...history,
          idAt: (i) =>
            i === 0 ? history.branches().find((branch) => branch.current)?.id : undefined,
        }
      : history;
    const op = { apply() {}, invert: () => ({ apply() {}, invert: () => op }) };
    tape.recordEntry([op], 'first');
    history.undo();
    tape.recordEntry([op], 'second');
    history.undo();
    const branches = tape.branches();
    expect(branches).toHaveLength(2);
    expect(branches[0]?.timestamp).toBe(branches[1]?.timestamp);

    const frames = new FrameLog(
      'test',
      Math.floor,
      () => ({ now: 0, timestamp: 0 }),
      () => 0,
    );
    const record = (force: number) =>
      frames.record({ at: 20, seq: force, pushes: { 0: [force] }, holds: {}, goals: {} }, 0);
    const before = standOf(tape);
    const current = branches.find((b) => b.current)?.id as number;
    const other = branches.find((b) => !b.current)?.id as number;
    record(1);
    frames.stash(other, 0);
    record(2);
    frames.stash(current, 0);

    tape.switchBranch(other);
    const after = standOf(tape);
    if (before === undefined || after === undefined) throw new Error('missing tape stand');
    const picked = madeSince(tape, before, after, (id) => frames.kept(id), false);
    expect(picked).toEqual({ made: 'none', to: other });
    frames.unstash(other, 0);
    expect(frames.atStep(20)?.pushes).toEqual({ 0: [1] });
    frames.unstash(current, 0);
    expect(frames.atStep(20)?.pushes).toEqual({ 0: [2] });
  },
);

it('identifies a retained branch when replay changes the next call and idAt is unavailable', () => {
  let now = 10;
  const history = createHistory({}, { branching: true, now: () => now });
  const tape: Tape = { ...history, idAt: undefined };
  const op = { apply() {}, invert: () => ({ apply() {}, invert: () => op }) };
  tape.recordEntry([op], 'first');
  history.undo();
  now = 20;
  tape.recordEntry([op], 'second');
  history.undo();

  const old = standOf(tape);
  const selected = tape.branches().find((branch) => !branch.current)?.id;
  if (old === undefined || selected === undefined) throw new Error('missing branch');
  tape.switchBranch(selected);
  tape.goto(1);
  const replayed = standOf(tape);
  if (replayed === undefined) throw new Error('missing replayed branch');
  expect(madeSince(tape, old, replayed, (id) => id === selected, false)).toEqual({
    made: 'tape',
    to: selected,
  });
});
