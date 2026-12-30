## An unpack callback can recursively restore the page it is unpacking
- where: src/engine/history/unpage.ts:16 (cover)
- scenario: A stored stateful patch's typed `unpack` callback projects another mix on the same transport at the prepared historical time, for example to read a reference pose. The outer restore is still staging records, so the transport still reports that time as outside memory and the same preparation is still loaded. The inner projection runs the same restore and invokes the same callback again until the stack overflows. A nested read should use a safe restore view or fail explicitly before re-entering the callback.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: design
- cause: historical projection reenters an in-progress restore
- confidence: sure

## A lazy subject restore can throw after the archive has started changing live history
- where: src/engine/history/unpage-voice.ts:330 (lives)
- scenario: Use a state-only patch with a custom `clone` and a recorded input weight. Probe it long enough to page input rows, drop the subject, then seek back to when the subject was still reached. Leave that subject unread so its record remains in the lazy restore store. Prepare and project an earlier paged time. Attaching the archived input calls `voice.subjects.get`, which copies the pending record and can throw from `clone`. By then the transport has installed archived frames and clocks and may have applied other mixes' pages. The failed projection leaves that history installed even though the prepared restore did not complete.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/engine/history/seek/restored.ts
- size: design
- cause: archive application performs a callback-bearing record lookup
- confidence: likely

## Restoring a wider page decodes snapshots already in memory
- where: src/engine/history/unpage-voice.ts:57 (stageMix)
- scenario: Use the repository's all-records memory store with a stateful patch. Prepare and project a paged time, then prepare and project a still earlier time. The second load includes the snapshots that the first projection installed. Staging invokes the patch's `unpack` for those snapshots even though `before` subsequently discards them in favor of the resident copies. A decoder failure on one of those redundant rows blocks the earlier projection even when every snapshot it needs can be decoded.
- evidence: read
- severity: low
- fix:
- size: function
- cause: decoding precedes resident-row selection
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 3 findings, files read: 4 -->
