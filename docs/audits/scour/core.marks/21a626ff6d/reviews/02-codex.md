## An open arc's exit starts on the first sync and can run before release
- where: src/engine/marks/arcs.ts:150 (cueArc)
- scenario: Cue an open arc with a 100 ms exit that animates from 0 to 1, then sync at 0 and release at 500 with no blend. The exit gets a start of Infinity, which cue registers as a voice waiting for the next sync. Wake sets its start to 0, so by release it is live and release skips moving it. Its first visible sample is already frozen at the last frame instead of beginning the exit animation.
- evidence: read
- severity: high
- fix: src/engine/voice/cue.ts
- size: function
- cause: open exit uses the deferred wake sentinel
- confidence: sure

## A rejected arc can leave its owner and earlier parts playing
- where: src/engine/marks/arcs.ts:144 (cueArc)
- scenario: Cue an arc with a valid enter and an exit patch that writes a channel missing from the mix's kit. The owner and enter are inserted before the exit fails validation. The call throws without returning a handle, but the enter still contributes to subsequent probes.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: child validation after arc insertion
- confidence: sure

## An empty active layer can blank a held arc
- where: src/engine/marks/arcs.ts:140 (cueArc)
- scenario: Cue a 100 ms enter, active: [], a 300 ms hold, and an exit, with the default zero blend. The empty layer is flagged as present, so the enter stops at 100 ms and the arc contributes nothing during the hold. With zero voices in active, the enter should keep its last frame until exit as it does when active is omitted.
- evidence: read
- severity: low
- size: line
- cause: presence check ignores empty arrays
- confidence: sure

## A wake listener can see an unfinished arc and attach a part to the wrong voice
- where: src/engine/marks/arcs.ts:163 (cueArc)
- scenario: After a sync, subscribe to onWake and inspect voices when an arc is cued. The owner's cue can notify the listener before any part exists. A listener that syncs on that first notification and cues another voice on the next can also append a voice during a part's cue. cueArc then writes the part number to the unrelated last voice, leaving the real part silent because arcShare sees part -1.
- evidence: read
- severity: medium
- size: function
- cause: constituent cues notify before assembly and part assignment
- confidence: sure

## An arc cannot show a discarded part after a backward handle seek
- where: src/engine/marks/arcs.ts:216 (settleArcs)
- scenario: Cue a 100 ms enter and a 300 ms active with history enabled, sync to 200, then seek the arc handle to 50. The enter was retired and orphaned when the clock passed 100. The handle seek visits only the remaining children, so the enter stays missing. The active has zero share at local time 50 and the arc contributes nothing where the enter should play.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/voice/fade.ts
- size: design
- cause: elapsed parts permanently detached from the arc
- confidence: sure

## A fade during exit produces different arc end times at different frame rates
- where: src/engine/marks/arcs.ts:198 (settleArcs)
- scenario: Cue a 100 ms hold and 100 ms exit, then start a 100 ms fade at 150. Syncing at 210 retires the arc at its natural end of 200. Syncing straight to 260 lets the regular fade visitor retire it at 250 before settleArcs runs. With history the end mark and the recorded departure differ for the same commands.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: fade completion and arc end compete in frame processing order
- confidence: sure

## An arc reports its natural end even when a fade during the exit ends sooner
- where: src/engine/marks/arcs.ts:248 (arcMark)
- scenario: An arc enters its exit at 100 and would end at 300. At 150 call fade({ over: 30 }) and ask for its end mark before the next sync. arcMark reports 300 since the fade starts after coast, but the voice will retire at 180. An anchor can therefore place work 120 ms after the arc's known end.
- evidence: read
- severity: medium
- size: function
- cause: fade end considered only when the fade starts before coast
- confidence: sure

## Indexed owner marks stay stale when its children change
- where: src/engine/marks/marked.ts:51 (MarkIndex.touch)
- scenario: Index the marks of an empty owner, then cue a finite child under it and query again before the next sync. Only the child is touched, so the owner still has no coast, out or end marks in the index. A full visit immediately derives them from the new child. Retiming an existing child can leave the same cached owner marks at their old times.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/fade.ts
- size: function
- cause: invalidation tracks the changed voice without its ancestors
- confidence: sure

## Changing an owner's rate leaves indexed child marks at their old times
- where: src/engine/marks/marked.ts:51 (MarkIndex.touch)
- scenario: Cue a child with a custom mark at 100 on an owner starting at 0. Query to populate the index, set the owner's rate to 2 at time 0, then query again before syncing. The index still reports 100. A direct visit converts the child mark through the owner's new clock and reports 50. The rate setter reorigins descendants without touching their mark entries.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: function
- cause: owner clock edits leave descendant cache tokens current
- confidence: sure

