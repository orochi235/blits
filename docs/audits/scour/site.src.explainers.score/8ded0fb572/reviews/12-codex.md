## The score runs audio cuts on its own timer
- where: site/src/explainers/score/sing.ts:83 (choir / stopAt)
- scenario: Enable sound and set a cut on line 2. When the booker hands over the fade ahead of time, the explainer starts a setTimeout loop that reads the audio clock and decides when to stop the voices. CLAUDE.md requires the mix to keep the demo's time, including fades.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: host-side scheduling of the fade onset
- confidence: sure

## Live playback moves the cut to the frame that first sees it
- where: site/src/explainers/score/cut.ts:14 (cutEvents)
- scenario: Select a 9000 ms cut and play through a dropped frame at that point. The callback ignores the scheduled mix time passed by Player.due and calls fade() at the later current mix time. The lyrics and total duration still use the precomputed cut in voices() and songMs(), so the line stops getting syllables at the planned cut while its fade, the downstream entrances and the end of the song move later. The preview and live playback should use the same cut time.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/song.ts
- size: function
- cause: untimed fade issued from a sampled frame
- confidence: sure

## A slow frame after the cut can leave the backing chord sounding
- where: site/src/explainers/score/sing.ts:126 (choir)
- scenario: Enable sound and chords, set the cut early in line 2, and play with a frame interval above 30 ms around the cut. The already sounding organ chord has a full-line duration. cutEvents produces its early out mark after that frame's booking pass, and the next pass excludes marks over 30 ms old. The chord keeps playing under the early answer instead of stopping with line 2.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/cut.ts
- size: function
- cause: fade marks share the note onset lateness limit
- confidence: sure

## Files read
site/src/explainers/score/cut.ts
site/src/explainers/score/instrument.ts
site/src/explainers/score/sing.ts
site/src/explainers/score/song.ts
site/src/explainers/score/stage.ts

<!-- done: 3 findings, files read: 5 -->
