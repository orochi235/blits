import type { Doubt } from '../../../types.js';
import { catchUpOf, framesCover } from '../../fold/catch-up.js';
import type { Mixer } from '../../mix/mixer.js';
import { eachBall } from '../../mix/signals/around.js';
import { roleKey } from '../../mix/signals/blend.js';
import type { Subject } from '../../subject/subject.js';
import { stepOf } from '../../time/clock.js';
import { isRested } from '../../voice/records/record.js';
import type { Voice } from '../../voice/voice.js';
import { same as sameHostValue } from '../host-equal.js';
import { captureTouches, type HostFields, touchedFields } from '../host-touches.js';
import { sampledIndex } from '../sorted.js';

type HostChange<I> = (subject: I, from: number, reads: readonly string[]) => boolean;
const hostReads = new WeakMap<
  object,
  {
    changed: HostChange<never>;
    scoped(subject: never): HostFields | undefined;
  }
>();
const savedSamples = new WeakMap<Subject<unknown>, Record<string, unknown>>();

export function noteSavedSample(held: Subject<unknown>, delta: Record<string, unknown>): void {
  savedSamples.set(held, delta);
}

/** The field snapshots cannot tell which subject's probe took each step in a historical gap. */
export function assessHostChanges<I, O>(source: Mixer<I, O>, copy: Mixer<I, O>, seq: number) {
  if (source.hostLog.length === 0 && source.hostTouches.size === 0) return;
  const log = source.hostLog.filter((entry) => entry.seq <= seq).map((entry) => ({ ...entry }));
  const touches = [...source.hostTouches.values()]
    .filter((frame) => frame.seq <= seq)
    .map(captureTouches);
  const changed: HostChange<I> = (subject, from, reads) => {
    const base = log[sampledIndex(log, from)]?.fields;
    if (base === undefined) return true;
    const values = reads.map((name) => base[name]);
    const differs = (fields: HostFields) =>
      !sameHostValue(
        values,
        reads.map((name) => fields[name]),
      );
    for (const entry of log) {
      if (entry.at < from) continue;
      // Those of the frame it starts from were read before it.
      if (differs(entry.fields) || (entry.at > from && entry.earlier?.some(differs))) return true;
    }
    for (const frame of touches) {
      if (frame.at < from) continue;
      if (frame.subjects.get(subject)?.snapshots?.some(differs)) return true;
    }
    return false;
  };
  const frame = touches.find((entry) => entry.seq === seq);
  hostReads.set(copy, {
    changed: changed as HostChange<never>,
    scoped: (subject) => (frame === undefined ? undefined : touchedFields(frame, subject)),
  });
  return frame;
}

/**
 * Per channel, the least sure voice that fed it this frame. `skipped` is a read ahead past frames it
 * did not play, where a voice leaving at rest may have rested in one of them.
 */
