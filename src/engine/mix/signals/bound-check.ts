import type { Setting } from '../../../types.js';
import { warnOnce } from '../../../warn.js';
import type { Places } from '../../history/seek/places.js';
import { absent } from '../../subject/numbers.js';
import { keepIn, SampleSetting, unsent } from '../../voice/sample-setting.js';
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
      'unknown index',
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
  const setting = new SampleSetting(voice.setting.host, keepIn(state), unsent);
  setting.timestamp = now;
  const step = Math.max(1, Math.floor(n / checkSubjects));
  const from = (b.frames / checkEvery) % step;
  const found = list.slice(0, n);
  for (let k = from; k < n; k += step) {
    const subject = places.subjectAt(found[k] as number);
    if (subject === absent) continue;
    const held = voice.subjects.get(subject);
    if (!(held?.reaches ?? mix.aims(voice, subject))) continue;
    setting.lag = held?.delay ?? delayAhead(mix, voice, subject, false);
    const raw = voice.rawAt(now, setting.lag);
    const elapsed = voice.shownTime(raw, voice.before(raw, now), now);
    if (Number.isNaN(elapsed)) continue;
    setting.place(voice, elapsed);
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
      'weight cut off',
    );
    return;
  }
}
