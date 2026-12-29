## Paused frames disappear before the history store can save them
- where: src/engine/history/frames.ts:51 (Frames.push)
- scenario: Give a mix a history store, set its rate to 0, and keep syncing long enough for at least 32 frames to age past the host-time window. The splice drops their frame numbers without exposing them to pageTransport, which only pages the outgoing mix-time prefix. Preparing and seeking to one of those frame numbers later fails even after playback moves beyond the pause and pages its remaining frames.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/paging.ts
- size: design
- cause: held-run eviction bypasses frame paging
- confidence: sure

## Controls written during sync can accumulate beyond the history window
- where: src/engine/history/history.ts:79 (noteControls)
- scenario: Pause a mix at time 0 with bounded history and a pending voice cued with `anchor: { in: 500 }` and `fade: { in: 200 }`. Let the host's `reduce` callback follow an accessibility toggle while syncs continue. Placement moves the start between 300 and 500 as the setting changes, recording controls from inside each affected sync. The `mix.moving` return bypasses all trimming, so those writes accumulate even after their frame numbers age out, unless some later write happens outside a move.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: no deferred sweep for controls recorded during moves
- confidence: sure

## A batch of syncs at one timestamp evicts recent numbered frames
- where: src/engine/history/frames.ts:55 (Frames.push)
- scenario: With positive history and no store, issue 33 syncs at the same timestamp, with a recorded host write between them as in the same-timestamp replay test in test/engine/history/tape/onseek.test.ts. Read the first sequence with project({ frame }). The same-host cap splices it out even though zero host and mix time have passed, so the read throws within the configured history window.
- evidence: read
- severity: low
- fix: src/types/history.ts
- size: design
- cause: same-timestamp count cap overrides time retention
- confidence: sure

## A late rest can hide a contribution from the frame's first read
- where: src/engine/history/history.ts:197 (restedBy)
- scenario: Fade a voice at rest, with a second subject keeping it active. On one frame, probe the first subject while its patch returns a non-rest value. Change the patch's live input, touch that subject, and probe again so its return value settles it. Advance to the next frame and restore the input to its first value. Project the numbered earlier frame. Its strict cut restores the same-frame rest from the second probe and skips the contribution, even though the first probe showed the non-rest value. Rest endings already honor the strict cut in restedIn.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/subject/subject.ts, src/engine/voice/fade.ts, src/engine/history/pack.ts
- size: design
- cause: rest starts lack a frame phase
- confidence: likely

## Files read
src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/sorted.ts

<!-- done: 4 findings, files read: 3 -->
