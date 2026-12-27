## A read-ahead stop suppresses fade-at-rest on later projected frames
- where: src/engine/history/tape/ahead.ts:69 (playAhead)
- scenario: Cue a voice with weight `() => 1` and a patch that returns additive x = 1 except at timestamp 100, where it returns x = 0. Probe one subject at 0, fade the voice with `{ at: 'rest' }`, and announce marks at 50 and 100. Live syncs and probes at 50, 100 and 150 settle the subject at 100 and give x = 0 at 150. Projecting to 150 stops at both marks, but the continuation made at 50 has `stop = true` because there is no taped read, and moving it to 100 never clears that flag. The probe at 100 skips settling the subject and the projection lets the patch contribute x = 1 again at 150.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame-read suppression persists across a move
- confidence: sure

## A pending anchor switches targets when read ahead drops the earliest match
- where: src/engine/history/tape/copy.ts:49 (copyAhead)
- scenario: Keep history and cue two voices tagged `lead`, one starting at 0 and ending at 50 and the other starting at 200 and remaining active past 700. Cue a follower whose start is 500 ms after the earliest `start` among voices tagged `lead`. After syncing to 100, the first lead is in `gone`. Live placement still matches it and the follower contributes at 600. The ahead copy omits that lead, so placement picks the second lead and postpones the follower to 700. A lone vanished match can fall back to the previous answer, as in the earlier ruling. Here the surviving match supplies a new answer and replaces the cached one.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ahead copies omit departed candidates from multi-match anchors
- confidence: sure

## Several read-ahead stops in one grid cell run a stateful sampler several times
- where: src/engine/history/tape/ahead.ts:177 (playTo)
- scenario: Use a 100 ms grid and a patch whose sampler returns an incrementing counter from `setting.keep` as x. At 100, probe the subject to get x = 1, then announce marks for 110 and 120. Live syncs and probes at 110 and 120 reuse the sample at 100, and the probe at 200 gives x = 2. A projection from 100 to 200 treats both marks as fresh moves and stages, even though both sample at 100. The staged record copies clear the cached delta and run the sampler again at each mark. The projection carries those extra increments into the sample at 200.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: function
- cause: mark stops bypass the sampled-frame advance check
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts

<!-- done: 3 findings, files read: 4 -->
