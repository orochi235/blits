## The census says ahead projections share the live grid sample cache
- where: src/engine/history/census.ts:387 (mixFields)
- scenario: Enable a sampling grid and probe the live mix so all three cache fields are populated, then project ahead. The projection constructs a fresh Mixer and computes its own rounded sample on demand. The census tells the copy checker to require the live cache values even when the copy has yet to sample or has sampled a different clock time.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cache fields declared shared despite per-mixer sampling
- confidence: sure

## The census treats the paused replay cursor as disposable between calls
- where: src/engine/history/census.ts:472 (transportFields)
- scenario: Project through a paused frame with an early and late tape call and a stop between them. Replay saves the frame sequence in pausedReplaySeq and returns. Restaging copies that cursor and the next replay reads it to resume in the same frame. Clearing the field as scratch makes replay enter the frame again instead of continuing it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: persistent replay continuation classified as scratch
- confidence: sure

## The census accepts a future keep decision during historical playback
- where: src/engine/history/census.ts:91 (voiceFields)
- scenario: Cue a voice with a fade-in and a weight that first calls setting.keep after the cue, then seek back to before that call. The census requires keeping to retain its later value, so the engine treats the historical voice as already keeping state and computes the fade from the rebuilding seek rather than its original start. The decision should become active when replay reaches the first keep, including when no probe occurs there.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/history/seek/seek.ts, src/engine/history/tape/copy.ts
- size: design
- cause: first keep stored as a host flag without historical timing
- confidence: sure

## The census says a read ahead starts without pending owner jumps
- where: src/engine/history/census.ts:262 (mixFields)
- scenario: Seek a voice that owns children forward, then project ahead before the next advance consumes the jump. The live mix has the owner in leapt and copyAhead puts the copied owner in a new set so its children can be advanced across the jump. The census requires the projection's set to equal a fresh mix's null value.
- evidence: read
- severity: low
- fix:
- size: line
- cause: copied owner-jump index classified as blank
- confidence: sure

## Files read

src/engine/history/census.ts

<!-- done: 4 findings, files read: 1 -->
