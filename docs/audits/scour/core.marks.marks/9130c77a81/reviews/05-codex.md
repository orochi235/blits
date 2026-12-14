## Pausing an arc during its exit moves its reached coast and out marks

- where: src/engine/marks/arcs.ts:222 (arcMark)
- scenario: Cue an arc with a 100 ms hold and a 100 ms exit, sync to 130, and set the arc handle's rate to zero. Its coast and out move from 100 to 130 in `marks()`. Those boundaries were already crossed and should stay at 100, as they do if the exit happens to be fading when paused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: historical lookup gated on a fade in the exit
- confidence: sure

## An idle replacement arc can throw after installing its owner

- where: src/engine/marks/arc-cue.ts:86 (cueArc)
- scenario: Sync an empty mix and read `inert` as true. Cue an arc with an enter made from a fresh spring, a named subject, a `replaces` tag, and a 100 ms duration. Preflight treats the enter as immediate using the last sample. The actual owner waits for wake, so the child cue rejects the replacement and leaves the empty arc owner behind. If the replacement cannot begin at its cue, the call should refuse it before installing the owner.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preflight ignores the owner's sleeping start
- confidence: sure

## An arc loses its predicted end when its handle reverses

- where: src/engine/marks/arcs.ts:242 (arcMark)
- scenario: Start a 200 ms active arc at 0, sync to 50, and set the arc handle's rate to -1. The known end at 100 is missing from `marks()` until retirement, even though settling uses the crossing of zero to retire it at 100. An anchor waiting on this arc's end cannot plan against the known time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: end prediction always targets the forward boundary
- confidence: sure

## A backdated fade uses the arc's new rate to pick the old pose

- where: src/engine/marks/arcs.ts:57 (arcFadePart)
- scenario: Run an arc with a 100 ms hold and a 200 ms exit to time 150 at rate 1. Change its rate to 0.5 and call `fade({ at: 75, over: 200 })`. The new clock extrapolates elapsed 112.5 at 75 and classifies the fade as starting during exit. The clock then actually read 75, so the fade should be classified during the hold and skip the exit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: current clock extrapolated across a past rate change
- confidence: sure

## A later speed change loses a custom mark reached after turning forward

- where: src/engine/marks/marks.ts:199 (insideOf)
- scenario: Cue a 100 ms patch at rate -1 with `seek: 80` and `marks: { hit: 50 }` on a mix with history. At 40 turn forward at rate 1. At 60 the mark is listed at 50. Set the rate to 2 at 60 and it disappears. The current anchor now reads 60, so pass selection looks for the next pass and exits before checking the already reached crossing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: current anchor used as the original forward turn position
- confidence: sure

## A prepared marks window still throws for an older announcement outside the window

- where: src/engine/marks/listed.ts:72 (announcements)
- scenario: On a rate-1 transport with a history store, announce the same name on the same score for 50, 100, 500 and 600 in one frame. Advance until history retains only the endpoints in memory. Await `prepare(500)` and ask for `marks(500, 510)`. The store supplies the announcement at 500, but the query throws using the global gap's earliest time of 100. Preparation for the requested window should suffice.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: function
- cause: coverage checked against the oldest gap instead of the query window
- confidence: sure

## A scheduled fade gives the enter part a different end before and after it starts

- where: src/engine/marks/arcs.ts:188 (partEnd)
- scenario: Cue an arc with a 300 ms enter patch whose part duration is 100, an open active hold, and an enter mark at 125. Schedule an arc fade at 50 over 200. Before 50 the enter's listed end is 100 and its custom mark is absent. After the fade begins, the enter plays through the fade and lists its end at 250 and its custom mark at 125. The scheduled fade already fixed those answers.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: part-end prediction extends a part only for a running fade
- confidence: sure

## Pausing a frozen voice after its last pass removes its coast mark

- where: src/engine/marks/marks.ts:236 (coastOf)
- scenario: Cue a 100 ms patch with `freeze: 'after'`, sync to 130, and set its handle's rate to zero. The voice already coasted at 100, but `coastOf` now calls `endsAt()` on a paused clock sitting at elapsed 130 and gets infinity, so `marks()` drops the reached mark.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: function
- cause: reached completion recomputed from the current rate
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marks.ts

<!-- done: 8 findings, files read: 4 -->
