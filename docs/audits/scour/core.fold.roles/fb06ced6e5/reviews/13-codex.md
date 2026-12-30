## An ordered color member disables a packed channel's custom role interpolation

- where: src/engine/fold/roles/first.ts:37 (roleTravelOf)
- scenario: Make a packed channel with a scalar position and a `color(overlay())` member. Set the channel's `lerp` to delegate to the original interpolation for the color while easing the position with `u * u`. Cue two equally weighted members of a role with positions 0 and 100 and full-width color values, with lanes disabled. The role builds its own travel from the member channels and reports position 50. The packed channel's interpolation would give 25 for the same handoff.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/first.ts, src/engine/fold/vec/vecwide.ts
- size: function
- cause: packed role travel bypasses the channel's current lerp
- confidence: sure

## A nested flat role read overwrites the outer read's completed members

- where: src/engine/fold/roles/rolefold.ts:190 (byMember)
- scenario: Use `role(vec([sum(), customPair]))` with a two-axis custom array channel whose fold reads a second subject through the same flat fold, guarded against recursion. For an outer subject with scalar 10 at full weight and an inner subject with scalar 30 at full weight, the outer fold writes 10 into its scalar result, then calls the pair's fold. The inner call overwrites the same result slot with 30 before the outer call copies its completed results to the caller's output. The outer scalar should stay 10.
- evidence: read
- severity: medium
- size: function
- cause: shared staging arrays across nested invocations
- confidence: sure

## A historical read can revive a role band that a different lead switched off

- where: src/engine/fold/roles/roles.ts:194 (foldRoles)
- scenario: With lanes disabled and history enabled, use a `last()` field with band off=0.4 and on=0.6. Cue role member A with a stagger and zero weight, then member B without a stagger. Probe while A still waits and B weighs 0.8, which switches on the field and records that state on B. After A starts, probe with B at 0.2, which switches off the same role band and records that state only on A. Retire A, then leave the subject unread while B reaches 0.5. A historical projection to that unread frame seeds the band from B's earlier on mark and shows the field at 0.5. An uninterrupted live read uses the role's off latch and omits it.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/roles.ts, src/engine/history/history.ts
- size: design
- cause: role-wide band history depends on the current lead's private journal
- confidence: likely

## Files read

src/engine/fold/roles/first.ts
src/engine/fold/roles/layerfold.ts
src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 3 findings, files read: 6 -->
