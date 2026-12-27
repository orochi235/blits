## An ahead read can take a pending retarget's base after it starts
- where: src/engine/history/tape/ahead.ts:55 (playAhead)
- scenario: After syncing at 0 without probing the subject, cue an ordinary patch that writes a rising value and a keys voice on the same channel with `from: 'current'` and `start: 200`. Give the keys voice a 100 ms duration and project to 250. The pending retarget makes 200 a known stop, but after the move it is live and neither voice carries according to the check. The stop is discarded. With no earlier pose for the subject, the base is taken from the rising patch at 250. Syncing and probing at 200 before playing to 250 takes the base at 200.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the staging check loses newly started retargets
- confidence: sure

## A resting fade cannot settle at an announced stop the projection reads
- where: src/engine/history/tape/ahead.ts:69 (playAhead)
- scenario: Fade a voice at rest whose contribution is nonzero at 0, equals channel rest at 100, and is nonzero again at 150. Keep a second voice with a step or weight signal active so an announcement at 100 is read as a projected stop. Projecting to 150 reads the 100 stop with `stop` set because there is no taped read there, so the fade does not settle and the voice contributes again at 150. Syncing and probing at those same times takes the subject out at 100.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synthetic event reads take the taped non-frame path
- confidence: sure

## Timing skips placement on a held drive even when its next sync lands anchors
- where: src/engine/history/tape/placed.ts:26 (asPlaced)
- scenario: On an active mix with a tape, sync to 100, set the mix rate to -1 and then to 0 before syncing again, and cue a voice waiting for a named announcement. Announce the mark at the current time and touch the mix to request a frame. Timing still reports the voice waiting because the held-drive shortcut returns its unresolved live placement. The next sync lands the stirred mix at the same mix time and resolves the anchor, which is the placement timing promises to report.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a stationary drive is treated as skipping the frame
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts

<!-- done: 3 findings, files read: 4 -->
