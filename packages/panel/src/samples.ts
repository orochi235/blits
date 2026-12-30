import type { Watched, WatchedFrame } from '@msb235/blits';
import { sameSubject } from './ids.js';
import { pulledPose, readPose } from './pose.js';
import type { Sample } from './protocol.js';

/** How far back a newly picked subject's plot is filled from history, ms. */
export const BACKFILL_MS = 10_000;
const BACKFILL_STEP_MS = 100;

export const sampleOf = (
  e: Watched,
  frame: WatchedFrame<unknown, unknown>,
  subject: unknown,
): Sample | null => {
  let probe: (typeof frame.probed)[number] | undefined;
  // A probe of one role reads that role alone, not the pose the subject shows.
  for (const p of frame.probed)
    if (p.role === undefined && p.pose !== undefined && sameSubject(p.subject, subject)) probe = p;
  // After a probe, only the pulls made since count, each over the channels it wrote. An older copy
  // of blits numbers no read, so its probe stands.
  const since = probe?.order;
  const pulls =
    probe === undefined
      ? frame.pulled
      : frame.pulled.filter((p) => since !== undefined && (p.order ?? since) > since);
  const pull = pulledPose(e, pulls, subject, frame.now, probe?.pose);
  const pulled = pull?.fields;
  const probeTime = probe?.sampled ?? frame.now;
  const at = pull?.at ?? probeTime;
  if (!Number.isFinite(at)) return null;
  const sameSample = Object.is(at, probeTime);
  // A watcher called before this one can have moved the mix on since the frame.
  const moved = e.mix.seq !== frame.seq;
  let pose: unknown = sameSample ? probe?.pose : undefined;
  let read = false;
  let readKeys: string[] | undefined;
  if (
    probe === undefined &&
    Object.is(at, frame.now) &&
    (moved || e.sampled === undefined || Object.is(at, e.sampled)) &&
    (pulled === undefined || e.channels.some((name) => !Object.hasOwn(pulled, name)))
  )
    try {
      pose = moved ? e.mix.project({ frame: frame.seq }).probe(subject) : e.read(subject);
      read = true;
      if (pulled !== undefined) {
        const rest = Object.entries(pose as object).filter(([k]) => !Object.hasOwn(pulled, k));
        const { values, colors } = readPose(Object.fromEntries(rest), e);
        readKeys = [...Object.keys(values), ...Object.keys(colors)];
      }
    } catch {
      if (pulled === undefined) return null;
    }
  if (pulled !== undefined) pose = { ...(pose as object | undefined), ...pulled };
  // A handle gives its weight as the mix stands now, and no history says what it was.
  const weights: Record<number, number> = {};
  if (!moved)
    for (const h of frame.voices)
      try {
        weights[h.id] = h.weightOf(subject);
      } catch {}
  const sample: Sample = { now: at, ...readPose(pose, e), weights, read };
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
  for (let i = 0; i <= BACKFILL_MS / BACKFILL_STEP_MS; i++) {
    const t = from + i * BACKFILL_STEP_MS;
    if (!(t < now)) break;
    // Stamped as a live sample is, by the time it reads at: steps inside one grid cell are one sample.
    const at = e.sampledAt?.(t) ?? t;
    // The grid can round the first back past the window, or past what history holds.
    if (at < from || at <= prev) continue;
    prev = at;
    try {
      out.push({ now: at, ...readPose(e.read(subject, t), e), weights: {}, read: true });
    } catch {}
  }
  return out;
};
