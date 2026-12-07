## The tune drops the B answer's written accidental
- where: site/src/explainers/score/song.ts:235 (notesOf)
- scenario: Play the third chorus in D major. Its second syllable carries step 3 and alter 1, but the hit contains G natural instead of the written G♯.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: melody pitch conversion ignores alter
- confidence: sure

## The first two answers sing a fourth where the arrangement calls for a third
- where: site/src/explainers/score/song.ts:67 (A_FA_LA)
- scenario: In D major the seventh syllable of each of the first two answers sings D with G. The arrangement calls for a diatonic third above, which is F♯.
- evidence: read
- severity: low
- fix:
- size: line
- cause: harmony step 3 paired with tune step 0
- confidence: sure

## The bouncing ball's trajectory is computed in the draw loop
- where: site/src/explainers/score/stage.ts:94 (stage)
- scenario: While a syllable is active, every draw derives the ball's horizontal interpolation and vertical sine ease from hop. CLAUDE.md requires explainer motion and easing to be authored in blits voices so the frame loop only draws their output.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts
- size: design
- cause: trajectory authored in canvas drawing
- confidence: sure

## Fixed-width lyric placement clips words on narrow screens
- where: site/src/explainers/score/stage.ts:72 (stage)
- scenario: On a phone with a 375 px canvas, the lyrics start at x=96 and use a fixed 22 px font. The last lead line exceeds the available width and its ending runs off the canvas instead of fitting the score box.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: layout ignores available row width
- confidence: likely

## Cutting the second lead leaves its old chord line playing over the answer
- where: site/src/explainers/score/song.ts:264 (voices)
- scenario: Enable Chords and cut line 2 near its start with zero chorus lag. The chorus and its chord line move forward, while chords 2 retains its full eight-beat span because it is anchored only at the start. The tonic continues under the new progression and the stage selects the old live chord line first, hiding the chords the answer has begun playing.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/sing.ts, site/src/explainers/score/stage.ts
- size: design
- cause: accompaniment has a start anchor without a matching end constraint
- confidence: sure

## Pausing the score leaves queued and sustained notes playing
- where: site/src/explainers/score/sing.ts:258 (choir)
- scenario: Press Pause during a held note or shortly before the next booked syllable. The player stops stepping and never invokes moving(false) for this pause. The current note and notes already scheduled on the audio clock keep playing while the score is stationary.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: audio hush depends on a subsequent player move
- confidence: sure

## A forward scrub consumes near-future hits that should play after resuming
- where: site/src/explainers/score/sing.ts:245 (choir)
- scenario: Scrub forward to about 80 ms before a count-in click, then press Play. The player syncs while moving(false), and the booker scans ahead 150 ms. The callback returns no voice but the booker records the hit and advances past it, so resuming before the click leaves it silent.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: muted scrubs advance the live booker's scan
- confidence: sure

## The cut cannot fade a syllable that has already started sounding
- where: site/src/explainers/score/sing.ts:247 (choir)
- scenario: Cut line 2 just after the first syllable starts. Its visual voice fades over 120 ms, but the note still uses its original duration and 450 ms release. The booker only retracts future hits and the audio keeps no way to fade sounding notes by score voice.
- evidence: read
- severity: medium
- fix: site/src/explainers/Score.tsx
- size: design
- cause: sounding notes tracked without their score voice
- confidence: sure

## Slightly late hits are discarded during forward playback
- where: site/src/explainers/score/sing.ts:245 (choir)
- scenario: Attach the choir to a forward-running score and first sync 10 ms after a syllable starts. The fresh booker offers that syllable within the configured 30 ms grace period, but choir drops it, so the lit syllable has no note.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: callback rejects the entire configured late window
- confidence: sure

## On narrow canvases the chorus ball crosses the lead lyrics
- where: site/src/explainers/score/stage.ts:94 (stage)
- scenario: At a 375 px canvas width and the score's 0.36 aspect ratio, the lead and chorus baselines are about 38 px apart. The chorus ball rises 30 to 52 px above its baseline, so during the first hop it passes through the lead text band and can cover the next lead line displayed there.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed hop height exceeds responsive row clearance
- confidence: likely

## Files read

site/src/explainers/score/sing.ts
site/src/explainers/score/song.ts
site/src/explainers/score/stage.ts

<!-- done: 10 findings, files read: 3 -->
