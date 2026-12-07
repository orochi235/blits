## The chromatic note in the bridge loses its sharp
- where: site/src/explainers/score/song.ts:235 (notesOf)
- scenario: In D major, play the second syllable of the third chorus → the melody plays G instead of the score's G♯ because the note's one-semitone alteration never reaches its MIDI pitch.
- evidence: read
- severity: medium
- size: line
- cause: dropped melody alteration
- confidence: sure

## Chord labels use the wrong enharmonic spelling for the selected key
- where: site/src/explainers/score/song.ts:217 (chordName)
- scenario: Select C♯ major → its dominant chord is labeled A♭ instead of G♯, so the displayed root does not match the chord's scale degree in the selected key.
- evidence: read
- severity: low
- size: function
- cause: pitch-class lookup discards scale spelling
- confidence: sure

## Returning with saved sound enabled leaves the audio engine locked
- where: site/src/explainers/score/sing.ts:49 (primeOn)
- scenario: Enable Sound, reload, then press Play or use a keyboard shortcut → the saved setting enables the audio attachment, but its unlock attempt happens outside the user gesture and the listener ignores the Play click and every key. On an autoplay-restricted browser the score can stay silent until Sound is toggled off and on.
- evidence: read
- severity: medium
- size: function
- cause: unlock listener handles only Sound checkbox clicks
- confidence: sure

## A newly due note is discarded even inside the configured lateness window
- where: site/src/explainers/score/sing.ts:245 (choir)
- scenario: Cut line 2 so the newly advanced answer's first hit falls 10 ms before the next sync → the booker offers it for immediate playback within the 30 ms tolerance, but the singer silently drops it.
- evidence: read
- severity: medium
- size: line
- cause: callback rejects all positive lateness
- confidence: sure

## The stage computes the ball's bounce in the frame loop
- where: site/src/explainers/score/stage.ts:94 (stage)
- scenario: Play a line → the voice exposes a linear hop phase and the stage computes the easing and vertical motion at draw time, leaving the bounce outside the voice pose in violation of CLAUDE.md.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts
- size: design
- cause: bounce curve lives in the renderer
- confidence: sure

## Pausing the score leaves scheduled notes playing ahead of the frozen stage
- where: site/src/explainers/score/sing.ts:258 (choir)
- scenario: Press Pause less than 150 ms before a syllable whose audio is booked → the canvas and mix stop advancing, but the scheduled syllable still starts on the audio clock. The explainer's Pause button stops requesting frames and never calls the attachment's movement hook.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts
- size: design
- cause: transport pause never suspends or retracts audio bookings
- confidence: sure

## Scrubbing forward consumes notes beyond the scrub destination
- where: site/src/explainers/score/sing.ts:245 (choir)
- scenario: Scrub forward to 50 ms before a syllable and resume → the scrub's final sync offers the syllable within the 150 ms lookahead while playing is false. The callback schedules nothing, but the booker advances its cursor, so the resumed performance skips that syllable.
- evidence: read
- severity: medium
- size: design
- cause: muted booking still advances the lookahead cursor
- confidence: sure

## Cutting a line does not stop its held syllable
- where: site/src/explainers/score/sing.ts:246 (choir)
- scenario: Set the cut just after the start of line 2's first syllable → the line begins its 120 ms fade, but the already started audio voice runs its original note duration and release. The booker only retracts future bookings, and the attachment has no path to stop started notes when their source voice fades.
- evidence: read
- severity: medium
- size: design
- cause: started audio is detached from the source voice lifetime
- confidence: sure

## The chord under a cut line continues into its answer and later lines
- where: site/src/explainers/score/song.ts:265 (voices)
- scenario: With Chords enabled, cut line 2 shortly after it starts → the answer and its chords advance, but the old tonic chord keeps its original eight-beat duration because only its start follows line 2. Both harmonies sound at once, and the stage keeps showing the old chord line first while both chord voices are live.
- evidence: read
- severity: medium
- fix: site/src/explainers/Score.tsx
- size: design
- cause: accompaniment shares the lead start but has an independent end
- confidence: sure

## The stage clips lyrics on narrow screens
- where: site/src/explainers/score/stage.ts:72 (stage)
- scenario: View the score on a narrow phone while the last lead line is shown → the renderer lays out “And I'll throw food in- to your trash pit.” at a fixed 22 px starting 84 px inside the stage and never uses the available width. The last words and the ball traveling to them go off the canvas.
- evidence: read
- severity: medium
- size: function
- cause: fixed-width text layout ignores stage width
- confidence: sure

## The A chorus sings a fourth where the score specifies a third
- where: site/src/explainers/score/song.ts:67 (A_FA_LA)
- scenario: Play the seventh syllable of either of the first two choruses in D major → the melody is D and the harmony is G, although the score specifies thirds above the tune and the expected harmony is F♯.
- evidence: read
- severity: low
- size: line
- cause: wrong harmony scale step
- confidence: sure

## Files read
site/src/explainers/score/sing.ts
site/src/explainers/score/song.ts
site/src/explainers/score/stage.ts
<!-- done: 11 findings, files read: 3 -->
