## Empty arc parts suppress the preceding part
- where: src/engine/marks/arcs.ts:140 (cueArc)
- scenario: Cue an arc with a 100 ms enter, active: [], hold: 500, and no exit. At 100 ms the enter voice retires and the arc stops contributing for the entire hold. An empty active part should behave like an omitted active part, which holds the enter's last frame through the hold.
- evidence: read
- severity: low
- fix:
- size: line
- cause: presence based on the array existing rather than having voices
- confidence: sure

## Open arc exits get a finite start on the next sync
- where: src/engine/marks/arcs.ts:158 (cueArc)
- scenario: Sync a mix at 0, cue an open arc with a 100 ms exit whose value changes across the pass, then sync at 16 and through 1000 before releasing. The exit's Infinity start is treated as a cue waiting for a sleeping mix to wake. The sync at 16 rewrites its start to 16, so the exit runs under the silent ramp and freezes at its last frame. Release only moves pending exits, so the exit shows its last frame throughout the actual exit.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: an intentional infinite start is indistinguishable from a deferred wake start
- confidence: sure

## A refused arc leaves its owner and earlier parts running
- where: src/engine/marks/arcs.ts:162 (cueArc)
- scenario: Cue an arc with a valid enter and an active voice with loop: 0. Length calculation accepts 0 passes, but cue rejects that loop after the owner and enter were installed. The call throws without returning a handle, and the enter can still show and generate marks.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: child validation happens after mutating the mix
- confidence: sure

## Wake listeners can observe an unfinished arc and redirect its part assignment
- where: src/engine/marks/arcs.ts:163 (cueArc)
- scenario: Register a mix onWake listener that syncs and probes immediately. The owner cue dispatches wake before any parts exist, and a cue of a child can dispatch wake again after that sync. If the listener cues an ordinary voice during the child wake, the arc writes the part number onto that later voice, leaving the real child with part -1 and zero arc weight. An owner cued from the first wake can also inherit the still-set arc construction state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wake dispatch is exposed between component cues and part registration
- confidence: sure

## An owner's cached marks miss a newly cued child
- where: src/engine/marks/marked.ts:51 (MarkIndex.touch)
- scenario: Cue a plain owner with a child ending at 100, query marks to build the index, then cue a second child under the same owner ending at 200. Queries still report the owner's coast, out and end at 100, although the uncached calculation walks the current children and returns 200.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/fade.ts, src/engine/history/history.ts
- size: design
- cause: the index only invalidates the directly touched voice
- confidence: sure

## Transport mark queries throw when one mix returns a large window
- where: src/engine/marks/marks.ts:54 (listedAll)
- scenario: Retain 30,000 ordinary one-shot voices in history and query the transport across their lifetimes. With five marks per voice, the spread attempts to pass 150,000 arguments to push, which can exceed the JavaScript engine's argument limit instead of returning the marks.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unbounded spread as call arguments
- confidence: sure

## A narrow query can unregister a mix that still has departed marks on the score
- where: src/engine/marks/scored.ts:53 (unhold)
- scenario: On a transport, let a voice named lead on score song finish without history. From another mix, first anchor to a missing name on song. No departed voice matches that name, so the lookup removes the source mix from song's holders. A later anchor to lead on song cannot see its retained departed mark and never places.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: score membership is discarded based on a query-specific match
- confidence: sure

## An arc can resolve played before its exit finishes
- where: src/engine/marks/arcs.ts:149 (cueArc)
- scenario: Cue an arc with only a 100 ms active patch, loop: false, and hold: 1000. At 100 the active child's pass completes and the generic childPlayed logic resolves the arc's played promise true. If the host fades the arc at 200, it has been cut short but played is already settled true.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: line
- cause: generic child completion settles the arc before its own clock does
- confidence: sure

## A long explicit fade can report an arc end the arc never reaches
- where: src/engine/marks/arcs.ts:205 (settleArcs)
- scenario: Cue an arc with a 100 ms hold and a 100 ms exit. Fade it at 50 over 300 ms. The arc advertises end at 350, but settling retires it at the original end of 200, while the envelope is still above zero. The scheduled fade end and actual retirement should agree.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: natural settlement ignores an explicit fade already in progress
- confidence: sure

## Fading during an arc's exit leaves its old end mark in place
- where: src/engine/marks/arcs.ts:248 (arcMark)
- scenario: Cue a 100 ms hold and a 200 ms exit, then at 150 fade the arc over 25 ms. Before the fade completes, marks and anchors still see end at 300 instead of 175, because the fade began after coast and is ignored for end.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade-driven end calculation is gated on whether the hold was cut short
- confidence: sure

## An ordinary voice advertises a scheduled fade after its natural retirement
- where: src/engine/marks/marks.ts:178 (markOf)
- scenario: Cue a 100 ms patch with fade.out of 20 and schedule an explicit fade at 200. A marks query before playback reports out at 200 and end at 220. Playback starts the natural fade at 100 and retires at 120, ignoring the unreachable explicit fade.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scheduled fade takes priority over an earlier natural boundary
- confidence: sure

## An arc child can advertise a custom mark past its forced retirement
- where: src/engine/marks/marks.ts:229 (insideOf)
- scenario: Cue a 100 ms exit patch with a mark at voice ms 80 and an explicit part duration of 40. While the exit is pending, the mark is listed 80 ms into the exit because the frozen child has no end mark of its own. The arc retires it at exit ms 40, so an anchor or booker can use a mark it cannot reach.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts
- size: function
- cause: custom mark cutoff omits retirement enforced by the owning arc
- confidence: sure

## Changing an owner's rate leaves its children's indexed marks at their old times
- where: src/engine/marks/marked.ts:51 (MarkIndex.touch)
- scenario: Cue a plain owner with a child that starts at local 100, read marks to build the index, then set the owner's rate to 2 at mix time 0. A marks query before the next sync still reports the child starting at 100. Its clock maps local 100 to mix time 50.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/time/place.ts
- size: design
- cause: clock invalidation does not propagate to descendant marks
- confidence: sure

## Scores kept only by retired children accumulate in the score index
- where: src/engine/marks/scored.ts:84 (scoreTouched)
- scenario: In a long-running mix, cue each short-lived group under an unscored owner with a fresh score on the child, then let both leave. Once the owner is gone, the departed index drops its children, but versions retains each score string indefinitely. If nobody queries those old scores, held and the transport's holders also retain one entry per score.
- evidence: read
- severity: low
- fix: src/engine/mix/move.ts, src/engine/voice/gone/gone.ts
- size: design
- cause: score metadata has no retirement path when its last searchable voice disappears
- confidence: sure

## Files read

src/engine/marks/arcs.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts
src/engine/marks/scored.ts

<!-- done: 14 findings, files read: 4 -->
