## A caller can mutate a cached custom channel through the first returned pose
- where: src/engine/mix/held-poses.ts:65 (HeldPoses.hold)
- scenario: Use the documented class-instance channel with a fresh-copy method and an in-place fold, on a gridded mix with lanes off. Probe a subject playing that channel and edit a coordinate on the returned instance. Probe again while the grid holds. The edit appears in the new pose because the generic copier saved the original instance and the cache hit copies that already edited value. A fresh fold would produce the original coordinate.
- evidence: read
- severity: medium
- fix: src/engine/mix/held-poses.ts
- size: line
- cause: hold bypasses the channel's copy method
- confidence: sure

## A role probe can return an unclamped rest pose
- where: src/engine/mix/probe.ts:81 (roleOf)
- scenario: Give a numeric channel rest 0 and bounds [0.2, 1]. Probe with a role before any voice plays it and receive 0. A full probe returns 0.2, and the same missing-role query can return 0.2 when another role is playing. Channel bounds should apply to the resting result in all three cases.
- evidence: read
- severity: low
- fix: src/engine/mix/probe.ts
- size: function
- cause: early return skips the clamp
- confidence: sure

## Role-only probes write live voice records and history
- where: src/engine/mix/probe.ts:85 (roleOf)
- scenario: On a mix with lanes disabled and history enabled, cue a stateful patch in an unrelated role and sync without probing its subject. Probe the subject for one role only. The role fold reads the unrelated patch before filtering by role, and the live contribution path steps state and records the sample. Even a later handle weight query can see the weight published by this side read. The documented side read should leave live state, published weights, and history alone.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts, src/engine/fold/roles/roles.ts, src/engine/fold/contribution.ts
- size: design
- cause: role filtering runs after live contributions
- confidence: sure

## A role-only probe changes the tape's before-read boundary
- where: src/engine/mix/probe.ts:12 (probe)
- scenario: Sync a mix with tape, query a role before the first full probe, then write a live handle's weight and take the first full probe. It shows the new weight. A later projection of that numbered frame uses the old weight because the role query set looked and the tape classified the write as after the frame's read. The documented side read should leave the frame's before-read boundary alone.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts
- size: line
- cause: role query marks the live frame as read
- confidence: sure

## Projected poses omit the gain applied to the same live frame
- where: src/engine/mix/gain.ts:14 (setGain)
- scenario: Cue a sustained x = 10 sum patch at weight 1, sync, and set gain to 0.5. A normal probe shows 5, but a projection at the current mix time starts with gain 1 and its probe shows 10. The current gain should apply to sample reads on both paths.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: line
- cause: projection setup omits the live gain
- confidence: sure

## A gain write can change the pose of a dropped mix
- where: src/engine/mix/gain.ts:12 (setGain)
- scenario: On a shared transport, sync and probe a sustained sum voice, then drop its mix. Set the dropped mix's gain to 0 and probe it again. The setter succeeds and the voice contribution disappears, although the transport contract says the dropped mix takes no more calls and reads as it stood at the drop.
- evidence: read
- severity: medium
- fix: src/engine/mix/gain.ts
- size: line
- cause: gain setter skips the attachment guard
- confidence: sure

## Files read

src/engine/mix/gain.ts
src/engine/mix/held-poses.ts
src/engine/mix/hosts.ts
src/engine/mix/probe.ts
src/engine/mix/refuse.ts

<!-- done: 6 findings, files read: 5 -->
