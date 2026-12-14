## A held probe caches the mutable object it hands to the caller
- where: src/engine/mix/held-poses.ts:65 (HeldPoses.hold)
- scenario: Use a gridded mix with a custom point class channel that supplies the documented `copy(point)` and an in-place fold. Probe a subject on the general path, edit the returned point's coordinates, then probe the same subject again in the held frame. The next probe copies the edited point out of the cache, so it returns the caller's coordinates instead of the folded ones. The hold step uses the generic copier, which leaves class instances shared, even though cache replay uses the channel copier.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the cache bypasses the channel's copier when capturing the pose
- confidence: sure

## A role-only probe publishes voice weights as if the subject had been normally probed
- where: src/engine/mix/probe.ts:83 (roleOf)
- scenario: With lanes disabled, cue a role voice, sync, then use `probe(subject, undefined, { role: 'hand' })` as the first read of the subject. The handle's `weightOf(subject)` now reports the voice's live weight because the side read uses live contribution records. It should still report zero until a regular probe or pull. The same live read can advance a stateful patch and write tape snapshots even though the role probe promises to keep nothing.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/roles.ts, src/engine/fold/contribution.ts
- size: design
- cause: side reads run the live contribution path with live records
- confidence: sure

## A role-only probe can fail while evaluating a voice outside the requested role
- where: src/engine/mix/probe.ts:83 (roleOf)
- scenario: With lanes disabled, cue a hand-back role and an unrelated patch that reads host data available only during the normal render pass. Probe the hand-back role before that pass. The role fold evaluates the unrelated patch before it filters role groups, so the unrelated patch can throw and prevent the hand-back pose. Only the requested role's contributions should need evaluation.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/roles.ts
- size: function
- cause: role selection happens after contribution evaluation
- confidence: sure

## Lowering gain changes the value of a mean before gain reaches zero
- where: src/engine/mix/gain.ts:15 (setGain)
- scenario: Cue two constant voices writing 0 and 10 to the same numeric `mean()` channel with weights 2 and 1. At gain 1, both effective weights clamp to 1 and the pose reads 5. Set gain to 0.5 and probe again. The weights become 1 and 0.5 because the envelope applies gain before the clamp, so the pose reads about 3.33. The gain contract says the mean holds its value at any positive gain because all weights scale alike.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts, src/engine/mix/hosts.ts, src/engine/lanes/crowd/crowd.ts, src/engine/lanes/keys/fill.ts, src/engine/lanes/keys/keyfill.ts, src/engine/lanes/crowd/sample.ts
- size: design
- cause: gain scales the unclamped weight
- confidence: sure

## An unrelated role changes the rest pose returned for a missing role
- where: src/engine/mix/probe.ts:81 (roleOf)
- scenario: Use an opacity channel `mul({ bounds: [0, 0.8] })`, and probe for a role named `hand` that has no voices. With no role voices in the mix, the probe returns the raw rest of 1. Cue a voice in an unrelated role and sync, then request the still-missing `hand` role again. It returns 0.8 because that path clamps the rest. A probe of a missing role should return the same pose regardless of whether an unrelated role is present.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the no-role early return bypasses bounds
- confidence: sure

## Files read

src/engine/mix/gain.ts
src/engine/mix/held-poses.ts
src/engine/mix/hosts.ts
src/engine/mix/probe.ts
src/engine/mix/refuse.ts

<!-- done: 5 findings, files read: 5 -->
