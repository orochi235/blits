## The multiplication display stops balancing while the explainer settles
- where: site/src/explainers/Channel.tsx:94 (Channel)
- scenario: Select mul with both weights at 1 and blur the window near the start of playback. With A near 0.8 and B near 1.5, halfway through settling the lamps read about 0.900 × 1.250 = 1.100. The shared settler scales the two solo products and the combined product separately toward 1, so the displayed factors do not multiply to the displayed result. The equation should still balance while settling.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/settle.ts
- size: function
- cause: independently interpolated factors and product
- confidence: sure

## Cutting line 2 leaves the playhead running through extra silence
- where: site/src/explainers/Score.tsx:65 (Score)
- scenario: Set a cut near the middle of line 2 and select Loop or Once. The cut advances the remaining voices and the last note by roughly half a line, but the timeline still ends at the uncut song's duration. The gap after the last note includes the time removed from line 2 as well as the intended tail, so loop restart or the stop comes late.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts
- size: function
- cause: playback duration ignores the cut
- confidence: sure

## Cutting line 2 leaves its already-started chord sounding
- where: site/src/explainers/Score.tsx:53 (scene)
- scenario: Enable Sound and Chords and cut line 2 near its midpoint. Its backing chord plays one eight-beat hit at the start of the line. The choir schedules that hit for its original length, and the booker has already discarded the booking by the time the cut fades the blits voice. The old chord keeps sounding over the early answer, despite the explainer saying the chord fades with the line.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/cut.ts, site/src/explainers/score/sing.ts
- size: function
- cause: cutting a mix voice does not release its sounding audio
- confidence: sure

## The Level lamp can keep showing the pre-seek host input
- where: site/src/explainers/Signal.tsx:73 (Signal)
- scenario: Run Steps into its 0.9 plateau, pause, and use the debug panel to seek to the first 0.1 plateau. The player's debugger-follow path restores the pose but records the sought frame without calling the input writer, so the last history sample still contains the pre-seek 0.9. The Level lamp and gray trace endpoint show 0.9 at a frame whose recorded host input was 0.1.
- evidence: read
- severity: medium
- fix: site/src/explainers/signal/scene.ts, site/src/explainers/kit/player.ts
- size: function
- cause: trace records a mutable host value after restoring an earlier frame
- confidence: sure

## Settling draws a signal drop that never occurred in the recorded trace
- where: site/src/explainers/Signal.tsx:32 (Signal)
- scenario: With Steps at 0.9 and the gate open, blur the window. Playback holds at the same time, but only the last sample of the gate and slew traces is multiplied by the visual fade. The trace then draws a drop to zero over the last recorded frame interval even though the recorded gate stayed open. The lamps can settle without changing the past samples shown in the trace.
- evidence: read
- severity: low
- fix: site/src/explainers/Signal.tsx
- size: line
- cause: display fade applied to the last history sample
- confidence: sure

## The cut control can bring line 2's answer in before line 2 would begin
- where: site/src/explainers/Score.tsx:39 (controls)
- scenario: At the default tempo and lag, set Cut line 2 at to 0. Line 2 is scheduled about 8.16 seconds in, but the event starts fading the already-cued pending voice at the opening frame. Its end mark is moved to roughly 120 ms, so its answer can start during the opening count-in. The cut control should start at line 2's start, so it can shorten that line without moving its answer ahead of preceding parts.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts, site/src/explainers/score/cut.ts
- size: function
- cause: cut slider starts at the run origin
- confidence: sure

## The explainers drive playback from a clock outside blits
- where: site/src/explainers/Channel.tsx:63 (Channel), site/src/explainers/Score.tsx:60 (Score), site/src/explainers/Signal.tsx:17 (Signal)
- scenario: Start any of these demos in Loop or Boomerang. The shared Explainer path advances a separate Playhead from browser frame deltas and seeks the player to the resulting position. The player then syncs blits using its own synthetic frame timestamps. The mix runs downstream of a separate clock even in ordinary playback, contrary to CLAUDE.md's requirement to sync the mix or transport with the current frame timestamp and let blits drive the demo.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts
- size: design
- cause: host playhead owns elapsed time
- confidence: sure

## Files read
site/src/explainers/Channel.tsx
site/src/explainers/Score.tsx
site/src/explainers/Signal.tsx
<!-- done: 7 findings, files read: 3 -->
