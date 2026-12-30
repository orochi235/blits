## Scrubbing through a reel boundary can rewrite the history being scrubbed
- where: apps/stress/src/scenarios/timeline/script.ts:111 (act)
- scenario: Play backward until a frame lands just below 400 ms on the reel. On the following playback frame the head guard turns it forward, which leaves a recorded frame below 400 ms with a negative rate. Later, scrub backward through that recorded frame. The next scrub frame sees the restored negative rate and writes `reel.rate = 1` before seeking again. This voice control branches the tape and discards the recorded future while the editor is still scrubbing. Scrub frames should seek through the existing tape, with automatic reel turns and wraps reserved for playback.
- evidence: read
- severity: medium
- fix: apps/stress/test/timeline.test.ts
- size: function
- cause: playback boundary controls run during mix scrubs
- confidence: sure

## A debugger seek can be counted as a new reversal
- where: apps/stress/src/scenarios/timeline/script.ts:129 (played)
- scenario: Record a stretch running backward well above the 400 ms head guard, then turn forward. Between scenario steps, seek the mix back into that reverse stretch using the debugger. On the next ordinary frame, `played` compares the restored negative reel rate to the cached positive rate from before the seek and increments `reversals`, although the reel stayed negative throughout that frame. Script-owned seeks update the comparison baseline, so the same restoration through the editor counts no reversal.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/timeline/scenario.ts, apps/stress/test/timeline.test.ts
- size: function
- cause: reversal baseline survives seeks made outside the editor
- confidence: sure

## Files read

apps/stress/src/scenarios/timeline/build.ts
apps/stress/src/scenarios/timeline/scenario.ts
apps/stress/src/scenarios/timeline/script.ts
apps/stress/src/scenarios/timeline/view.ts
<!-- done: 2 findings, files read: 4 -->
