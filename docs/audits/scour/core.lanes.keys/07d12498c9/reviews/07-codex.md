## Packed key rows ease through exact interior stops
- where: src/engine/lanes/keys/keyrows.ts:200 (KeyRows.search)
- scenario: Cue one numeric keys voice per subject and pull all subjects until the crowd is busy. Give the voices keys at 0, 0.5 and 1 with values 0, 10 and 20 and put `ease: { linear: [0, 0.5] }` on the middle key. At phase 0.5 the packed row yields 5. The ordinary reader returns the middle key's value of 10 directly.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing exact-stop branch after locating an interior stop
- confidence: sure

## Packed crowd rows reuse custom easing results across different signal reads
- where: src/engine/lanes/keys/keyrows.ts:147 (KeyRows.fold)
- scenario: Cue the same numeric keys patch separately on subjects A and B, and pull both until the crowd is busy. The patch runs from 0 to 100 with a shared ease `u => u ** exponent`. Each voice's weight signal sets the host's exponent from its subject and returns 1. At phase 0.5, A uses exponent 1 and B uses exponent 2. The crowd calls both weight signals but returns 50 for both rows because their phase and timing ID match. The general fold reads the ease after each signal and returns 50 for A and 25 for B.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: easing function identity used as a cache key for its result
- confidence: sure

## A failed keys easing advances the lane signal's sample time
- where: src/engine/lanes/keys/fill.ts:227 (signalled)
- scenario: Pull a signal-weighted numeric keys voice on several subjects until its lane is busy. Let the 10 ms pull succeed, then let the easing throw once on the first subject at 20 ms. Catch the error and pull again at 30 ms. For that subject the signal sees a 10 ms gap because `signalled` stamped the sample before the easing ran. The general path stamps after the keys read succeeds and gives the signal a 20 ms gap. A signal using `dt / 100` gives different output after recovery.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts
- size: function
- cause: sample timestamp committed before keys evaluation succeeds
- confidence: sure

## A throwing lane patch can leave one subject's kept state shared with others
- where: src/engine/lanes/keys/fill.ts:549 (call)
- scenario: Cue a function patch with numeric writes over every subject, with no history or declared state. Pull A and B for the first few frames so the patch is on a busy lane and still shares a record. On the next frame have A's patch call `setting.keep(key, () => ({ id: subject.id }))` and then throw once. Catch the error and pull again. The keep entry survives, but the throw skipped `host.kept`, so the voice still shares A's record. The retry finds the existing entry without incrementing the keep counter, and B reads A's ID from it instead of initializing its own state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared-record promotion only runs after a successful patch call
- confidence: sure

## Files read

src/engine/lanes/keys/fill.ts
src/engine/lanes/keys/keyfill.ts
src/engine/lanes/keys/keyrows.ts
src/engine/lanes/keys/moved.ts

<!-- done: 4 findings, files read: 4 -->
