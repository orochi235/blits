## A reverse sync can overwrite the position chosen by its onSeek listener
- where: src/engine/time/transport/drive.ts:52 (driven)
- scenario: Sync a taped mix at 0, set rate to 0.5, and cue a voice pinned to host time 1000. Sync at 280 and 320 to record mix times 140 and 160. Set rate to -0.01 and sync at 1320 to reach mix time 150. In its onSeek listener, unsubscribe, set rate to 0 and seek to the saved frame at 140. That frame restores the voice as pending, and the same held drive has already reached host time 1000. The outer sync calls land at 150 and overwrites the listener's position. The start should land at 140.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: stale seek target used after listener dispatch
- confidence: sure

## Resuming forward sync records a synthetic jump in jump-seek mode
- where: src/engine/time/transport/drive.ts:44 (driven)
- scenario: On a taped mix configured with seek: 'jump', sync at 0 and 100, set rate to -1, and sync at 120 to reach 80. Set rate to 1 and sync at 150 to advance to 110. With no calls ahead, seekTo treats the drive's internal seek as a host jump, adds a held step and records a jump on the tape. Regular forward playback should land at 110 without creating a host seek entry that later playback will replay.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: an internal drive advance takes the public seek jump path
- confidence: sure

## A seek to a frame before a mix joined can report it present at the same host time
- where: src/engine/time/transport/joined.ts:36 (joinedHere)
- scenario: Sync a taped shared transport at 0 and 20 and save the frame at 20. Sync again at 20 while running at rate 1, then join an empty mix before making any recorded calls. Seek to the saved frame. The tape cursor and host time match those at the join, so has(newMix) returns true even though the requested frame predates the join.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: join position lacks frame identity
- confidence: sure

## Choosing a saved branch cannot restore a mix detached when that branch was replaced
- where: src/engine/time/transport/joined.ts:67 (dropReplaced)
- scenario: Follow has.test.ts by joining a mix on the future, seeking back before it joined, and making a host call that creates another branch. Pick the original saved future with tape.switchBranch and play it. dropReplaced detached the joined mix and deleted its join metadata, with no restorable membership record. Its recorded cue cannot put it back on the transport as replay of the saved future requires.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/time/transport/transport.ts
- size: design
- cause: branch replacement treated as permanent branch eviction
- confidence: sure

## Files read

src/engine/time/transport/drive-host.ts
src/engine/time/transport/drive.ts
src/engine/time/transport/joined.ts
src/engine/time/transport/stamps.ts

<!-- done: 4 findings, files read: 4 -->
