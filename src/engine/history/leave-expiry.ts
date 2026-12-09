import type { Paged } from '../../types.js';
import type { Mixer } from '../mix/mixer.js';
import type { Subject } from '../subject/subject.js';
import type { Voice } from '../voice/voice.js';
import { packHeld } from './pack.js';
import { type Key, PagedLives, page, pageOut } from './paging.js';

type Paused = { at: number; seq: number };
const checks = new WeakMap<object, Map<object, (reach: number, paused?: Paused) => boolean>>();

/** Monitor the voices with leavings without visiting every voice on each sync. */
export function watchLeavings<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  if (mix.projecting || voice.left === null) return;
  let active = checks.get(mix);
  if (active === undefined) {
    active = new Map();
    checks.set(mix, active);
  }
  if (!active.has(voice)) {
    active.set(voice, (reach, paused) => {
      const left = voice.left;
      if (left === null) return false;
      const keys = mix.keys;
      if (keys !== null) {
        const pages = new PagedLives();
        for (const e of left.all()) {
          if (e.at >= reach) break;
          const key = keys.key(e.subject);
          pageSends(mix, voice, key, e.held, reach, pages.add);
          pageOut(
            mix,
            'left',
            voice.id,
            key,
            [e],
            (x) => [x.held === null ? null : packHeld(voice, x.held), x.sync, x.ramp, x.parted],
            reach,
            e.order,
            pages.add,
          );
        }
        const records = pages.packed();
        if (records.length > 0) page(mix.transport, records, reach);
      }
      left.expire(reach, null, paused);
      if (left.empty) {
        voice.left = null;
        return false;
      }
      return true;
    });
  }
}

export function expireLeavings(mix: object, reach: number, paused?: Paused): void {
  const active = checks.get(mix);
  if (active !== undefined)
    for (const [voice, prune] of active) if (!prune(reach, paused)) active.delete(voice);
}

/** Pages a subject life's remaining step-send counts alongside its record. */
export function pageSends<I, O>(
  mix: Mixer<I, O>,
  voice: Voice<I, O>,
  subject: Key,
  held: Subject<unknown> | null | undefined,
  reach: number,
  collect?: (r: Paged) => void,
): void {
  const log = held == null ? undefined : mix.sends?.get(held);
  if (log === undefined) return;
  const out: { seq: number; at: number; n: number }[] = [];
  for (let i = log[0] === -1 ? 3 : 0; i < log.length; i += 3)
    out.push({ seq: log[i] as number, at: log[i + 1] as number, n: log[i + 2] as number });
  pageOut(mix, 'sent', voice.id, subject, out, (e) => e.n, reach, held?.lifeOrder, collect);
}
