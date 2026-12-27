## Mix.arc says a fade skips the exit even after the exit starts
- where: src/types/mix.ts:312 (Mix.arc)
- scenario: Cue a 100 ms hold and 100 ms exit, sync to 150 ms, then fade over 100 ms. The exit supplies the fading pose until the arc ends at 200 ms. The Mix.arc reference says the fade takes the arc out with no exit, while ArcSpec.exit and the fade behavior decision describe the exit continuing.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unconditional description of skipping the exit
- confidence: sure

## ArcSpec.hold does not say that loop false prevents repetition
- where: src/types/arc.ts:77 (ArcSpec.hold)
- scenario: Set hold to 1000 and use a 100 ms active patch with loop: false. The patch plays one pass and holds its last frame. The reference says a numbered hold loops active unless loop says how many passes, obscuring that the boolean false is an explicit single pass and that only an omitted loop is overridden.
- evidence: read
- severity: low
- fix:
- size: line
- cause: omitted distinction between a default and explicit false
- confidence: sure

## A mix can promise callbacks a host while constructing without one
- where: src/types/mix.ts:42 (MixOptions.host)
- scenario: Construct mix<string, { x: number }, { gain: number }>(kit, { name: 'meter' }) and cue a function patch typed for that host whose at returns setting.host.gain, with writes declared and no reads list. Both calls typecheck. Cue passes the absent host into the patch's setting and the first active probe throws. The public types should require the promised host or expose its possible absence.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/lean.ts
- size: design
- cause: optional host input with a definite callback host type
- confidence: sure

## Mix.seek says every host call branches except rate and ramp, but grid also preserves the future
- where: src/types/mix.ts:508 (Mix.seek)
- scenario: With a tape, cue another voice at 300 ms, seek back to 100 ms, then write grid = 20. The recorded cue still plays as the clock crosses it. The seek documentation predicts a new branch, while Mix.grid and the behavior decision explicitly preserve the recorded future.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: grid write missing from the branch exceptions
- confidence: sure

## MixOptions.name omits the naming requirement for shared history stores
- where: src/types/mix.ts:140 (MixOptions.name)
- scenario: Create a transport with a history store, then construct a mix with { transport } or reuse the name of a dropped mix that can still be restored. Construction throws. The options describe name as a label for marks and errors, leaving out that the store requires it and that retained mix names remain reserved.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing documentation for the store's mix key
- confidence: sure

<!-- Review note: A broad search surfaced archived report excerpts after the first two findings were written and after the optional-host issue was identified independently from the types. Subsequent searches were restricted to source and tests. -->

## Files read

src/types/arc.ts
src/types/mix.ts

<!-- done: 5 findings, files read: 2 -->
