## Instant spill can postpone a jump the fit already scheduled for now
- where: src/engine/time/fit.ts:369 (settle)
- scenario: In a 100 ms span with the default instant spill, use a custom Fit to skip a weak child with earliest: 50 and set its jump to 'now'. A required 200 ms child still runs long. The fallback rewrites the weak child's existing jump to 'floor', so its last frame waits until 50 ms despite the fit having placed it at 0.
- evidence: read
- severity: low
- size: line
- cause: spill replaces existing jump instructions
- confidence: sure

## Together order makes an independent child wait for a previous child's earliest time
- where: src/engine/time/fit.ts:152 (layout)
- scenario: Cue two children of an order: 'together' span in one frame, the first with earliest: 200 and the second with no earliest. Both wait until 200 ms because the zero share still carries forward the previous child's start. The second is ready immediately and should start at 0. An unresolved earliest on the first child already leaves the second free to start in this order.
- evidence: read
- severity: medium
- size: line
- cause: the together layout carries forward the predecessor's floor
- confidence: sure

## A fresh session can order a new owner seek before a child seek restored from storage
- where: src/engine/time/stints.ts:70 (nextOrder)
- scenario: Restore an owner and child from a history store in a fresh session at mix time T. The owner's last recorded write has order 20 and the child's seek at T has order 80. Seek the owner while the mix is still at T, with the session's counter below 20. The owner gets order 21, so a same-time historical read at the child's seek includes the owner seek made after it, and a read at the owner seek excludes the child's earlier seek. This can move the attributed crossing when both seeks cross a child's mark.
- evidence: read
- severity: low
- fix: src/engine/voice/gone/revive.ts
- size: function
- cause: restoring a stint list does not advance the shared write order
- confidence: likely

## Files read

src/engine/time/fit.ts
src/engine/time/limits.ts
src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/stints.ts

<!-- done: 3 findings, files read: 5 -->
