## A cut can start a fresh syllable after the line starts fading
- where: site/src/explainers/score/sing.ts:123 (choir)
- scenario: At the default 160 BPM and zero lag, set Cut line 2 at to 8650 ms and play with sound. The out mark occurs at mix time about 8667 ms and stops the voices already sounding. The next syllable starts at 8722.5 ms, before the fade ends about 8787 ms, so the booker still delivers its hit. The hit path starts a fresh note and the out handler has already run, so that note can keep sounding past the cut and into the answer. The cut should let existing notes fade without starting another syllable.
- evidence: read
- severity: medium
- size: function
- cause: out handling only stops the notes present at the cut
- confidence: sure

## Pause and scrub leave the previous position's echo and reverb audible
- where: site/src/explainers/score/sing.ts:106 (choir)
- scenario: With Sound enabled, pause or drag the timeline just after a chorus note. The player calls moving(false), which cancels bookings and fades source voices, but leaves the choir bus open. The delay can still emit a repeat from the old position 420 ms after the note and the reverb can keep ringing while the stage is paused or scrubbed elsewhere. The audible output should settle with the transport.
- evidence: read
- severity: medium
- size: function
- cause: hush stops source voices upstream of effects that retain audio
- confidence: sure

## Cuts before line 2 starts leave the transport running long after the song ends
- where: site/src/explainers/score/song.ts:262 (songMs)
- scenario: At 160 BPM and zero lag, select a 6000 ms cut. The cut event fades the still-pending line 2, placing its end at about 6137 ms instead of the natural 11280 ms. The subsequent lines follow that earlier end. songMs treats the cut as saving zero because it falls before line 2's start at 8160 ms, leaving over five extra seconds after the planned tail before the transport stops or turns around.
- evidence: read
- severity: medium
- size: function
- cause: duration calculation excludes the pending-voice fade path
- confidence: sure

## The stage hides the new chorus when an early cut makes two answers overlap
- where: site/src/explainers/score/stage.ts:41 (lineOf)
- scenario: At 160 BPM and zero lag, cut line 2 at 6000 ms. Fa-la 2 follows the cut's end at about 6137 ms while fa-la 1 continues until 8160 ms. The chorus row chooses the first live handle in score order and hides the newly starting answer and its bouncing ball for about two seconds, even while it sings. The backing-chord row can hide the newly starting chord line for the same reason.
- evidence: read
- severity: medium
- size: function
- cause: score-order first match assumes at most one active line per part
- confidence: sure

## Files read

site/src/explainers/score/sing.ts
site/src/explainers/score/song.ts
site/src/explainers/score/stage.ts

<!-- done: 4 findings, files read: 3 -->
