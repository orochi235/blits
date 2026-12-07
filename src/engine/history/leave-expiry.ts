import type { Mixer } from '../mix/mixer.js';
import type { Voice } from '../voice/voice.js';
import { packHeld } from './pack.js';
import { pageOut } from './paging.js';

const checks = new WeakMap<object, Map<object, (reach: number) => boolean>>();

/** Monitor the voices with leavings without visiting every voice on each sync. */
export function watchLeavings<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): void {
  if (mix.projecting || voice.left === null) return;
  let active = checks.get(mix);
  if (active === undefined) {
    active = new Map();
    checks.set(mix, active);
  }
  if (!active.has(voice)) {
    active.set(voice, (reach) => {
      const left = voice.left;
      if (left === null) return false;
      const keys = mix.keys;
      left.expire(
        reach,
        keys === null
          ? null
          : (e) =>
              pageOut(
                mix,
                'left',
                voice.id,
                keys.key(e.subject),
                [e],
                (x) => [x.held === null ? null : packHeld(voice, x.held), x.sync, x.ramp, x.parted],
                reach,
              ),
      );
      if (left.empty) {
        voice.left = null;
        return false;
      }
      return true;
    });
  }
}

export function expireLeavings(mix: object, reach: number): void {
  const active = checks.get(mix);
  if (active !== undefined)
    for (const [voice, prune] of active) if (!prune(reach)) active.delete(voice);
}
