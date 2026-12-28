import type { BlendMember, Handle, Mix, VoiceSpec } from '@msb235/blits';

const MIN_WEIGHT = 1 / 256;

type Scene<I, O> = BlendMember<I, O> & Pick<VoiceSpec<I, O>, 'loop' | 'role' | 'seek'>;

/** Give the existing contributions one shared fade, complementary to the arriving voice. */
export function handoff<I, O>(
  mix: Mix<I, O>,
  subjects: readonly I[],
  leaving: readonly Handle<I>[],
  sceneOf: (handle: Handle<I>) => Scene<I, O> | undefined,
  entering: Scene<I, O>,
  over: number,
): void {
  if (subjects.length === 0) return;
  if (!(over >= 0 && Number.isFinite(over)))
    throw new RangeError('handoff: the fade duration must be finite and nonnegative');
  const subject = subjects[0] as I;
  // `weightOf` includes the mix's gain, which every voice cued here is multiplied by again, and which
  // is 0 as a focus settle turns round. So the weights are read at full gain.
  const { gain } = mix;
  mix.gain = 1;
  let weights: number[];
  try {
    mix.probe(subject);
    weights = leaving.map((h) => h.weightOf(subject));
  } finally {
    mix.gain = gain;
  }
  const outgoing = leaving.flatMap((h, i) => {
    const scene = sceneOf(h);
    if (scene === undefined) return [];
    return [{ scene, weight: weights[i] as number, seek: h.elapsed, rate: h.rate }];
  });
  const continued = outgoing.filter(({ weight }) => weight >= MIN_WEIGHT);
  for (const h of leaving) {
    // Cancel an existing fade so the replacement can retire this handle immediately.
    h.weight = 0;
    h.rise({ over: 0 });
    h.fade({ over: 0 });
  }
  // Redistribute discarded coverage across the surviving scenes in proportion to their weights.
  const coverage = (scenes: typeof outgoing) => scenes.reduce((sum, { weight }) => sum + weight, 0);
  const scale = continued.length > 0 ? coverage(outgoing) / coverage(continued) : 1;
  for (const { scene, weight, seek, rate } of continued) {
    const h = mix.cue({ ...scene, subjects, weight: weight * scale, seek, rate });
    h.fade({ over });
  }
  mix.cue({ ...entering, subjects, fade: { in: continued.length > 0 ? over : 0, out: over } });
}
