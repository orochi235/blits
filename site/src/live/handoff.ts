import type { BlendMember, Handle, Mix, VoiceSpec } from '@msb235/blits';

const MIN_WEIGHT = 1 / 256;

type Scene<I, O> = BlendMember<I, O> & Pick<VoiceSpec<I, O>, 'loop' | 'role'>;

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
  mix.probe(subject);
  const continued = leaving.flatMap((h) => {
    const scene = sceneOf(h);
    const weight = h.weightOf(subject);
    return scene && weight >= MIN_WEIGHT ? [{ scene, weight, seek: h.elapsed, rate: h.rate }] : [];
  });
  for (const h of leaving) {
    // An already fading voice has to leave via its own fade; give it no remaining contribution.
    h.weight = 0;
    h.fade({ over: 0 });
  }
  for (const { scene, weight, seek, rate } of continued) {
    const h = mix.cue({ ...scene, subjects, weight, seek, rate });
    h.fade({ over });
  }
  mix.cue({ ...entering, subjects, fade: { in: continued.length > 0 ? over : 0, out: over } });
}
