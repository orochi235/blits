import { isMean } from '../../fold/mean.js';
import { recount } from '../../fold/roles/roster.js';
import type { Mixer } from '../../mix/mixer.js';
import type { Transport } from '../../time/transport/transport.js';
import { eachBall } from '../../mix/signals/around.js';
import { patchKeeps } from '../../voice/records/held.js';
import type { Voice } from '../../voice/voice.js';
import type { Cut } from '../seek/cut.js';
import { copyVoices } from './copy.js';
import { recall, stateAt } from './project.js';

/**
 * Why a voice cannot be read at an earlier time from how it stands now, or undefined where it can:
 * what it shows depends on more than its clock as cued, so the frames it has played decided it.
 */
function unfit<I, O>(mix: Mixer<I, O>, voice: Voice<I, O>): string | undefined {
  const patch = voice.patch;
  const spec = voice.spec;
  if (patchKeeps(patch)) return 'its patch keeps state';
  if (patch.reads?.length) return 'its patch reads host fields';
  if (typeof spec.weight === 'function' && spec.weight.input) return 'its weight reads live input';
  let spatial = voice.bound !== null;
  if (!spatial && typeof spec.weight === 'function')
    eachBall(spec.weight, () => {
      spatial = true;
    });
  if (spatial) return 'it reads mutable spatial input';
  if (voice.motion !== undefined) return 'it plays a motion';
  if (voice.keeping) return 'its patch or its weight keeps state';
  if (spec.from === 'current') return 'it starts from the pose its subjects had';
  if (voice.written) return 'its handle has been written to';
  if (spec.anchor !== undefined) return 'an anchor places it';
  if (voice.holding !== null) return 'it is an owner';
  if (voice.owner !== null) return 'it plays under an owner';
  // A rest-less channel switches on across a band, by the weights its voice has passed through.
  const steady =
    typeof spec.weight !== 'function' &&
    spec.role === undefined &&
    !((voice.fade.in ?? 0) > 0) &&
    !((voice.fade.out ?? 0) > 0);
  if (
    !steady &&
    voice.slots.some((s) => {
      const channel = mix.channels[s];
      return channel !== undefined && channel.rest === undefined && !isMean(channel);
    })
  )
    return 'it writes a channel with no rest at a weight that moves';
  return undefined;
}

/**
 * Throws unless a read back to mix time `t` is exact with no history: every voice plays as it was
 * cued and reads the same whenever it is asked, and no mix on the transport has changed since `t`.
 * A mix keeps only how it stands now, which is how it has stood since its last change.
 */
export function stands(transport: Transport, t: number): void {
  const need = `blits: reading back to ${t} needs a mix made with history`;
  if (transport.pace !== null) throw new Error(`${need}: the mix's rate has been set`);
  if (t < transport.settled)
    throw new Error(
      `${need}: a mix changed or a voice left at ${transport.settled}, and without history a mix keeps only how it stands now`,
    );
  for (const mix of transport.members)
    for (const voice of mix.cued) {
      if (voice.state === 'done') continue;
      const why = unfit(mix, voice);
      if (why !== undefined) throw new Error(`${need}: voice ${voice.id} is cued, and ${why}`);
    }
}

/** A mix's copy for a read back to `t` with no history: its voices as they stand, each at `t`. */
export function copyStanding<I, O>(mix: Mixer<I, O>, c: Mixer<I, O>, t: number, cut: Cut): void {
  c.backward = true;
  copyVoices(
    mix,
    c,
    mix.cued.filter((v) => v.state !== 'done'),
    (v) => {
      const copy: Voice<I, O> = v.copy((subject) => recall(mix, v, subject, t, cut));
      // A fade its own end began after `t` had not begun then.
      if (copy.out !== null && copy.out.at > t) copy.out = null;
      if (copy.parted !== null)
        for (const [subject, part] of copy.parted) {
          if (part.at <= t) continue;
          copy.parted.delete(subject);
          if (part.ramp !== undefined && part.ramp.at <= t) {
            copy.parts ??= new Map();
            copy.parts.set(subject, part.ramp);
          }
        }
      return copy;
    },
    true,
  );
  stateAt(c, t);
  recount(c);
}
