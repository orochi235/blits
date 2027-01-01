import type { Paged } from '../../types.js';
import { sentRows } from '../fold/step-sends.js';
import type { Mixer } from '../mix/mixer.js';
import type { Subject } from '../subject/subject.js';
import type { Voice } from '../voice/voice.js';
import type { Frames } from './frames.js';
import { packWhole } from './pack.js';
import { PagedLives, page, pageOut } from './paging.js';
import type { Paused } from './seek/leavings.js';
import { Restored } from './seek/restored.js';
import { pageSent, SentPages } from './sent-pages.js';

type Expire = (
  reach: number,
  first: number,
  frames: Frames,
  from: number,
  paused?: Paused,
) => boolean;
const checks = new WeakMap<object, Map<object, Expire>>();

/** Monitor the voices with leavings, or records a seek put back from one, without visiting every voice on each sync. */
export function watchLeavings<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  if (mix.projecting) return;
  let active = checks.get(mix);
  if (active === undefined) {
    active = new Map();
    checks.set(mix, active);
  }
  if (!active.has(voice)) {
    active.set(voice, (reach, first, frames, from, paused) => {
      const { left, subjects } = voice;
      const pending = subjects instanceof Restored && subjects.expire(reach, paused);
      if (left === null) return pending;
      const keys = mix.keys;
      if (keys !== null) {
        const pages = new PagedLives();
        const batch = { collect: pages.add, sent: new SentPages() };
        left.outgoing(
          first,
          frames,
          (e) => {
            const key = keys.key(e.subject);
            pageSends(mix, voice, e.subject, e.held, reach, batch);
            pageOut(
              mix,
              'left',
              voice.id,
              key,
              [e],
              (x) => [
                x.held === null ? null : packWhole(mix, voice, x.held),
                x.sync,
                x.ramp,
                x.parted,
                x.dropOrder,
              ],
              reach,
              e.order,
              pages.add,
            );
          },
          from,
        );
        const records = pages.packed();
        if (records.length > 0) {
          page(mix.transport, records, reach);
          batch.sent.commit();
        }
      }
      left.expire(first, null, frames, from);
      if (left.empty) {
        voice.left = null;
        return pending;
      }
      return true;
    });
  }
}

/** Stops monitoring a voice when it leaves all live history. */
export function unwatchLeavings(mix: object, voice: object): void {
  checks.get(mix)?.delete(voice);
}

export function hasLeavings(mix: object): boolean {
  return (checks.get(mix)?.size ?? 0) > 0;
}

export function expireLeavings<I, O>(mix: Mixer<I, O>, reach: number, paused?: Paused): void {
  const active = checks.get(mix);
  if (active === undefined || active.size === 0) return;
  const transport = mix.transport;
  const frames = transport.frames;
  const from = transport.memoryFrom();
  const seed = frames.landingAt(from);
  // A seed before the boundary only answers time reads after its frame, which include its drop.
  const first = Number.isNaN(reach)
    ? Number.NaN
    : seed === undefined
      ? (frames.first?.seq ?? Infinity)
      : seed.seq + (seed.at < from ? 1 : 0);
  for (const [voice, prune] of active)
    if (!prune(reach, first, frames, from, paused)) active.delete(voice);
}

/** Pages a subject life's remaining step-send counts alongside its record. */
export function pageSends<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: I,
  held: Subject<unknown> | null | undefined,
  reach: number,
  batch: { collect: (r: Paged) => void; sent: SentPages },
): void {
  const log = held == null ? undefined : mix.sends?.get(held);
  if (held == null || log === undefined) return;
  const out = sentRows(log, log[0] === -1 ? 3 : 0, log.length);
  pageSent(mix, voice, subject, held, log, out, (e) => e.count, reach, batch);
}
