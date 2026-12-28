## Fading a zero-hold arc can bring in its silent active part
- where: src/engine/marks/arcs.ts:96 (shownPart)
- scenario: Cue a 100 ms enter, an active patch, hold: 0, blend: 40, and no exit. At 90 ms the enter is the only part with weight. Start a 100 ms fade then. The phase check picks active because 90 is past the start of its nominal blend window. The fade opens the hold, making the previously silent active audible or visible during the fade. It should carry the enter alone.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: fade selection ignores zero-length segments
- confidence: sure

## A fade scheduled after a reversing arc leaves moves its already-passed handoff
- where: src/engine/marks/arcs.ts:314 (partEnd)
- scenario: With history, cue a named 100 ms enter and a 400 ms active with no blend. Sync to 150 ms, reverse the arc at rate -1, and schedule a fade at 350 ms. The arc returns to its start and leaves at 300 ms, so the fade will never begin. The enter's end was 100 ms, but partEnd interprets the late cut as a fade in the enter and reports its end at 300 ms. The already-passed handoff should stay at 100 ms.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: part timing honors a cut the arc's own timing rejects
- confidence: sure

## Long-lived arcs retain every reduced-motion toggle
- where: src/engine/marks/arcs.ts:228 (settleArcs)
- scenario: Keep an active arc open in a long-running UI with a reduce callback that follows changing host preferences. Every switch copies the complete stilled array and appends another timestamp. Even with no history, no blend, and only one part, the live arc retains all switches indefinitely. Storage should stay bounded when there are no handoff times to preserve.
- evidence: read
- severity: low
- fix: src/engine/voice/cue.ts
- size: design
- cause: permanent per-arc log of all reduced-motion changes
- confidence: sure

## A zero-hold active part can replace a voice it will never cover
- where: src/engine/marks/arc-cue.ts:120 (cueArc)
- scenario: Play a named-subject voice tagged earlier, then cue an arc with no enter, hold: 0, a positive-length exit, and a fresh active spring on that subject with replaces: 'earlier'. The active start is 0 so replacement validation passes and cueParts takes the subject out of the donor immediately. The active segment has zero weight for the entire arc. A part that will never play should leave the donor alone or be refused as a replacement.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: replacement eligibility checks the part's start without checking its playing segment
- confidence: sure

## A custom mark reached after turning forward disappears on the next reversal
- where: src/engine/marks/marks.ts:353 (markStart)
- scenario: Extend the backward-voice test in test/engine/marks/arcs.test.ts. Cue a single 100 ms pass at rate -1 with seek: 80 and a mark at 50. Sync to 40, set rate to 1, and sync to 60. The mark was reached moving forward at mix time 50. Set rate back to -1 at 60. The current-direction check now selects the original 80 ms starting position and markElapsed rejects the mark as outside the only pass. The published mark should stay at 50.
- evidence: read
- severity: medium
- fix: src/engine/time/trim.ts
- size: function
- cause: rebuilding the initial forward mark range depends on the current playback direction
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/marks.ts

<!-- done: 5 findings, files read: 3 -->

