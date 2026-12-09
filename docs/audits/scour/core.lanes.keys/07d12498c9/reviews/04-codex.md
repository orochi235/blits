## A failed fill can erase the last probed weight for subjects it never reached
- where: src/engine/lanes/keys/fill.ts:59 (fillAll)
- scenario: Keep a lane busy with several subjects and probe all of them at a nonzero weight. On the next frame, let a weight signal throw once on the first subject, before the fill visits the later subjects. Catch the exception and retry the probe successfully, then call weightOf for a later subject without probing it. The failed fill advanced the fill counter, so keepProbed on retry no longer recognizes that subject's last successful lane probe as the preceding fill and leaves Row.PROBED stale. weightOf should still report that subject's last probed weight.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lane.ts, src/engine/lanes/lanevoices.ts
- size: design
- cause: failed fills advance the generation used to preserve last-probed weights
- confidence: sure

## Crowd vector keys bypass the channel's interpolation
- where: src/engine/lanes/keys/keyrows.ts:89 (KeyRows.add)
- scenario: Customize the lerp of a sum() channel to use u * u before wrapping it in vec(2, axis). Cue keys from [0, 0] to [8, 8] on individual named subjects and keep their crowd busy. At half phase, ordinary keyed reads use the vector channel's lerp and return [2, 2]. The packed crowd returns [4, 4] because it checks interpolation compatibility only for scalar channels. Rejecting the packed row alone also leaves the same straight interpolation in foldKeys.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts, src/engine/fold/vec/vec.ts
- size: design
- cause: straight fold arithmetic is treated as proof of straight interpolation
- confidence: sure

## Files read

src/engine/lanes/keys/fill.ts
src/engine/lanes/keys/keyfill.ts
src/engine/lanes/keys/keyrows.ts
src/engine/lanes/keys/moved.ts

<!-- done: 2 findings, files read: 4 -->
