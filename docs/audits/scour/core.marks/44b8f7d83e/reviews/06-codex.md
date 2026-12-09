## An arc part's end changes with the sync cadence
- where: src/engine/marks/arcs.ts:155 (settleArcs)
- scenario: Without history, cue a named, scored 100 ms enter and a 300 ms active with a 40 ms blend. Syncing at 150 retires the enter at 120, as partEnd predicts. If the next sync is instead at 450, the arc-end branch runs first and retires the enter with its owner at 400. A later anchor querying the departed enter's end therefore gets a different boundary depending on the sync cadence.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: arc retirement bypasses elapsed part boundaries
- confidence: sure

## Exit-part marks can be listed for an exit already scheduled to be skipped
- where: src/engine/marks/arcs.ts:177 (partEnd)
- scenario: Cue a 200 ms active hold and a named 100 ms exit, then schedule the arc's fade for 150 with over: 200. The arc already reports its out at 150 and its end at 350, but the exit voice still advertises a start at 200 and can advertise inner marks. When the fade begins, heldOf finally treats the exit as unreachable and the marks disappear. A fade scheduled to cut the hold short should suppress the skipped exit's marks as soon as it is set.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: part boundaries ignore a scheduled fade until it starts
- confidence: sure

## Pausing an arc in its exit retimestamps its already reached transition marks
- where: src/engine/marks/arcs.ts:207 (arcMark)
- scenario: Cue an arc at 0 with a 100 ms enter, 100 ms hold, and 100 ms exit. At 250, set the arc handle's rate to 0. The in mark moves from 100 to 250, and coast and out move from 200 to 250, because the stopped clock reports its anchor for each elapsed value behind it. The marks should stay at the transitions the arc actually reached.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: already crossed boundaries are inverted on the current clock
- confidence: sure

## A replacement part can throw after its arc owner has been installed
- where: src/engine/marks/arc-cue.ts:88 (cueArc)
- scenario: On a synced mix, cue an owner running backward from seek: 100. Cue an arc on it at its current reading with a fresh spring enter that specifies subjects, replaces, and an explicit finite duration. The preflight treats equality with the start as immediate. The actual child cue checks the composed clock direction at equality and refuses the replacement. The arc owner was already installed, so the failed call leaves an arc behind.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts, src/engine/voice/cue.ts
- size: function
- cause: preflight omits the composed direction check at the start boundary
- confidence: sure

## An additional voice cued on an arc handle is silently muted
- where: src/engine/marks/arcs.ts:109 (arcShare)
- scenario: Pass the handle of an open arc as owner in a normal mix.cue call to layer a voice over it. ArcHandle extends the accepted OwnerHandle type, and the cue succeeds, but the voice keeps part = -1, so arcShare returns 0 for its entire lifetime. The API should either play the child under the arc or reject unsupported child cues.
- evidence: read
- severity: medium
- fix: src/types/arc.ts, src/engine/voice/cue.ts
- size: design
- cause: ordinary child cues have no arc part assignment
- confidence: sure

## An arc cued past its end can retire before its own start
- where: src/engine/marks/arcs.ts:190 (retireArc)
- scenario: At mix time 500 cue a 100 ms arc with seek: 200. Its planned end is 500 because arcMark clamps to its start. Once it settles, retireArc records 400, the extrapolated crossing before the cue. With history, querying its marks now gives an end earlier than its start.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: retirement omits the start clamp used by mark prediction
- confidence: sure

## A reversed arc can remain live forever after all its output goes silent
- where: src/engine/marks/arcs.ts:155 (settleArcs)
- scenario: Cue an arc with a single active part and a finite hold, let it play partway, then set the handle's rate to -1. On crossing the start, arcShare silences the part. The part freezes because cueArc sets freeze: 'both', so the generic owner path still sees a child it holds, while settleArcs only checks the forward end. The arc never settles on its own. If reverse playback is unsupported, the handle should refuse the rate change instead.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts, src/engine/mix/move.ts
- size: design
- cause: the handle allows reverse playback but arc retirement only checks the forward boundary
- confidence: sure

## Reduced-motion arcs advertise inner marks after their parts stop contributing
- where: src/engine/marks/arcs.ts:181 (partEnd)
- scenario: With reduced motion enabled, cue an enter whose patch lasts 300 ms but whose part duration is 100 ms. Give it an inner mark at 115, a following active part, and blend: 40. The enter's weight switches to zero at 100 because the blend is disabled, yet partEnd admits the mark at 115 using the 120 ms blend boundary. It should use the boundary of the effective blend when deciding which marks the part reaches.
- evidence: read
- severity: low
- fix:
- size: line
- cause: part mark cutoff uses the configured blend instead of the effective blend
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marked.ts
src/engine/marks/marks.ts
src/engine/marks/scored.ts

<!-- done: 8 findings, files read: 6 -->
