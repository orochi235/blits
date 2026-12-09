## A nonliteral Glide bounds edit makes the entire composition fail to reopen
- where: apps/playground/src/blits/load.ts:96 (patch)
- scenario: Enter `[[0, 0], [100, 100]]` in the offset Glide bounds field. PatchPanel's parser only keeps flat numeric arrays as literals, so it stores an Expr and the compiler surfaces a field error. Saving or sharing that draft produces a composition that load rejects outright. Reopening should preserve the draft and its diagnostics, as it does for other motion options.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: Glide bounds parser and loader disagree on the stored representation
- confidence: sure

## Putting a period-zero function in a span leaves it unable to play
- where: apps/playground/src/blits/groupEdits.ts:18 (placedUnder)
- scenario: Set a function patch's period to 0 in PatchPanel, then move it into a span or switch its owner to a span. The edit is accepted and may convert its loop to one pass, but the engine still computes an infinite span for every period-zero patch and refuses to cue it. The edit should account for the lack of an ending, as it does for motion patches.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: function
- cause: endless-child detection ignores period-zero functions
- confidence: sure

## Group kind, tag, and mark edits bypass anchor checks
- where: apps/playground/src/blits/groupEdits.ts:149 (setGroup)
- scenario: Give a span named `intro` score `main` and a finite duration. Give its child the end anchor `{"end":{"after":{"name":"intro","score":"main"}}}`. A span has a fitted end of its own. Change it to an owner without moving or renaming it. Its end now depends on the child's end, so the engine refuses the child's cue as a self-wait. The edit skips the existing cycle check. Likewise, removing a group's `lead` tag or `peak` mark can strand an unchanged anchor to that tag or mark because neither edit triggers the existing target-loss check.
- evidence: read
- severity: medium
- size: function
- cause: anchor checks are gated on owner, name, and score changes
- confidence: sure

## Files read

apps/playground/src/blits/edit.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/load.ts

<!-- done: 3 findings, files read: 5 -->
