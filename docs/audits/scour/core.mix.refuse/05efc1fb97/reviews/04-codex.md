## A role-only probe publishes weights for voices it does not return
- where: src/engine/mix/probe.ts:83 (roleOf)
- scenario: With lanes off, cue a voice in role "hand" and a voice outside it, then sync and call `probe(subject, undefined, { role: 'hand' })` before any full probe. The role path does a live fold, which reads both voices and stores their weights on the live subject records before filtering the output. The other voice's `weightOf(subject)` now reports a weight even though only a side read occurred. The documented side read should leave the full probe's records untouched.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/roles.ts
- size: design
- cause: role filtering runs after live contribution reads
- confidence: sure

## A held probe retains the host's mutable custom channel value
- where: src/engine/mix/held-poses.ts:65 (HeldPoses.hold)
- scenario: Use a gridded mix with lanes off and a custom channel whose value is a mutable class instance and whose `copy` returns a fresh instance, as the channel contract supports. Probe a subject reached by a voice, then edit the instance in the returned pose. The next probe in the same grid cell returns a copy of the host's edited value. It should return the folded value from before that edit.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cache population bypasses the channel's copy hook
- confidence: sure

## A role with no voices can return a value outside its channel bounds
- where: src/engine/mix/probe.ts:81 (roleOf)
- scenario: Create a mix with `sum({ bounds: [1, 10] })` and no voices, then sync and probe for a missing role. The role path returns the raw rest of 0. A full probe returns 1, and the role path likewise clamps to 1 for a missing role when an unrelated role is playing. The result for a missing role should respect the same bounds regardless of whether another role is present.
- evidence: read
- severity: low
- fix:
- size: line
- cause: early return bypasses the channel clamp
- confidence: sure

## Files read

src/engine/mix/gain.ts
src/engine/mix/held-poses.ts
src/engine/mix/hosts.ts
src/engine/mix/probe.ts
src/engine/mix/refuse.ts

<!-- done: 3 findings, files read: 5 -->
