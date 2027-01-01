import type { Watched, WatchedFrame } from '@msb235/blits';
import { sameSubject } from './ids.js';
import { pulledPose, readPose, readsSubject } from './pose.js';
import type { Sample } from './protocol.js';

/** How far back a newly picked subject's plot is filled from history, ms. */
export const BACKFILL_MS = 10_000;
const BACKFILL_STEP_MS = 100;

function lastRead<T>(reads: readonly T[], usable: (read: T) => boolean): T | undefined {
  for (let i = reads.length - 1; i >= 0; i--) {
    const read = reads[i] as T;
    if (usable(read)) return read;
  }
  return undefined;
}

export const sampleOf = (
  e: Watched,
  frame: WatchedFrame<unknown, unknown>,
  subject: unknown,
): Sample | null => {
  const wholeProbe = (p: (typeof frame.probed)[number]) =>
    p.role === undefined && p.pose !== undefined && sameSubject(p.subject, subject);
  let probe = lastRead(frame.probed, wholeProbe);
  let at = probe?.sampled ?? frame.now;
  const order = probe?.order;
  // An older copy of blits numbers no reads, so its whole probe stands.
  if (probe === undefined || order !== undefined) {
    const last = lastRead(
      frame.pulled,
      (p) => (order === undefined || (p.order ?? order) > order) && readsSubject(p, subject),
    );
    if (last !== undefined) {
      at = last.sampled ?? frame.now;
      if (!Object.is(at, probe?.sampled ?? frame.now))
        probe = lastRead(
          frame.probed,
          (p) => Object.is(p.sampled ?? frame.now, at) && wholeProbe(p),
        );
    }
  }
  if (!Number.isFinite(at)) return null;
  const pulled = pulledPose(e, frame.pulled, subject, frame.now, at, probe);
  const captured = frame.observed?.get(subject);
  const observed = captured?.sampled === at ? captured : undefined;
  let pose: unknown = probe?.pose;
  const read =
    probe === undefined &&
    observed?.pose !== undefined &&
    (pulled === undefined || e.channels.some((name) => !Object.hasOwn(pulled, name)));
  let readKeys: string[] | undefined;
  if (read) {
    pose = observed?.pose;
    if (pulled !== undefined) {
      const rest = Object.entries(pose as object).filter(([k]) => !Object.hasOwn(pulled, k));
      const { values, colors } = readPose(Object.fromEntries(rest), e);
      readKeys = [...Object.keys(values), ...Object.keys(colors)];
    }
  }
  if (pulled !== undefined) pose = { ...(pose as object | undefined), ...pulled };
  if (pose === undefined) return null;
  const sample: Sample = { now: at, ...readPose(pose, e), weights: observed?.weights ?? {}, read };
  if (readKeys !== undefined) sample.readKeys = readKeys;
  return sample;
};

export const backfill = (e: Watched, subject: unknown): Sample[] => {
  const h = e.history;
  const now = e.mix.now;
  if (h === undefined || !Number.isFinite(now)) return [];
  const out: Sample[] = [];
  const from = Math.max(e.reach, now - Math.min(BACKFILL_MS, h.ms));
  let prev = Number.NEGATIVE_INFINITY;
  const sampledAt = (t: number) => e.sampledAt?.(t) ?? t;
  const add = (t: number, at: number) => {
    if (at < from || at <= prev) return;
    prev = at;
    try {
      out.push({ now: at, ...readPose(e.read(subject, t), e), weights: {}, read: true });
    } catch {}
  };
  const first = sampledAt(from);
  if (first < from && from < now) {
    // Find the first eligible cell between the window edge and the first regular stride.
    let lo = from;
    let hi = Math.min(now, from + BACKFILL_STEP_MS);
    if (sampledAt(hi) >= from) {
      for (let mid = lo + (hi - lo) / 2; lo < mid && mid < hi; mid = lo + (hi - lo) / 2) {
        if (sampledAt(mid) < from) lo = mid;
        else hi = mid;
      }
      if (hi < now) add(hi, sampledAt(hi));
    }
  } else if (from < now) add(from, first);
  for (let i = 1; i <= BACKFILL_MS / BACKFILL_STEP_MS; i++) {
    const t = from + i * BACKFILL_STEP_MS;
    if (!(t < now)) break;
    add(t, sampledAt(t));
  }
  return out;
};
