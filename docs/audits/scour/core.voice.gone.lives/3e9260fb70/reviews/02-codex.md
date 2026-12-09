## An idle patch keeps dropped subjects after their history expires
- where: src/engine/voice/gone/lives.ts:118 (expireReleased)
- scenario: Keep a reusable spring patch in application state, cue it with in-memory history, probe and drop an object subject, then end the last voice before the drop leaves the history window. Continue syncing without re-cueing the patch. Sync expires releases only for playing patches, and there is no pageVoice flush without a store, so the caller-held patch keeps the dropped object and its motion run indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/voice/gone/gone.ts
- size: design
- cause: release expiry follows playback membership
- confidence: sure

## A voice sharing a motion patch can page another voice's run
- where: src/engine/voice/gone/revive.ts:153 (archiveRuns)
- scenario: Cue a described spring as A, then cue the same patch as B while A still plays. End A while B remains live, then drop and re-probe the shared subject in B so the patch's from callback gives it a different start. When A ages out, packVoice falls back to the current shared patch because archiveRuns searched only gone and retired at B's cue. Prepare and seek into A, with revive rebuilding a fresh spring for A. The run packed from B replaces A's original run and B's intervening release is filed under B, so A cannot restore its earlier state.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/fade.ts, src/engine/voice/gone/lives.ts
- size: design
- cause: motion history is scoped to ownership only after retirement
- confidence: sure

## Pruning leaves an unbounded chain of previous versions on a live stretch
- where: src/engine/voice/gone/lives.ts:399 (prune)
- scenario: On a long-lived tween with a short in-memory history window, commit a set at voice time 100. Keep probing after 100 and issue corrections with set at voice time 80 on successive frames. Each correction rebuilds the stretch at 100 with a prior link to its previous version. Once the horizon passes 100, prune drops the earlier stretches but never trims the latest stretch's prior links. The live run keeps one more version per correction even after the frames that could use it expire.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/chain.ts, src/values/motion/motions.ts
- size: function
- cause: expiry visits top-level stretches only
- confidence: sure

## Files read

src/engine/voice/gone/lives.ts
src/engine/voice/gone/revive.ts

<!-- done: 3 findings, files read: 2 -->
