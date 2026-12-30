## An isolated blend weight read gives the patch a second copy of the same kept entry

- where: src/engine/mix/signals/blend.ts:368 (blendedAhead)
- scenario: Use the setup from the blend test for a read ahead after an interrupted frame. Have the first member throw after the selector has sampled, and let the second member's patch return the counter held under the same `setting.keep` key the selector increments. Change the reported input and call the unsampled second member's `read(subject, 10)`. Its selector increments a private copy of the counter, then the patch reads the original sample setting's separate keep map and gets the old or newly initialized counter. A live probe uses one kept entry for both calls. The isolated sample should also use one entry while leaving the live counter alone.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts, src/engine/voice/sample-setting.ts
- size: design
- cause: selector and patch are given separate keep maps within one sample
- confidence: sure

## A nested live read can retain role-projection aliases

- where: src/engine/mix/signals/reading.ts:70 (readLive)
- scenario: During a live role probe on mix A, a patch probes independent mix B. B is not in the role copy map, so its probe enters the live read context. If a B patch probes a different subject on A, `roleCopy` still redirects that probe to A's isolated copy. The sample can then use the isolated copy's state even though B's callback is running in a live read. `readLive` should suspend role aliases with the other projection context and restore them when B returns.
- evidence: read
- severity: low
- size: line
- cause: live context switch omits roleCopies
- confidence: likely

## A selector exception can lose a moving follower's wake obligation

- where: src/engine/mix/signals/blend.ts:297 (blended)
- scenario: Blend by `peak(slew(levelForSubject, { riseMs: 100 }), guardedInput)` with reporting inputs. After reading subjects A and B at rest, raise A's target and probe it at the next frame. Let the guarded input throw once, after the slew advances partway. The slew's kept state now says it is moving, but the exception skips the update to `followersMoving`. Retry while A is still short of its target. Its already-set moving flag suppresses the increment. If the next frame probes only settled B, the blend can appear steady and the ticker can sleep with A still short of its target.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/follow.ts
- size: function
- cause: follower state is committed before the selector's movement count
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts

<!-- done: 3 findings, files read: 4 -->
