## The census treats the paused replay cursor as disposable between calls
- where: src/engine/history/census.ts:464 (transportFields)
- scenario: A projection of a paused mix stops after early calls and before late calls in a recorded frame. Clearing the cursor as allowed for scratch fields makes the next replay treat the late calls as the start of a new frame, so it can begin the same recorded frame again. The continuation needs the saved sequence. The census also calls the projection copy blank, although restage carries the cursor into the next transport.
- evidence: read
- severity: medium
- fix: test/engine/history/census.test.ts
- size: design
- cause: a replay continuation is classified as call-local scratch
- confidence: sure

## The census marks a publicly readable lane decision stale
- where: src/engine/history/census.ts:72 (voiceFields)
- scenario: Seek back and call describe before lanes decide again. The census comment explicitly says describe continues to report the last decision, and src/engine/mix/describe.ts reads laneDecision. Clearing it after the seek as allowed by stale removes that decision from the description. The classification and the stale-field check should account for that observable value.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: line
- cause: a diagnostic read is omitted from the stale-field contract
- confidence: sure

## The census promises a separate places index for read-ahead copies that share it
- where: src/engine/history/census.ts:311 (mixFields)
- scenario: Make a read-ahead copy of a mix with a places index. standIn assigns the live places object directly to the copy, as the census comment says, but the copy entry says own. A read back can take a separate index, so one unconditional copy entry describes the two paths differently from what they do.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: design
- cause: a single copy classification covers two ownership modes
- confidence: sure

## The census treats a time-dependent keep transition as host state
- where: src/engine/history/census.ts:91 (voiceFields)
- scenario: Play a fading voice whose patch or weight starts calling setting.keep after the fade begins, then seek to before that first call and probe. The voice still takes the stateful path and can count the fade from its last rebuilding seek instead of its start. The census acknowledges this defect, and the expected-failure test in seek.test.ts documents the replay. Keeping must reflect the read time and become true again when replay crosses the transition, even if no probe runs there.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/history/seek/seek.ts, src/engine/history/tape/copy.ts, test/engine/history/seek/seek.test.ts
- size: design
- cause: a replay-sensitive transition is stored as a persistent boolean
- confidence: sure

## Files read

src/engine/history/census.ts

<!-- done: 4 findings, files read: 1 -->
