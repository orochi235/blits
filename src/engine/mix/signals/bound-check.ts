import type { Setting } from '../../../types.js';
import { sourceOf } from '../../../values/motion/easing/remap.js';
import { warnOnce } from '../../../warn.js';
import type { Places } from '../../history/seek/places.js';
import { passAt, phaseOf } from '../../time/clock.js';
import { delayAhead } from '../../voice/stagger/delay.js';
import type { Bound } from './bound.js';

/** How many frames apart a bound checks its signal, and how many subjects it reads. */
export const checkEvery = 8;
export const checkSubjects = 4;

/** Warns once per bound about an index the mix never handed out. */
export function vet<I, O>(b: Bound<I, O>, out: Int32Array, count: number, n: number): void {
  for (let k = 0; k < count; k++) {
    const i = out[k] as number;
    if (i >= 0 && i < n) continue;
    b.vets = false;
    const voice = b.voice;
    warnOnce(
      b.indexWarning,
      `${voice.spec.name ?? `voice ${voice.id}`}'s within finder found index ${i}, which place never handed out: it is skipped`,
    );
    return;
  }
}

/** Reads each sampled subject as at first sight, without keeping state on the voice. */
export function check<I, O>(b: Bound<I, O>, list: Int32Array, n: number): void {
  if (n === 0) return;
  const mix = b.mix;
  const places = mix.places as Places<I>;
  const voice = b.voice;
  const signal = voice.spec.weight as (subject: I, setting: Setting<unknown, unknown>) => number;
  const now = mix.sampled;
  const state = new Map<object, unknown>();
  const setting = {
    timestamp: now,
    dt: 0,
    elapsed: 0,
    pass: 0,
    weight: 0,
    state: undefined,
    host: voice.setting.host,
    keep: <T>(owner: object, init: () => T): T => {
      if (!state.has(owner)) state.set(owner, init());
      return state.get(owner) as T;
    },
    send: () => {},
  } satisfies Setting<unknown, unknown>;
  const step = Math.max(1, Math.floor(n / checkSubjects));
  const from = (b.frames / checkEvery) % step;
  const found = list.slice(0, n);
  for (let k = from; k < n; k += step) {
    const subject = places.subjectAt(found[k] as number);
    if (subject === undefined) continue;
    const held = voice.subjects.get(subject);
    if (!(held?.reaches ?? mix.aims(voice, subject))) continue;
    const raw = voice.rawAt(now, held?.delay ?? delayAhead(mix, voice, subject, false));
    const elapsed = voice.shownTime(raw, voice.before(raw, now), now);
    if (Number.isNaN(elapsed)) continue;
    setting.pass = passAt(elapsed, voice.duration, voice.passes);
    const remap = voice.remap;
    setting.elapsed =
      remap === null ? elapsed : sourceOf(remap, phaseOf(elapsed, voice.duration, voice.passes));
    state.clear();
    const weight = signal(subject, setting);
    if (weight <= 0 || Number.isNaN(weight)) continue;
    b.checks = false;
    const name = voice.spec.name ?? `voice ${voice.id}`;
    warnOnce(
      voice,
      b.finder === null
        ? `${name}'s weight signal reads ${weight} just outside its within ball (r ${b.r}), which cuts it off there: widen r to where the signal falls to 0`
        : `${name}'s weight signal reads ${weight} for a subject its within finder did not find, which cuts it off there: find every subject the signal is above 0 for`,
    );
    return;
  }
}
