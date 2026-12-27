## A grouped cue starts too early on replay when its callback puts the mix to sleep
- where: src/engine/history/tape/onseek.ts:84 (call)
- scenario: On a synced idle mix, run `m.call('start', () => { void m.inert; m.cue(spec); })` with an unanchored spec and no explicit start. The inert read marks the mix asleep, so the cue waits for the next sync. After a seek back and replay, the group has no sleep timestamp because the mix was awake on entry, and `dozing` is false during tape replay even after the inert read. The cue starts at the call's frame, aging the voice by the entire gap to the next sync.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/time/transport/doze.ts
- size: design
- cause: sleep captured before the callback runs
- confidence: sure

## A failed forward seek leaves newly tracked stagger journals in the mix
- where: src/engine/history/tape/stagger-branches.ts:173 (guardBranches)
- scenario: With a saved branch, seek forward through a grouped driver call that cues a staggered voice and probes a subject, then hit a later frame whose reduce callback throws. The cue and probe create and track a new journal during the attempt. Rollback clears it but leaves it in the mix's strong set. Each retry re-executes the group with a fresh voice and journal, and pruning deferred by the failed seeks never commits, so the set can grow with every retry at the same playhead.
- evidence: read
- severity: low
- fix:
- size: line
- cause: rollback clears journal contents without restoring ledger membership
- confidence: sure

## Timestamp fallback collides when a tape supplies IDs for only some entries
- where: src/engine/history/tape/tape.ts:196 (record)
- scenario: Use a TapeMaker whose optional `idAt` supplies stable IDs where available and returns undefined for entries without IDs. With two ID-less sibling calls from the same predecessor and host timestamp, as in the same-timestamp fork in `test/taperate.test.ts`, both stamps get the same fallback key. Selecting the earlier branch then uses the later call's frame and read-phase metadata. A tape that omits `idAt` entirely already disambiguates these siblings.
- evidence: read
- severity: low
- fix: src/engine/history/tape/stagger-branches.ts
- size: function
- cause: feature detection replaces per-entry ID availability
- confidence: sure

## A failed retarget leaves the selected branch's stagger answers unavailable to live reads
- where: src/engine/history/tape/stagger-branches.ts:119 (settleBranch)
- scenario: Record a future in which a staggered voice first meets subject B, then seek back to before that meeting while subject A is faded out of a motion voice. Retarget A with a stagger callback that throws on A. The motion revival forks the stagger journals before asking for A's delay, then the exception exits before the motion change is recorded. The same tape entry remains selected, but `starting` still blocks restoring its answers. A probe of B at that playhead asks stagger again and can return a different delay from the one on the selected branch.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/engine/history/tape/tape.ts
- size: function
- cause: branch preparation lacks an abort path
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 4 findings, files read: 3 -->
