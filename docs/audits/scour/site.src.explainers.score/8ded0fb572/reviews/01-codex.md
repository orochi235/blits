## Pausing the score leaves scheduled notes playing
- where: site/src/explainers/score/sing.ts:257 (choir)
- scenario: Press Pause while an organ chord is held or just before the next syllable. The explainer stops calling the player, so the jump-only moving callback never hushes the chord or stops the already booked syllable from starting on the audio clock. Pausing should stop the source voices and prevent pending onsets until playback resumes.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: playback controls never signal the audio attachment
- confidence: sure

## Cutting a line leaves its already sounding syllable at full duration
- where: site/src/explainers/score/sing.ts:246 (choir)
- scenario: At 160 BPM with zero lag, cut line 2 at 8350 ms during its opening 1.5-beat syllable. The line fades over 120 ms and its answer advances. The booker has already dropped the current hit's cancellation handle, so the synth completes its original sustain and release over the answer instead of following the cut.
- evidence: read
- severity: medium
- size: design
- cause: hit cancellation covers future onsets only
- confidence: sure

## A short forward scrub books and plays sound
- where: site/src/explainers/score/sing.ts:244 (choir)
- scenario: With Sound on and playback paused, drag the timeline forward in increments under about 67 ms. The player treats jumps of up to four frames as playback, so the choir schedules any new hit entering its 150 ms window. Scrubbing should produce a silent frame.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: function
- cause: playback inferred from distance rather than transport action
- confidence: sure

## The bridge loses its written chromatic note
- where: site/src/explainers/score/song.ts:235 (notesOf)
- scenario: Select D major and play the second syllable of the bridge's fa-la. Its tune step is 3 with alter 1, so it should sound G♯. notesOf plays G because it converts the steps without applying the melody's alteration.
- evidence: read
- severity: medium
- size: line
- cause: melody alteration omitted from MIDI conversion
- confidence: sure

## Resuming after a forward seek can skip the next syllable
- where: site/src/explainers/score/sing.ts:245 (choir)
- scenario: With Sound on, seek forward several seconds and land about 50 ms before a syllable, then press Play. During the seek, the attached booker scans 150 ms ahead and records the syllable as seen even though take returns without launching it. Resuming leaves the existing booking and scan cursor in place, so the syllable lights silently.
- evidence: read
- severity: medium
- size: function
- cause: the booker consumes lookahead while playback is disabled
- confidence: sure

## Turning Sound off leaves the choir's echo and reverb audible
- where: site/src/explainers/score/sing.ts:262 (choir)
- scenario: Turn Sound off just after a loud chord. Closing the attachment cancels future notes and stops source voices, but the shared choir bus remains at gain 0.8 with its feedback delay and six-second reverb still fed to the output. Previously played notes remain audible through those effects after the option is off.
- evidence: read
- severity: low
- size: function
- cause: sound toggle stops sources without muting the effects output
- confidence: sure

## Song duration omits the fades counted by the placement anchors
- where: site/src/explainers/score/song.ts:245 (songMs)
- scenario: Play an uncut score. Every successive sung line waits for its predecessor's end mark, which includes the 120 ms fade, and the final voice also fades for 120 ms. The duration calculation budgets nine patches and no fades, so the timeline reaches its end with only 420 ms after the final voice ends instead of the specified 1500 ms tail. With an early cut the same calculation also keeps the original uncut duration even though the final end moves earlier.
- evidence: read
- severity: medium
- size: design
- cause: duration independently sums nominal beats instead of using placed ends
- confidence: sure

## The chord under a cut line obscures the answer's chords
- where: site/src/explainers/score/song.ts:265 (voices)
- scenario: Keep Chords on and cut line 2 during its opening syllable. Its answer and the answer's chord line move early, while chords 2 is anchored only at the lead start and holds an eight-beat organ chord over the answer. The stage picks that older live chord line, hiding the new chord changes during the overlap. The cut should bring the accompaniment change forward with the answer.
- evidence: read
- severity: medium
- size: function
- cause: accompaniment follows the line start but has no end dependency
- confidence: sure

## The stage computes the ball's animation in the draw loop
- where: site/src/explainers/score/stage.ts:94 (stage)
- scenario: During a syllable, the ball's horizontal interpolation and sinusoidal lift are calculated in the canvas renderer from hop. CLAUDE.md requires the motion to be supplied by blits voices, leaving the renderer to draw their output.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts
- size: function
- cause: ball trajectory is implemented outside the patch
- confidence: sure

## Narrow stages clip the lyrics
- where: site/src/explainers/score/stage.ts:72 (stage)
- scenario: Open the page on a device where the canvas is 320 CSS pixels wide. Lyrics start at x=96 in fixed 22 px type, so the last lead line, “And I'll throw food in- to your trash pit.”, runs past the frame and canvas edge. The text and its bouncing marker should remain visible within the stage.
- evidence: read
- severity: medium
- size: function
- cause: fixed layout ignores the available width
- confidence: sure

## Files read

site/src/explainers/score/sing.ts
site/src/explainers/score/song.ts
site/src/explainers/score/stage.ts

<!-- done: 10 findings, files read: 3 -->
