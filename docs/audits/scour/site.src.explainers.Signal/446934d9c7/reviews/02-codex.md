## Channel's number line clips reachable folded values
- where: site/src/explainers/Channel.tsx:97 (Channel)
- scenario: Select sum and set both voices to 2 at full weight. At the start of the cycle the folded value is 4, but its bar and dot stop at 3 on the axis. The same upper clipping occurs with mul. With both voices at -1, sum reaches -2 and the graph stops at -1.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed scale narrower than the reachable output
- confidence: sure

## Channel clips the lamp names on narrow screens
- where: site/src/explainers/Channel.tsx:74 (Channel)
- scenario: On a 320 px-wide canvas the stage is 179 px tall and the lamp area is 72 px tall. The label baseline is 7.6 px from the canvas top, which clips the tops of the 13 px lamp names. The names need space above the lamps.
- evidence: read
- severity: low
- fix:
- size: function
- cause: lamp position leaves too little label clearance
- confidence: likely

## Score keeps the original line 2 chord playing after an early cut
- where: site/src/explainers/Score.tsx:54 (scene)
- scenario: At the default tempo and lag, enable chords and cut at 8000 ms. Line 2 starts at 7800 ms and fades early, so its answer and the answer's chords can enter early. The line 2 chord still plays for its own eight beats because it is anchored only to the line's start and the cut fades only the lead handle. It overlaps the answer instead of ending with the line it accompanies.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts
- size: function
- cause: cut only targets the lead voice
- confidence: sure

## The three explainers advance on a separate playhead clock
- where: site/src/explainers/Signal.tsx:64 (Signal), site/src/explainers/Channel.tsx:61 (Channel), site/src/explainers/Score.tsx:61 (Score)
- scenario: During ordinary playback the shared Explainer accumulates rAF deltas on its Playhead, converts that target into fixed player steps, and syncs the mix with a synthetic timestamp for each step. Signal also uses the resulting frame index to generate its input. This violates CLAUDE.md's requirement that each demo sync its mix or transport with the frame timestamp and use the mix as its sole clock.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts
- size: design
- cause: host playhead drives mix time
- confidence: sure

## Signal's gate threshold labels overlap at adjacent values
- where: site/src/explainers/Signal.tsx:97 (Signal)
- scenario: On a 320 px-wide canvas, set Gate off to 0.55 and Gate on to 0.60. The threshold labels share an x coordinate and have baselines only about 4.3 px apart, so the 13 px on and off labels overlap. Both thresholds should remain identifiable.
- evidence: read
- severity: low
- fix:
- size: function
- cause: labels share a column with no minimum spacing
- confidence: sure

## Channel's multiplication display becomes a false equation during the focus fade
- where: site/src/explainers/Channel.tsx:91 (Channel)
- scenario: Select mul, set both voices to 2 at full weight, and switch windows while both contributions are near 2. Halfway through settling, the shared Explainer scales each solo and the already-folded result independently toward 1. At the exact pair of 2s this produces 1.500 × 1.500 = 2.500 on screen, though these operands fold to 2.250.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/settle.ts
- size: design
- cause: focus fade scales the folded output after composition
- confidence: sure

## Signal's trace and lamps disagree during the focus fade
- where: site/src/explainers/Signal.tsx:80 (Signal)
- scenario: Switch windows while the gate is on. The Gated lamp fades to 0 because the shared Explainer scales the current pose toward rest. The gated trace still ends at 1 at the point labeled now because it reads the unscaled history. Both displays should agree about the current output.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/settle.ts
- size: function
- cause: current pose is settled independently of trace samples
- confidence: sure

## Score computes the ball's bounce in the drawing callback
- where: site/src/explainers/Score.tsx:77 (Score)
- scenario: During each syllable, the draw callback delegates to stage(), which derives the ball's vertical bounce with a sine of the pose's linear progress. That bounce is omitted from the voice's pose and cannot be inspected there in the panel, contrary to CLAUDE.md's rule that motion lives in voices.
- evidence: read
- severity: low
- fix: site/src/explainers/score/song.ts, site/src/explainers/score/stage.ts
- size: function
- cause: bounce curve applied during drawing
- confidence: sure

## Files read

site/src/explainers/Channel.tsx
site/src/explainers/Score.tsx
site/src/explainers/Signal.tsx

<!-- done: 8 findings, files read: 3 -->
