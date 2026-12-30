## Prepared debugger reads count late motion changes from their own frame
- where: src/engine/history/tape/inspect-page.ts:26 (inspectPage)
- scenario: Cue one motion patch first on one transport and then on a second transport with a history store. On the second transport, probe a subject, immediately call the motion's `set` for that subject, then advance until the frame is paged and prepare it. With the change still in the retained motion run, the debugger treats it as a change from another clock and includes the new value at the same voice time. An ordinary history projection excludes the change because it came after the frame was read.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/cut.ts
- size: function
- cause: detached transport gets a new history clock identity
- confidence: sure

## A read ahead misses a pending wake inside a paced grid cell
- where: src/engine/history/tape/copy.ts:58 (standIn)
- scenario: Give a mix a 100 ms grid and set its rate to 2 before its first sync. Sync to mix time 120, read the empty mix's inert flag, and cue a constant patch with no explicit start. Project to mix time 140, then sync to that same mix time. Both times sample at 100, but the live mix has been stirred by the cue, so the paced sync enters a frame and wakes the cue. The projection copy loses the stirred flag, skips the frame, and returns the empty pose.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: frame eligibility flag omitted from the copy
- confidence: sure

## Reviving a paged voice can overwrite a resident voice's motion run during debugger inspection
- where: src/engine/history/tape/inspect-page.ts:36 (inspectPage)
- scenario: Cue a pageable finite voice with a motion patch, let it finish, then cue a long-lived voice using that same patch for the same subject. Retarget the live voice enough to page an earlier stretch and let the first voice page out. Prepare a time during the second voice while the archive still supplies the first voice's descriptor. The debugger's detached motion copy is linked to the resident voice because its stretch is in the page, but the copy has no owner. When the first archived voice is revived with that same patch, the restore treats it as unclaimed and unpacks the old voice's saved run over the resident one. Ordinary restore sees the live owner and gives the archived voice a separate motion.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts
- size: function
- cause: detached motion loses its existing claim before revival
- confidence: likely

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts

<!-- done: 3 findings, files read: 4 -->