export function doubts<I, O>(
  mix: Mixer<I, O>,
  subject: I,
  skipped = false,
): { [K in keyof O]-?: Doubt } {
  const out = {} as Record<string, Doubt>;
  for (const name of mix.names) out[name] = 'exact';
  const rank = { exact: 0, stepped: 1, held: 2 } as const;
  // A voice still waiting on an anchor nothing has answered may yet play, or stop, by now.
  for (const voice of mix.cued) {
    const anchor = voice.spec.anchor;
    if (anchor === undefined || voice.state === 'done' || voice.muted) continue;
    const waiting =
      (voice.state === 'pending' && !Number.isFinite(voice.start)) ||
      (voice.state !== 'pending' &&
        voice.state !== 'fading' &&
        (anchor.out !== undefined || anchor.end !== undefined) &&
        !Number.isFinite(voice.outAt));
    if (!waiting || !mix.aims(voice, subject)) continue;
    for (const slot of voice.slots) out[mix.names[slot] as string] = 'held';
  }
  if (skipped)
    for (const voice of mix.cued) {
      if (voice.out?.rest !== true || voice.state === 'done' || voice.muted) continue;
      if (!mix.aims(voice, subject)) continue;
      const held = voice.everyone ?? voice.subjects.get(subject);
      if (held !== undefined && isRested(held)) continue;
      if (voice.parted?.has(subject)) continue;
      for (const slot of voice.slots) out[mix.names[slot] as string] = 'held';
    }
  const head = mix.chain(subject);
  const feed = (voice: Voice<I, O>, held: Subject<unknown>) => {
    if (voice.state === 'done' || voice.muted || held.weight <= 0) return;
    const d = doubtOf(mix, voice, subject, held);
    const delta = held.delta;
    const role = roleKey(voice);
    const bands = role === undefined ? held.bands : head?.roles?.get(role);
    for (const [i, slot] of voice.slots.entries()) {
      const name = mix.names[slot] as string;
      // A channel it left out of this read, which the fold skipped, took nothing of its doubt.
      if (
        bands?.[role === undefined ? i : slot] === 2 ||
        (delta !== null && delta[name] === undefined)
      )
        continue;
      if (rank[d] > rank[out[name] as Doubt]) out[name] = d;
    }
  };
  for (let held: Subject<unknown> | null = head; held !== null; held = held.next)
    if (held.voice !== null) feed(held.voice as Voice<I, O>, held);
  // A voice sharing one record is in no chain; its record holds the weight the fold just gave.
  for (const voice of mix.sharers)
    if (voice.everyone !== null && voice.state !== 'pending') feed(voice, voice.everyone);
  return out as { [K in keyof O]-?: Doubt };
}

/**
 * Whether a voice's steps land the same however its reads fall: a fixed interval, and no `maxDt`,
 * which drops the steps a long gap would take.
 */
export function fixedSteps<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): boolean {
  return stepOf(mix, voice) !== undefined && mix.opts.maxDt === undefined;
}

/**
 * Whether a record reads its weight back whole. One whose inputs alone were recorded reads its ball
 * where it is now, which may move, so it is no surer than the ball read by itself.
 */
function replaysWhole<I, O>(mix: Mixer<I, O>, held: Subject<unknown> | undefined): boolean {
  const replay = held?.replay;
  return typeof replay?.[sampledIndex(replay, mix.sampled)]?.value === 'number';
}

/** Whether a weight depends on an external value that a projection cannot predict. */
function readsLiveInput(weight: unknown): boolean {
  if (typeof weight !== 'function') return false;
  if ('input' in weight && weight.input) return true;
  let spatial = false;
  eachBall(weight, () => {
    spatial = true;
  });
  return spatial;
}

function doubtOf<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown>,
): Doubt {
  const weight = voice.spec.weight;
  if (held.unknown) return 'held';
  // A weight read back whole is what the mix used then, so its signal's state is moot.
  const replayed = replaysWhole(mix, held);
  if (!replayed && readsLiveInput(weight)) return 'held';
  for (let owner = voice.owner; owner !== null; owner = owner.owner) {
    const signal = owner.spec.weight;
    if (readsLiveInput(signal) && !replaysWhole(mix, owner.subjects.get(subject))) return 'held';
  }
  const reads = voice.patch.reads;
  const host = hostReads.get(mix);
  if (reads !== undefined && reads.length > 0 && savedSamples.get(held) !== held.delta) {
    const then = host?.scoped(subject as never) ?? mix.hostThen?.fields;
    if (then === undefined || !reads.every((f) => f in then)) return 'held';
  }
  if (mix.sampled > (held.from ?? mix.sampled)) {
    const fixed =
      fixedSteps(mix, voice) || (catchUpOf(mix, voice) === 'frames' && framesCover(mix, held));
    const changed = reads && host?.changed(subject as never, held.from as number, reads);
    // A read ahead reads a signal's state at every known event, and one step across a stretch
    // with none in it is as good as any number; a read back steps it from a copy in one go.
    const kept = held.kept !== null && held.kept.size > 0 && !replayed && mix.backward;
    if ((voice.patch.step && (!fixed || changed)) || kept) return 'stepped';
  }
  // A seek stepped it from a copy, and what it keeps now goes on from there.
  if (held.copied && held.kept !== null && held.kept.size > 0 && !replayed) return 'stepped';
  return 'exact';
}
