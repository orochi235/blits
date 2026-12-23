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
  let pose: unknown;
  for (const p of frame.probed) if (sameSubject(p.subject, subject)) pose = p.pose;
  let read = false;
  let readKeys: string[] | undefined;
  if (pose === undefined) {
    const pulled = pulledPose(e, frame.pulled, subject);
    pose = pulled;
    if (pulled === undefined || e.channels.some((name) => !Object.hasOwn(pulled, name)))
      try {
        const whole = e.read(subject);
        pose = pulled === undefined ? whole : { ...(whole as object), ...pulled };
        read = true;
        if (pulled !== undefined) {
          const rest = Object.entries(whole as object).filter(([k]) => !Object.hasOwn(pulled, k));
          const { values, colors } = readPose(Object.fromEntries(rest), e);
          readKeys = [...Object.keys(values), ...Object.keys(colors)];
        }
      } catch {
        if (pulled === undefined) return null;
      }
  }
  const weights: Record<number, number> = {};
  for (const h of frame.voices)
    try {
      weights[h.id] = h.weightOf(subject);
    } catch {}
  const sample: Sample = { now: frame.now, ...readPose(pose, e), weights, read };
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
    if (t === prev) continue;
    prev = t;
    try {
      out.push({ now: t, ...readPose(e.read(subject, t), e), weights: {}, read: true });
    } catch {}
  }
  return out;
};
