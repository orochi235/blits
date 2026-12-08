## A scheduled arc can throw after installing its owner
- where: src/engine/marks/arc-cue.ts:87 (cueArc)
- scenario: Sync at 0, then cue an arc for timestamp 300 with an enter spring that names subjects and uses replaces with an unused patch. Preflight allows replaces because it is in the enter part. Once the owner is installed, the real child cue sees the owner has not started and rejects the future replacement. The owner stays cued even though arc() threw, along with any parts already installed.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: preflight uses part identity in place of resolved start
- confidence: sure
## Score holder lists retain expired score names indefinitely
- where: src/engine/marks/scored.ts:35 (hold)
- scenario: Repeatedly cue short arcs with an unscored owner and a uniquely scored last part on a transport without history. When each arc ends, its child leaves with a done owner, so the departed index has no entry for the child's score. Both scored.held and transport.holders still retain the score indefinitely unless an anchor subsequently queries it by name or the mix drops.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/voice/gone/gone.ts
- size: design
- cause: score membership is pruned only by lookup or mix teardown
- confidence: sure
## Retiming a fading arc can bring back the exit the fade skipped
- where: src/engine/marks/arcs.ts:44 (cutsHold)
- scenario: Give an arc a 200 ms hold and a 200 ms exit. At local time 150 start a 300 ms fade, so the active part should continue through the fade and the exit should stay skipped. Sync at 225 and set the arc handle's rate to 0.1. The new clock extrapolates the hold boundary back to mix time -25, so the fade at 150 is reclassified as starting in the exit. The exit takes over and the arc's coast and out marks change retroactively.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/voice/voice.ts
- size: design
- cause: fade phase is inferred again from the current clock instead of saved at fade start
- confidence: sure
## Arc parts with a known cutoff still book hits after it
- where: src/engine/marks/marks.ts:78 (markOf)
- scenario: Cue a 300 ms enter patch with duration: 100 on the arc part, no blend, and a hit at voice time 200. Before sync reaches 100, a booker looking ahead uses the child's end mark as its cutoff. The child freezes at both ends, so markOf returns no end and the booker can hand out the hit at 200 even though the arc stops the enter at 100. The end mark should expose the known departure when the part is retired at its boundary.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts, src/engine/mix/hosts.ts
- size: function
- cause: the end mark ignores arc part retirement
- confidence: sure
## The last part reports marks beyond its arc's end
- where: src/engine/marks/arcs.ts:164 (partEnd)
- scenario: Cue an arc with a 300 ms exit patch, duration: 100 on that part, and a custom exit mark at voice time 200. While the arc is still live the mark is listed at exit start plus 200, and the exit's coast is listed at exit start plus 300, even though both are beyond the time the arc retires it. The final part needs the owner's departure as a cutoff for reachability checks.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: the last part's cutoff is returned as infinity
- confidence: sure
## A fade-in completion is predicted after a short voice has already started fading out
- where: src/engine/marks/marks.ts:102 (inOf)
- scenario: With history enabled, cue a 100 ms patch with no freeze and fade.in of 200 ms. Before the first pass ends, an ahead marks query lists in at 200 even though the natural fade or retirement starts at 100. Once the voice reaches 100, its retained marks no longer include in. An anchor or booker looking ahead should never be told that the fade-in completes.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: the fade-in cutoff omits the natural out time
- confidence: sure
## A forward voice that freezes only before its start predicts a fade it cannot reach
- where: src/engine/marks/marks.ts:97 (outrunsFade)
- scenario: Cue a forward 100 ms patch with freeze: 'before' and schedule a fade at 250. The query predicts out at 250 because the earlier freeze disables outrunsFade. A sync at 100 lets the patch leave naturally, while the same cue with a first sync across both times can begin the explicitly scheduled fade first. A freeze before the start should not keep a completed forward pass alive.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: line
- cause: fade reachability tests both freeze flags instead of the exiting edge
- confidence: sure
## A mix lists scored announcements from a dropped transport member
- where: src/engine/marks/listed.ts:11 (listed)
- scenario: On a shared transport, one mix announces a future marker on a named score and is then dropped. Query the window containing it on a surviving mix and on the transport. The mix still lists the dropped member's announcement because the score is named, while the transport excludes it. The dropped member's announcement should leave with it and return if a seek restores the member.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: mix listing omits announcement membership filtering
- confidence: sure
## A motion in an incoming arc part cannot supply its half of the crossfade before the boundary
- where: src/engine/marks/arc-cue.ts:82 (cueArc)
- scenario: Give an arc a normal enter, a spring active part, and a 40 ms blend. Ten milliseconds before the active start, the arc ramps the enter down and assigns the spring positive weight. The generic voice constructor ignores freeze for motion patches, so the still-pending spring cannot draw its first frame. The enter loses weight without the incoming contribution that the arc promises for that half of the blend.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: design
- cause: part blending relies on a freeze the motion voice does not honor
- confidence: sure
## Changing an owner clock leaves stale indexed marks for its retired children
- where: src/engine/marks/marked.ts:51 (MarkIndex.touch)
- scenario: With history, cue two children under one owner, one short and the other endless. Explicitly fade the short one out, sync so it moves to gone, and query marks to populate the index. At mix time 200 change the owner's rate from 1 to 2. A fresh mark computation maps a child start of 0 to mix time 100 on the new owner clock, but the indexed short child's start stays at 0. The owner control change visits only currently held descendants and the mark index has no invalidation for the retired child that still references that owner.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/marks/marks.ts
- size: design
- cause: gone voices still depend on owner clocks but leave the invalidation graph
- confidence: sure
## Releasing after a backward handle seek can leave the exit on the old schedule
- where: src/engine/marks/arcs.ts:115 (release)
- scenario: With history, cue an arc with a hold through local time 500 and an animated exit after it. Sync to local 550 so the exit is live, seek the arc handle back to 200, then release it before the next sync. The arc's out moves to 200, but release skips the already-started exit voice, which still starts at 500. The exit shows its frozen first frame through the shortened arc instead of animating from the new exit boundary.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts, src/engine/mix/hosts.ts
- size: function
- cause: release only repositions children whose state is pending
- confidence: sure
## Files read
src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts
src/engine/marks/scored.ts
<!-- done: 11 findings, files read: 6 -->
