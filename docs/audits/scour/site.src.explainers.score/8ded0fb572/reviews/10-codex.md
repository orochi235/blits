## The live cut can fade the line and chord at a different time from the score's cut
- where: site/src/explainers/score/cut.ts:15 (cutEvents)
- scenario: Select a 9000 ms cut at the default tempo and play with an uneven frame cadence. The player accepts the event at the first live frame crossing its grid position and supplies the scheduled mix time separately. The callback ignores that time and fades at the accepting frame's time, while the score filters hits and shortens the advertised duration using the fixed preview cut time. The fade and its dependent answer should use the same cut time as the score.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts
- size: design
- cause: scheduled cut time discarded in favor of the accepting frame
- confidence: sure

## The ball can land on the first syllable silenced by the cut
- where: site/src/explainers/score/stage.ts:94 (stage)
- scenario: At 160 BPM with no answer lag, cut at 8700 ms. Line 2 starts at 8160 ms and its second syllable would start at 8722.5 ms. During the 120 ms fade, the first syllable finishes its hop and the ball lands over the second syllable, even though that syllable stays dark and has no hit. The ball should only hop to a syllable the voice will sing.
- evidence: read
- severity: low
- size: function
- cause: hop destination comes from the full lyric layout without checking the cut voice's subjects
- confidence: sure

## Enabling sound mid-line leaves its backing chord silent for the rest of the line
- where: site/src/explainers/score/sing.ts:132 (choir)
- scenario: With chords enabled, turn Sound on halfway through the first lead line. The replacement player resumes at the displayed position. That line's backing chord has one hit at its start and spans eight beats, so the new booker never starts it, even though the stage still shows it sounding. Sound should pick up the remaining part of the active chord when forward playback resumes.
- evidence: read
- severity: medium
- size: design
- cause: forward resumption only schedules new onsets
- confidence: sure

## A cut's audio fade runs at the wrong speed when the panel changes playback rate
- where: site/src/explainers/score/sing.ts:96 (stopAt)
- scenario: Set the score mix to half speed in the debug panel and play through a cut with the backing chord sounding. The visual fade spans 120 mix milliseconds, which takes 240 real milliseconds, but the audio stops with a 120 real millisecond release. The chord ends while its stage voice is still fading.
- evidence: read
- severity: low
- size: function
- cause: fixed audio release uses mix milliseconds as audio milliseconds
- confidence: sure

## Files read

site/src/explainers/score/cut.ts
site/src/explainers/score/instrument.ts
site/src/explainers/score/sing.ts
site/src/explainers/score/song.ts
site/src/explainers/score/stage.ts

<!-- done: 4 findings, files read: 5 -->
