## A refused replacement part leaves its arc cued when the mix is asleep
- where: src/engine/marks/arc-cue.ts:86 (cueArc)
- scenario: After a mix has synced and gone inert, cue an arc with no explicit start whose enter is a fresh spring with subjects, a replacement tag, and a 100 ms duration. Preflight treats the arc as starting at the last sampled time. The actual owner cue defers its start until wake, so the child cue refuses the replacement after the owner was installed. The refusal should leave no arc behind.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: replacement preflight uses a different start calculation from cue
- confidence: sure

## An arc running backward has no predicted end at its return to zero
- where: src/engine/marks/arcs.ts:241 (arcMark)
- scenario: Cue a 200 ms active-only arc, sync to 50 ms, and set its handle rate to -1. Before the next sync, its end mark should be at 100 ms. The mark still asks the backward clock for the forward endpoint at local 200 and returns no time. settleArcs later retires it at 100 ms and the same query then reports that time.
- evidence: read
- severity: medium
- size: function
- cause: end prediction only considers the forward completion edge
- confidence: sure

## Pausing an arc during its exit moves its coast and out marks
- where: src/engine/marks/arcs.ts:222 (arcMark)
- scenario: Cue an arc at 0 with a 100 ms active part and a 200 ms exit. Sync to 130 ms, then set the handle rate to 0. With no external fade, coast and out now report 130 ms because inversion of the paused clock gives its anchor time for local 100. The exit actually began at 100 ms, where both marks should stay.
- evidence: read
- severity: medium
- size: line
- cause: hold boundary ignores past clock segments unless an exit fade has begun
- confidence: sure

## Reduced motion and arc part mark queries use different readings of the setting
- where: src/engine/marks/arcs.ts:193 (partEnd)
- scenario: With a dynamic reduce option, sync with blending enabled. Give the enter a 100 ms allocation, a 40 ms blend, and a custom mark at 115 ms in its longer patch. Switch the reduce option on and query marks before syncing. The index rebuilds for the new setting, but partEnd still allows the mark through the old 120 ms boundary. Under the setting the mark query uses, the enter ends at 100 ms, so that mark should be omitted.
- evidence: read
- severity: low
- size: line
- cause: part cutoff reads the frame snapshot while mark queries use the current preference
- confidence: sure

## A second rate change erases a custom mark reached after turning forward
- where: src/engine/marks/marks.ts:198 (insideOf)
- scenario: Cue a 100 ms non-looping voice backward with seek 80 and a custom mark at 50. At mix time 40 set its rate to 1, so it reaches the mark at mix time 50. At mix time 60 set its rate to 2. The first clock is still backward, so the calculation substitutes the newest anchor elapsed, 60, and rejects the only pass as already past the mark. The mark reached at mix time 50 should still be listed.
- evidence: read
- severity: medium
- size: function
- cause: forward mark search uses the latest rebase as the turn origin
- confidence: sure

## An arc release is backdated when the mix is asleep
- where: src/engine/marks/arcs.ts:126 (release)
- scenario: Cue an open arc with a 100 ms active patch, loop false, and no exit. Sync to 200 ms and read inert after the patch has frozen. Release the arc while the frame loop sleeps, then sync at 1000 ms. Its end is recorded at 200 ms, the frame before the release. Under the sleeping-mix rule the release should take effect on the wake frame at 1000 ms.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts
- size: function
- cause: release uses the sleeping frame's sampled time
- confidence: sure

## A scheduled arc fade hides marks the fading part will reach
- where: src/engine/marks/arcs.ts:188 (partEnd)
- scenario: Cue a 300 ms enter patch with a 100 ms enter allocation and a custom mark at 150 ms, then schedule a fade at 50 ms over 200 ms. Before the fade starts, the enter is treated as ending at 100 ms and its custom mark is omitted. When the fade begins, the enter continues playing and reaches the mark at 150 ms. The scheduled fade already determines that outcome, so the mark should be available for booking beforehand.
- evidence: read
- severity: medium
- size: function
- cause: part end prediction extends the current part only after a scheduled fade starts
- confidence: sure

## A voice canceled before its cue still advertises a start
- where: src/engine/marks/marks.ts:57 (markOf)
- scenario: With history enabled, cue a looping voice for 100 ms, then schedule a zero-length fade for 50 ms. Sync at 50 ms. The pending voice retires without starting, but its marks still include start at 100 ms. A mark lookup or booking window should omit the canceled start.
- evidence: read
- severity: medium
- size: function
- cause: start mark unconditionally returns the planned time
- confidence: sure

## A prepared subrange of compacted announcements still throws HistoryMiss
- where: src/engine/marks/listed.ts:72 (announcements)
- scenario: On an unpaced mix with a history store, announce marks at 10, 20, and 30 ms and let them all page out. Prepare 20 ms and ask for marks from 20 through 30 ms. A conforming store supplies the whole requested interval, but the query still throws for the unrelated 10 ms mark. The query should return the marks at 20 and 30 ms.
- evidence: read
- severity: medium
- size: function
- cause: page coverage is checked against the entire gap instead of its overlap with the query
- confidence: sure

## An arc can cross its natural end between frames and keep playing
- where: src/engine/marks/arcs.ts:162 (settleArcs)
- scenario: Cue a 100 ms active-only arc, sync to 50 ms, then ramp its rate from 1 to -1 over 240 ms. Its clock peaks at 110 ms. A sync at mix time 200 sees it past its natural end and retires it. A single sync at 290 sees it back at local 50 and leaves it playing, even though it crossed the same end. Completion should happen at the forward crossing for either frame cadence.
- evidence: read
- severity: medium
- size: function
- cause: completion samples the current position without checking crossings before a turn
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marks.ts

<!-- done: 10 findings, files read: 4 -->
