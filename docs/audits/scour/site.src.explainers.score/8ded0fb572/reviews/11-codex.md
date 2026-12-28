## Live cuts drift from the selected time and can fall past the natural fade
- where: site/src/explainers/score/cut.ts:14 (cutEvents)
- scenario: Play with a cut at 9000 ms and a browser frame that crosses the event late → the player passes the scheduled mix time to the callback, but the callback fades both handles at the actual sync time. The answer and all following lines start late relative to the cut, while songMs still shortens the run by the full scheduled cut. A frame gap over a cut near the natural end can leave no early fade at all.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/cut.ts, site/src/explainers/score/song.ts
- size: design
- cause: scheduled cut time discarded
- confidence: sure

## Resuming partway through a chord leaves its backing silent
- where: site/src/explainers/score/sing.ts:103 (choir)
- scenario: With sound and chords on, pause in the middle of the first lead line, then resume → hush stops the tonic chord, and the new booker only accepts hits after resumedAt. The first lead chord has only a beat-zero hit and stays visually active for the rest of the line, but its sound does not return until the following chord voice starts. Scrubbing into the middle of that line and pressing Play also leaves the backing silent.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/sing.ts, site/src/explainers/score/instrument.ts
- size: design
- cause: no restoration of notes that span the resumed position
- confidence: sure

## The ball lands on a syllable that the cut skips
- where: site/src/explainers/score/stage.ts:94 (stage)
- scenario: At 160 BPM with no answer lag, cut line 2 at 8650 ms → the second syllable is excluded from the voice because it starts at 8722.5 ms. During the fade through 8770 ms the first syllable's patch still advances its hop to 1 at 8722.5 ms, and the stage sends the ball to the dark second syllable as if it were sung. The lyric can stay visible while the ball follows only the subjects in the cut line.
- evidence: read
- severity: low
- fix: site/src/explainers/score/stage.ts
- size: function
- cause: hop targets come from the full lyric instead of the voice subjects
- confidence: sure

## A note booked ahead can start while the debugger has paused the score
- where: site/src/explainers/score/sing.ts:114 (choir)
- scenario: With sound on, pause the mix in the debug panel after the choir has booked a syllable in its 150 ms lookahead but before its onset → the panel holds the transport without changing m.rate or seeking. The attachment remains active, so the note reaches its Web Audio start time and plays while the visual clock is stopped. The explainer's own Pause button takes the hush path and cancels those same bookings.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: a debugger hold never reaches the attachment as a stop
- confidence: sure

## Files read

site/src/explainers/score/cut.ts
site/src/explainers/score/instrument.ts
site/src/explainers/score/sing.ts
site/src/explainers/score/song.ts
site/src/explainers/score/stage.ts

<!-- done: 4 findings, files read: 5 -->
