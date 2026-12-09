## A held square or saw wave can end on a branch the CPU never visits
- where: src/gpu/runners/wave.ts:20 (runnerFor)
- scenario: Cue a non-looping square wave with cycles -0.1, start phase 0.1, depth 1 and freeze: 'after'. CPU phase 1 gives -0.1 + 0.1 = 0, so the output is +1, as it is throughout the pass. The GPU first takes fract(-0.1f), which rounds to about 0.899999976, then adds 0.1f, rounding to about 0.99999994. It returns -1 and holds that wrong result. Every reachable CPU phase gives +1, including phases within the documented one-float-step timing tolerance.
- evidence: read
- severity: medium
- fix: src/gpu/runners/wave.ts
- size: function
- cause: rounding the fractional product before adding the start phase
- confidence: sure

## Keys accepts a custom mix lerp but generates the stock lerp
- where: src/gpu/runners/keys-pack.ts:28 (sameLerp)
- scenario: Set a sum channel's public lerp to a midpoint step before building the mix, and cue keys from 0 to 100 without lerpBy. The track inherits the mix lerp, so a CPU read at one quarter gives 0. codeFor still emits the stock linear WGSL, with stockLerp false, and sameLerp accepts the missing track override without consulting that flag. The GPU produces 25. Explicitly supplying that same custom function also passes because code.source is the custom function even though the WGSL does not implement it.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: source identity treated as proof that WGSL implements the lerp
- confidence: sure

## Motion runners retain a cache entry for every distinct linear easing length
- where: src/gpu/runners/motion.ts:27 (motionRunner)
- scenario: A long-lived GPU mix repeatedly cues tweens on one channel using linear easings sampled from curves with different numbers of points, removing each old tween when finished. Each distinct point count changes last and creates another runner retained in the mix's cachedRunner map. Dropping the patch and evicting its compiled kernel leave the runner and generated WGSL retained until the mix's channel lookup is collected.
- evidence: read
- severity: low
- fix: src/gpu/runner.ts
- size: design
- cause: unbounded cache keyed by a caller-controlled curve length
- confidence: sure

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 3 findings, files read: 4 -->
