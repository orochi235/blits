## Pausing the score leaves its echo and reverb audible
- where: site/src/explainers/score/sing.ts:117 (choir)
- scenario: Enable Sound, let a loud chorus play, then pause or scrub. The attachment stops the source notes but leaves the choir bus unmuted, so the delay and reverb keep playing through the pause or scrub. Closing the attachment already silences the inserts by muting the bus.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pause stops sources without silencing effect output
- confidence: sure

## The score's bounce is animated in the drawing loop
- where: site/src/explainers/score/stage.ts:96 (stage)
- scenario: Play any lead or chorus line. The voice gives normalized hop and lift values, but the draw callback reconstructs progress and calculates the ball's eased screen position on each frame. CLAUDE.md requires the animation itself to be computed by voices and the frame loop to draw the probed result.
- evidence: read
- severity: low
- fix: site/src/explainers/score/song.ts
- size: design
- cause: ball motion split between patch and draw callback
- confidence: sure

## Resuming can replay a syllable whose onset is already behind the playhead
- where: site/src/explainers/score/sing.ts:106 (choir)
- scenario: At 160 BPM with Sound on, pause on the frame at mix time 300 ms after the first count click has played. Resume and the next mix sync is at about 316.7 ms. The new booker starts with no hit cursor and accepts the 300 ms click as up to 30 ms late, so the first count clicks again without the playhead revisiting its onset.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fresh booker has no playback boundary
- confidence: sure

## A syllable can start after its line has already been cut
- where: site/src/explainers/score/sing.ts:123 (choir)
- scenario: At 160 BPM and zero lag, cut line 2 at 8650 ms, scrub to 8700 ms, then resume forward with Sound on. The cut's out mark is at about 8666.7 ms and falls outside the new booker's 30 ms late window. The line's fade ends at about 8786.7 ms, so the booker still takes the 8722.5 ms onset of “else”. The choir launches that note at normal gain and lets it ring past the end of the cut line.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cut handling only stops notes present when an out mark is taken
- confidence: sure

## Cutting line 2 before it starts leaves the duration at the uncut length
- where: site/src/explainers/score/song.ts:262 (songMs)
- scenario: At 160 BPM and zero lag, set Cut line 2 at to 7500 ms, which the slider allows. The event fades the pending line at mix time about 7516.7 ms. Its end moves to about 7636.7 ms and the later voices follow that new end. The duration calculation sets the savings to zero because the natural start was 8160 ms. The playhead therefore runs about 3.64 seconds beyond the intended 1500 ms tail.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: duration excludes cuts of pending voices
- confidence: sure

## A fading chorus hides the next chorus after an early cut
- where: site/src/explainers/score/stage.ts:41 (lineOf)
- scenario: At 160 BPM and zero lag, cut line 2 at 8000 ms. The second answer starts at about 8136.7 ms, while the first answer is still fading until 8160 ms. The row picks the first matching handle in score order, so the first answer stays on screen over the second answer's onset. The live answer should take precedence over the fading one when both occupy the row.
- evidence: read
- severity: low
- fix:
- size: line
- cause: score order outranks active playback state
- confidence: sure

## Files read

site/src/explainers/score/sing.ts
site/src/explainers/score/song.ts
site/src/explainers/score/stage.ts

<!-- done: 6 findings, files read: 3 -->
