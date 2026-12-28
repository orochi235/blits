## The drawn cut and the scheduled score use different cut times
- where: site/src/explainers/score/cut.ts:14 (cutEvents)
- scenario: Play with the 9000 ms cut while a dropped animation frame carries the mix from 8980 to 9070 ms. The after-sync callback fades at the time the mix reached, while the score has already excluded syllables and reserved its tail as though the cut happened at 9000 ms. The answer therefore starts late and the reserved tail is shortened. The actual stop, hit cutoff, and duration should use the same mix time.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts, site/src/explainers/kit/player.ts
- size: design
- cause: frame-quantized plan applied by a post-sync callback
- confidence: sure

## A delayed frame after a cut can leave the cut note sounding
- where: site/src/explainers/score/sing.ts:126 (choir)
- scenario: Cut line 2 while its backing chord is sounding, then leave a 50 ms gap before the next sync. The cut callback runs after the preceding sync, so the booker first sees the newly issued out mark 50 ms late. The 30 ms limit skips the mark, and the backing chord can continue into the answer for the remainder of its original hold. A late stop must still release the chord.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/cut.ts
- size: function
- cause: stop marks share the note-on lateness cutoff
- confidence: sure

## Audio releases depend on a separate browser timer
- where: site/src/explainers/score/sing.ts:92 (choir / stopAt)
- scenario: A natural out mark is booked ahead, then the main thread stalls over its scheduled time. The audio context continues progressing but the browser timer cannot issue the release until the thread returns. The release drifts from the mix's booked out mark, and the explainer uses a separate timing loop where CLAUDE.md requires timing through blits.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: timer-polled audio release
- confidence: sure

## The ball lands on an unsung word during a cut fade
- where: site/src/explainers/score/stage.ts:96 (stage)
- scenario: At the default tempo and lag, set a cut at 8700 ms. The second word of line 2 would begin at 8722.5 ms and is excluded from the voice. During the 120 ms fade, the first word's hop still reaches 1 and the stage draws its ball over the dark second word. The ball should stay over the sung portion of the line.
- evidence: read
- severity: low
- fix: site/src/explainers/score/song.ts
- size: function
- cause: ball target follows unfiltered lyric layout
- confidence: sure

## Files read

site/src/explainers/score/cut.ts
site/src/explainers/score/instrument.ts
site/src/explainers/score/sing.ts
site/src/explainers/score/song.ts
site/src/explainers/score/stage.ts
<!-- done: 4 findings, files read: 5 -->