## Fading an arc during its hold can still play the exit
- where: src/engine/marks/arcs.ts:77 (arcShare)
- scenario: Cue an arc with a 200 ms hold and a 200 ms exit. Fade it at 150 over 100 ms, then probe at 225. The owner is still fading but arcShare switches to the exit at 200 and gives the exit weight until the fade completes. ArcHandle.fade is documented to take the arc out with no exit.
- evidence: read
- severity: medium
- size: function
- cause: part selection ignores a fade that interrupts the hold
- confidence: sure

## A scheduled late fade masks the earlier natural end in mark queries
- where: src/engine/marks/marks.ts:178 (markOf)
- scenario: Cue a 100 ms patch with no freeze and schedule fade({ at: 500 }) before it ends. The mark query and anchors report out and end at 500, but the frame visitor lets the natural end win and retires it at 100. Work placed against those marks is initially scheduled 400 ms late.
- evidence: read
- severity: medium
- size: function
- cause: scheduled fade takes precedence over natural completion in mark calculation
- confidence: sure

## A reverse-playing owner can produce a forward-only named child mark
- where: src/engine/marks/marks.ts:219 (insideOf)
- scenario: At mix time 0 cue an owner at rate -1 with seek 300. Give it a rate-1 child at local start 100 with freeze both and a custom mark at 50. The child's effective clock runs backward. insideOf checks only the child's own rate, maps its mark to mix time 150, and clamps it to the child's mapped start at 200. It should omit the mark while the effective clock runs backward.
- evidence: read
- severity: medium
- size: function
- cause: direction check excludes the owner chain
- confidence: sure

## A wide transport mark query can throw on the size of one mix's result
- where: src/engine/marks/marks.ts:54 (listedAll)
- scenario: Keep tens of thousands of finite voices in one mix and ask transport.marks for the window covering all their marks. A mix can return enough marks to exceed the engine's argument limit when listedAll spreads the array into push. The transport should return the combined results as the mix does.
- evidence: read
- severity: low
- size: line
- cause: unbounded spread into a function call
- confidence: sure

## A score query can remove a mix that still holds departed marks for that score
- where: src/engine/marks/scored.ts:53 (unhold)
- scenario: On a shared transport with no history, let mix A's only voice on a named score finish. In mix B, query an anchor on that score with a name that the departed voice does not match. The resolver sees no live or gone voices and no matching departed voice and calls unhold. A later anchor asking for the actual departed name then skips A entirely and never finds its retained mark.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: holder eviction uses query-filtered departed matches
- confidence: sure

## A mix restored after a drop loses cross-mix lookup of its departed marks
- where: src/engine/marks/scored.ts:64 (scoredJoin)
- scenario: On a transport with history, let a scored voice in mix A expire from the retained history into the departed index. Drop A and seek to a retained frame after the expiry and before the drop. A rejoins with the departed record but no cued or gone voice for that score. Mix B's score anchor then skips A, although the same query could find the departed mark before the drop.
- evidence: read
- severity: medium
- size: function
- cause: join does not register scores of departed voices
- confidence: sure

## Score versions accumulate for names a long-lived mix has finished with
- where: src/engine/marks/scored.ts:84 (scoreTouched)
- scenario: Reuse a mix for successive owners and give each owner's children a unique score. Fade the owners out and let their child records be discarded. The version map still holds a counter and the name for every retired score, even after a lookup removes the mix from that score's holder list. The map grows with every session in the mix.
- evidence: read
- severity: low
- size: design
- cause: score versions have no eviction path
- confidence: sure

## An arc part advertises named marks after it will leave
- where: src/engine/marks/marks.ts:230 (insideOf)
- scenario: Cue an arc with an enter patch lasting 300 ms, an explicit enter duration of 100 ms, a named enter mark at 200, and an active part. With zero blend, settleArcs always retires the enter at 100, but before that happens marks and anchors can see its named mark at 200. The child's forced freeze leaves its predicted end undefined, so insideOf never checks the part's actual cutoff.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts
- size: function
- cause: mark reachability omits arc part retirement
- confidence: sure

## Named marks disappear from an infinite-duration patch's first pass
- where: src/engine/marks/marks.ts:227 (insideOf)
- scenario: Cue a patch with duration Infinity and a named mark at 100. Validation accepts that mark and passAt treats the patch as always on pass zero. insideOf computes the elapsed mark time as 0 times Infinity plus 100, which is NaN, and drops the mark.
- evidence: read
- severity: low
- size: line
- cause: infinite duration multiplied by zero
- confidence: sure

## Files read

src/engine/marks/arcs.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts
src/engine/marks/scored.ts

<!-- done: 18 findings, files read: 4 -->
