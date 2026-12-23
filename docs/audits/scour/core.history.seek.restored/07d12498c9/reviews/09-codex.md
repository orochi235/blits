## Reads and seeks can restore a subject's record from the wrong side of a drop
- where: src/engine/history/seek/leavings.ts:104 (Leavings.at), src/engine/history/seek/restored.ts:202 (Restored.from)
- scenario: On a stateless voice with a stagger callback, fade an unprobed subject with a nonzero duration. Drop the subject while the ramp is still active, then probe it again to start a new record. The drop saved the ramp and a null held record. A historical projection or backward seek into the original ramp falls through to the post-drop record and can reuse the delay cached when the subject returned. It should restore the ramp with the subject still unmet, so the next read takes the first-meeting path.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: design
- cause: no leaving and a leaving with no held record return the same result
- confidence: sure

## Repeated branch cuts accumulate discarded value-keyed subject records
- where: src/engine/history/seek/restored.ts:129 (Restored.back)
- scenario: Keep a stateful voice running and seek repeatedly back to the same frame. On each branch, probe a new string ID, drop that ID, and seek back to before it was first probed. Each drop removes the live entry, but the seek adds its old record and snapshots to the strong side of went. The record has no snapshot that can restore at that cut. If the abandoned ID is never used again, ordinary history expiry never reaches that entry. A long-lived voice retains one entry per abandoned ID even with a fixed history window.
- evidence: read
- severity: medium
- size: design
- cause: discarded leavings move into a lazy cache with no expiry
- confidence: sure

## Files read

src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/restored.ts

<!-- done: 2 findings, files read: 3 -->
