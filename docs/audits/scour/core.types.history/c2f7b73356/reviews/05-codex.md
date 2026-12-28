## The transport catch-up option recommends a setting that throws without history
- where: src/types/transport.ts:30 (TransportOptions.catchUp)
- scenario: A host follows the advice for reading mixes it did not make and creates `transport({ catchUp: 'frames' })` with no registry history configured. The constructor throws before any mix can join because `checkedCatchUp` requires transport history for this mode. The option's instructions should give that prerequisite so the host can construct the clock successfully.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: setup instructions omit required history
- confidence: sure

## An unreached subject gets the timing of the subjects the caller excluded
- where: src/types/timing.ts:73 (Timing.plays)
- scenario: Cue a 100 ms voice naming subject 1 and ask `timing(handle, { subjects: [0] })`. Nothing reaches subject 0, so the result has `state: 'never'` and no subject timings. Yet `work` calls `take(voice.soonest, voice.latest)` for the empty match and reports the voice's full pass in `plays`. The documented first and last subjects asked about do not play that interval, so the result should contain no nonempty span for them.
- evidence: read
- severity: medium
- fix: src/engine/marks/timing.ts
- size: function
- cause: empty subject match falls back to the whole voice
- confidence: sure

## A watched Date subclass is typed as retaining methods the snapshot loses
- where: src/types/watch.ts:268 (Cloned)
- scenario: Use a Date subclass with a method such as `formatLocal()` as the value of a watched `last()` channel. The snapshot holds a plain Date after cloning, but `Cloned<T>` returns the exact input subtype for Dates, so a debugger can call `frame.probed[0]?.pose.date.formatLocal()` and get a TypeError. The snapshot type should expose the Date methods the copy preserves.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: built-in branch preserves subclass type
- confidence: sure

## A zero-length step is reported possible before the documented first sync
- where: src/types/watch.ts:341 (Hold.canStep)
- scenario: Take a hold as soon as a mix appears in the registry and ask `canStep(0)`, for example when a step target and current position coincide. The contract says the result is false before the first sync, but `stuck(0)` succeeds before checking the clock and `step(0)` is already a supported no-op even before sync. Document the zero-length exception so the caller can distinguish it from an available advancing step.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: documented first-sync rule omits zero-length steps
- confidence: sure

## A registry history store shares record keys across independent clocks
- where: src/types/watch.ts:18 (Registry.history)
- scenario: A debugger sets `watched().history` to options with a store, then a page makes two standalone unnamed mixes. The registry passes the same store to each. Their first voice and frame numbers can match, and both use the empty mix name. A store following `HistoryStore.page` then replaces one mix's record with the other's at the same key. Even naming both mixes leaves the transport's own frame and pace records in the shared empty-name namespace. Preparing either mix may restore the wrong clock or voice history. Each independent clock needs its own store namespace.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/mix/debug/watch.ts, src/engine/history/paging.ts
- size: design
- cause: a registry default reuses a store whose keys are scoped only within one clock
- confidence: sure

## Files read

src/types/history.ts
src/types/timing.ts
src/types/transport.ts
src/types/watch.ts

<!-- done: 5 findings, files read: 4 -->
