## A live cut shortens the score by a different amount than the duration and lyric filters predict
- where: site/src/explainers/score/cut.ts:15 (cutEvents)
- scenario: Set a finite cut and play across it on a frame that lands late, for example after a main-thread hitch. The after-sync handler calls fade at the accepted mix time, while songMs and the line 2 subject and hit filters use the nominal cut frame. The answer and all later lines shift late relative to the displayed score end, shortening the tail, and line 2 stops taking syllables before its actual fade. They should use the same cut boundary.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts, site/src/explainers/kit/player.ts
- size: design
- cause: nominal cut time and accepted mix time diverge
- confidence: sure

## The lead ball lands on an unsung syllable during a cut fade
- where: site/src/explainers/score/stage.ts:94 (stage)
- scenario: At tempo 160 cut line 2 at 8650 ms. The first word "Or" is the only syllable in the cut voice. During the fade the stage still targets the next word "else" in the full lyric layout, so the ball moves toward a word the voice will never sing. The ball should end on the last syllable the cut voice actually sings.
- evidence: read
- severity: low
- fix: site/src/explainers/score/stage.ts
- size: function
- cause: ball destination comes from unfiltered lyric layout
- confidence: sure

## The score clears its reverb while the final chorus is still ringing
- where: site/src/explainers/score/song.ts:229 (songMs)
- scenario: Enable sound and play through the final chorus. The score leaves 1500 ms after the last voice ends, but the audio attachment uses a six-second reverb impulse and mutes the bus and clears its inserts when playback ends or laps. That truncates the final ring advertised by songMs. The enabled effect and the time reserved for the tail should agree.
- evidence: read
- severity: low
- fix: site/src/explainers/score/sing.ts
- size: function
- cause: the score tail and the audio effect have independent lengths
- confidence: sure

## Freezing the mix leaves the current syllable playing on the audio clock
- where: site/src/explainers/score/sing.ts:114 (choir)
- scenario: With sound enabled, set the score mix's rate to zero while a held chorus syllable is sounding. The stage freezes, but the already sounding notes keep playing to their previously scheduled ends and the bus continues ringing. The attachment only hushes on moving(false), while Player.sync still calls moving(true) for this rate-zero case. The audio should respond to the mix freeze as it does to a playback pause.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/sing.ts
- size: function
- cause: the attachment only checks mix rate when launching a hit
- confidence: sure

## Files read

site/src/explainers/score/cut.ts
site/src/explainers/score/instrument.ts
site/src/explainers/score/sing.ts
site/src/explainers/score/song.ts
site/src/explainers/score/stage.ts

<!-- done: 4 findings, files read: 5 -->
