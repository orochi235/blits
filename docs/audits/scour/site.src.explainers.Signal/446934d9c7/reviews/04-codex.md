## The Channel multiplication diagram shows a false equation during the focus fade
- where: site/src/explainers/Channel.tsx:72 (Channel)
- scenario: Select mul, set both writes and weights to 2 and 1 respectively, and lose focus just as B reaches its peak. Halfway through settling, the displayed solo values approach 1.500 and 1.500, while the folded value approaches 2.500. The stage prints a multiplication sign and equals sign even though those inputs multiply to 2.250. The equation should use values from a single consistent fold.
- evidence: read
- severity: medium
- size: function
- cause: the settle fade scales the solo products and the already-folded product separately toward 1
- confidence: sure

## The Score cut slider excludes a valid final cut step
- where: site/src/explainers/Score.tsx:25 (lastCut)
- scenario: Leave tempo at 160 and lag at 0. Line 2 naturally starts fading at 11160 ms, which the player first reaches on its 11166.7 ms frame. A cut at 11150 ms would land on the preceding frame and start the fade early. The slider stops at 11100 ms and never offers that valid step.
- evidence: read
- severity: low
- size: line
- cause: an entire frame is subtracted before rounding a boundary to the 50 ms control grid
- confidence: sure

## Score keeps playing an empty stage after an early cut
- where: site/src/explainers/Score.tsx:65 (Score)
- scenario: At the default tempo, cut line 2 at 9000 ms. The cut advances the chorus and the rest of the song by about 2.16 seconds, but the transport still ends and repeats at the uncut duration. After the last note and its allotted tail, the stage keeps running for the time removed by the cut. The endpoint should follow the shortened score plus its tail.
- evidence: read
- severity: medium
- size: function
- cause: the duration calculation ignores the cut and its effect on anchored voices
- confidence: sure

## Signal's gray trace and Level lamp keep the later input after an external seek back
- where: site/src/explainers/Signal.tsx:32 (Signal)
- scenario: With Steps selected, pause after 2.5 s when the input is 0.9, then seek the main mix to 0.5 s in the debug panel. The player drops the old sample at the destination and records a replacement without running the host input callback. The gray trace and Level lamp display the later 0.9 where the input was 0.1. They should show the input at the restored frame.
- evidence: read
- severity: medium
- fix: site/src/explainers/signal/scene.ts, site/src/explainers/kit/player.ts
- size: function
- cause: replay records the current host closure value in place of the destination frame's recorded input
- confidence: sure

## Score can start the second chorus before the count-in
- where: site/src/explainers/Score.tsx:38 (controls)
- scenario: At the default tempo and zero lag, choose a cut at 0 ms. The cut fades the pending line 2 at once. Its end anchor becomes the cut time plus the 120 ms fade, so chorus 2 can start around 120 ms, before the count-in at 300 ms and thousands of milliseconds before line 1 finishes. Cutting line 2 out should still leave chorus 2 after the first answer.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts, site/src/explainers/score/cut.ts
- size: function
- cause: the cut control permits times before the target voice can start
- confidence: sure

## Score clips the lead's bouncing ball on common phone widths
- where: site/src/explainers/Score.tsx:66 (Score)
- scenario: Open Score at a 320 px viewport. The mobile page leaves roughly 288 px of canvas width, so the 0.36 aspect produces a 104 px canvas. The lead baseline is around y=38, but the ball rises 52 px above that baseline at mid-hop. The lead ball leaves the canvas during an ordinary syllable. It should stay visible throughout its hop.
- evidence: read
- severity: medium
- size: line
- cause: aspect-only sizing gives the fixed-height hop insufficient vertical room
- confidence: sure

## Score computes the ball's bounce in the drawing callback
- where: site/src/explainers/Score.tsx:79 (Score)
- scenario: During a sung syllable, the draw callback delegates to stage, which applies a sine curve to hop progress to animate the ball's height. The mix exposes progress but has no bounce-height output for the debug panel to inspect. CLAUDE.md requires the voice to produce the motion and the frame loop to draw the result.
- evidence: read
- severity: low
- fix: site/src/explainers/score/song.ts, site/src/explainers/score/stage.ts
- size: function
- cause: the renderer owns the bounce curve
- confidence: sure

## The three explainers advance on a separate playhead clock
- where: site/src/explainers/Signal.tsx:17 (Signal), site/src/explainers/Channel.tsx:63 (Channel), site/src/explainers/Score.tsx:60 (Score)
- scenario: Play any of the three explainers. Their shared Playhead subtracts successive animation-frame timestamps, advances its own time, and asks Player to reach that time by syncing on a synthetic 60 Hz wall clock. The timeline can advance between actual mix samples. CLAUDE.md requires the demo to take time from the mix or transport synced with the frame timestamp.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts, site/src/explainers/kit/Explainer.tsx
- size: design
- cause: the shared explainer derives playback time before syncing the mix
- confidence: sure

## Signal draws a drop that never occurred in the signal history
- where: site/src/explainers/Signal.tsx:32 (Signal)
- scenario: Play Square until the gate is high and the slew has reached 0.9, then switch focus to another window. No new signal frames are recorded. As the held display fades, the newest gate and slew samples are scaled toward zero while the preceding samples at the same high plateau retain their recorded values. The history graph shows a sharp drop in one sample interval even though the gray input stays high and the signals never made that transition. The focus fade should leave the time history accurate.
- evidence: read
- severity: low
- size: line
- cause: display fade is applied to a single historical sample
- confidence: sure

## Files read

site/src/explainers/Channel.tsx
site/src/explainers/Score.tsx
site/src/explainers/Signal.tsx

<!-- done: 9 findings, files read: 3 -->
