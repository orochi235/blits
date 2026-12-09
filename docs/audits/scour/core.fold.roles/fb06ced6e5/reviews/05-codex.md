## Adding a role makes a rest-less vector with a heading throw
- where: src/engine/fold/roles/role.ts:144 (foldRole)
- scenario: In a lanes-off mix, define a two-axis vector with vec([angle(), last<number>()]) to carry a heading and a discrete mode. Cue a patch returning [90, 2] in a role and probe it at full weight. The heading sends the vector to resolve(), which reads channel.rest.length even though the discrete member leaves the vector without a rest. The probe throws instead of applying the band's full-weight contribution.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts, src/engine/fold/vec/axes.ts
- size: function
- cause: angle resolution assumes all vector members have a rest
- confidence: sure

## A staggered member can move a role ahead of a voice that should precede it
- where: src/engine/fold/roles/roles.ts:82 (foldRoles)
- scenario: Cue three looping keys voices in order on a quat() channel. A and C are in role r, B is independent and rotates 90 degrees about X, and C rotates 90 degrees about Y. Give A a subject-dependent stagger so it has started on one subject but is still waiting on another. On the waiting subject, A is linked and reaches it, but read returns null. The general fold still reserves A's position for r and composes Y then X. A lane fill skips A before its stagger elapses and composes X then Y. The two poses differ because quaternion composition depends on order.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/roles.ts, src/engine/fold/contribution.ts
- size: function
- cause: a null read from a waiting subject is treated as active role membership
- confidence: sure

## A role can inherit a stale band after a subject spent a frame without any members
- where: src/engine/fold/roles/roles.ts:122 (foldRoles)
- scenario: With lanes enabled and a band of 0.4–0.6, cue a last<string>() writer in role r for subject A at full weight, and another member of r for subject B only. Keep a looping numeric keys lane and an independent off-lane voice on a separate channel for A. Probe A, retire its r member, and sync and probe A during the gap. Then cue a new r member for A at weight 0.5. The live role on B keeps the band map entry through relinks, and the mixed lane/general fold skipped the absent-role reset during A's gap. The new member switches on at 0.5, although it should wait for 0.6 after A's zero-contribution frame.
- evidence: read
- severity: medium
- size: function
- cause: inactive role bands are reset only on folds that did not use any lane values
- confidence: sure

## Files read

src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 3 findings, files read: 4 -->
