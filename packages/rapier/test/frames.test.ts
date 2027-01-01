import type { Tape } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { FrameLog } from '../src/frames.js';
import { madeSince, standOf } from '../src/tape.js';

it('can find an exact frame when an older frame is on the open tolerance boundary', () => {
  const frames = new FrameLog('test', Math.floor);
  for (const at of [0, 1]) frames.record({ at, seq: at, pushes: {}, holds: {}, goals: {} }, at - 1);
  expect(frames.has(1, 1)).toBe(true);
  expect(frames.has(2, 1)).toBe(false);
});

it('prefers an exact frame to an earlier frame inside the tolerance', () => {
  const frames = new FrameLog('test', Math.floor);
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

    const frames = new FrameLog('test', Math.floor);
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

it.each([false, true])('identifies an ID-less call with partial IDs: %s', (partial) => {
  let now = 10;
  const history = createHistory({}, { branching: true, now: () => now });
  const tape: Tape = {
    ...history,
    idAt: partial ? (i) => (i === 0 ? 100 : undefined) : undefined,
  };
  const op = { apply() {}, invert: () => ({ apply() {}, invert: () => op }) };
  tape.recordEntry([op], 'ancestor');
  now = 15;
  tape.recordEntry([op], 'first');
  history.undo();
  now = 20;
  tape.recordEntry([op], 'second');
  history.undo();

  const old = standOf(tape);
  const selected = tape.branches().find((branch) => !branch.current)?.id;
  if (old === undefined || selected === undefined) throw new Error('missing branch');
  tape.switchBranch(selected);
  tape.goto(2);
  const replayed = standOf(tape);
  if (replayed === undefined) throw new Error('missing replayed branch');
  expect(madeSince(tape, old, replayed, (id) => id === selected, false)).toEqual({
    made: 'tape',
    to: selected,
  });
});

it('keeps the logged prefix of each sibling across an earlier exchange', () => {
  const log = new FrameLog('test', Math.floor);
  const frame = (at: number, force: number, from: number) =>
    log.record({ at, seq: at, pushes: { 0: [force] }, holds: {}, goals: {} }, from);
  frame(0, 0, -1);
  frame(10, 1, 0);
  frame(20, 2, 10);
  frame(30, 3, 20);
  log.stash(1, 25, [1, 2]);
  frame(30, 4, 25);
  log.stash(2, 15, [1, 2, 3]);
  frame(30, 5, 15);
  log.stash(3, 12, [1, 2, 3]);
  log.unstash(1, 12);
  expect([13, 20, 22, 29].map((step) => log.atStep(step)?.pushes[0])).toEqual([[2], [2], [3], [3]]);
  log.stash(1, 12, [1, 2, 3]);
  log.unstash(2, 12);
  expect([13, 20, 22, 29].map((step) => log.atStep(step)?.pushes[0])).toEqual([[2], [2], [3], [4]]);
  log.stash(2, 12, [1, 2, 3]);
  log.unstash(3, 12);
  expect([13, 20, 22, 29].map((step) => log.atStep(step)?.pushes[0])).toEqual([[2], [5], [5], [5]]);
});

it('identifies the replayed ancestor before inspecting the pending nested branch', () => {
  let now = 10;
  const history = createHistory({}, { branching: true, now: () => now });
  const tape: Tape = { ...history, idAt: undefined };
  const op = { apply() {}, invert: () => ({ apply() {}, invert: () => op }) };
  tape.recordEntry([op], 'ancestor');
  now = 20;
  tape.recordEntry([op], 'original');
  history.undo();
  now = 30;
  tape.recordEntry([op], 'alternate');
  history.undo();
  const original = tape.branches().find((b) => !b.current)?.id;
  if (original === undefined) throw new Error('missing original branch');
  tape.switchBranch(original);
  history.undo();
  const old = standOf(tape);
  tape.redo();
  const replayed = standOf(tape);
  if (old === undefined || replayed === undefined) throw new Error('missing stand');
  expect(madeSince(tape, old, replayed, (id) => id === original, false)).toEqual({
    made: 'tape',
    nested: original,
  });
  const log = new FrameLog('test', Math.floor);
  const frame = (at: number, force: number, from: number) =>
    log.record({ at, seq: at, pushes: { 0: [force] }, holds: {}, goals: {} }, from);
  frame(0, 0, -1);
  frame(10, 1, 0);
  frame(20, 2, 10);
  frame(30, 3, 20);
  log.stash(original, 20);
  frame(30, 4, 20);
  const alternate = tape.branches().find((branch) => !branch.current)?.id;
  if (alternate === undefined) throw new Error('missing alternate branch');
  log.pick(original, 5, [original, alternate], true);
  expect(log.atStep(10)?.pushes[0]).toEqual([1]);
  expect(log.atStep(20)?.pushes[0]).toEqual([2]);
  expect(log.atStep(30)?.pushes[0]).toEqual([3]);
});
