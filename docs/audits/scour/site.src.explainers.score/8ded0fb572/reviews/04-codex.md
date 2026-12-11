## Resuming playback can replay a syllable that already sounded
- where: site/src/explainers/score/sing.ts:106 (choir)
- scenario: At the default tempo, play through the count-in hit at mix time 300 ms, pause on that frame, and resume. Hush discards the booker and its hit history. The fresh booker on the 316.7 ms sync sees the hit only 16.7 ms late, within the 30 ms allowance, and sounds the same count-in click again. Resuming should book hits after the paused position without replaying an onset that has passed.
- evidence: read
- severity: medium
- size: function
- cause: fresh booker has no resume boundary
- confidence: sure

## Resuming inside a cut fade sounds a new syllable from the cut line
- where: site/src/explainers/score/sing.ts:123 (choir)
- scenario: At the default 160 BPM and zero lag, cut line 2 at 8850 ms and scrub to the frame where mix time is 8900 ms. Resume. The cut's out mark is about 50 ms behind the first resumed sync, outside the booker's 30 ms late window. The third syllable's hit at 8910 ms is only about 7 ms late and precedes the 8986.7 ms end mark, so the booker sounds a full-strength new syllable during the fade. The audio should end the line at its cut, with only the existing notes fading.
- evidence: read
- severity: medium
- size: function
- cause: hit acceptance ignores an out mark already passed
- confidence: sure

## Pausing or scrubbing leaves the choir's effects audible
- where: site/src/explainers/score/sing.ts:106 (choir)
- scenario: Enable sound, play into a loud chord, then pause or drag the playhead backward. Hush cancels bookings and stops the source voices, but their echo and six-second reverb keep sounding through the still-open bus. Closing the attachment mutes that bus, but pausing and scrubbing use only hush and should also settle the audible output.
- evidence: read
- severity: medium
- size: function
- cause: hush only stops sources upstream of the effects
- confidence: sure

## A cut before line 2 starts advances the mix but leaves the player duration unchanged
- where: site/src/explainers/score/song.ts:262 (songMs)
- scenario: At 160 BPM and zero lag, select a 4000 ms cut in the score control. Line 2's planned start is 8160 ms, so songMs subtracts nothing. The cut event still fades the pending line from about 4016.7 ms, and its end mark moves to about 4136.7 ms. The pending answer anchors to that new end and advances the rest of the song, leaving the player running well past the advertised tail. Duration and the scene event should apply the same rule to a cut before the line starts.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/cut.ts
- size: function
- cause: duration and event disagree on whether a pending line can be cut
- confidence: sure

## The chorus ball loses its bounce at phone widths
- where: site/src/explainers/score/stage.ts:109 (stage)
- scenario: At a 375 px canvas width the score's 0.36 aspect gives a 119 px inner stage. The chorus has about 34.1 px of vertical room and a 6.8 px ball radius. With the short fa-la line at 22 px, the resting height uses all 27.3 px left after the radius. The rise is consequently zero even when the voice supplies a lift near 1, so the ball slides horizontally instead of bouncing.
- evidence: read
- severity: low
- size: function
- cause: resting height consumes the bounce clearance
- confidence: likely

## Files read

site/src/explainers/score/sing.ts
site/src/explainers/score/song.ts
site/src/explainers/score/stage.ts

<!-- done: 5 findings, files read: 3 -->
