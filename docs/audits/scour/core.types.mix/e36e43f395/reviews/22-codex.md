## Mix.arc tells callers that fading always skips the exit
- where: src/types/mix.ts:312 (Mix.arc)
- scenario: Cue an arc with a 100 ms active part, a 100 ms exit and a 40 ms blend. Call `fade({ over: 25 })` at 90 ms. The exit is already blending in and keeps supplying the fading pose. `Mix.arc` says fade takes it out with no exit, and `ArcSpec.exit` describes the exit as starting at `out` even though it can already be showing before that mark.
- evidence: read
- severity: low
- fix: src/types/arc.ts
- size: line
- cause: unconditional fade description
- confidence: sure

## Arc parts accept narrow patches paired with unrelated subjects
- where: src/types/arc.ts:23 (ArcVoice)
- scenario: In the documented mixed-subject arc use, take a mix of cards and buttons, and a card-only patch whose `at` reads `card.title.length`. A part `{ patch: cardPatch, subjects: [button] }` typechecks via the `Limited` branch, since its patch uses bivariant methods and the subject list is typed independently. `cueArc` forwards the list and probing the button can throw. The part needs to require subjects compatible with its patch, as a narrowed `cue` does.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/types/mix.ts
- size: design
- cause: independent types for a narrowed patch and its subject list
- confidence: sure

## Arc parts expose a paging descriptor they can never use
- where: src/types/arc.ts:31 (ArcFields)
- scenario: Reuse a normal voice spec with `as` for the exit of an arc in a mix with a history store and `revive`. The part type accepts the descriptor and cue forwards it, but every arc part has an owner and `pageable` requires `voice.owner === null`, so the exit stays in memory through the history window. The arc part type should refuse the descriptor, as the blend spec does.
- evidence: read
- severity: low
- fix: src/engine/marks/arc-cue.ts
- size: design
- cause: arc part inherits the standalone paging option
- confidence: sure

## Blend cue loses member error details when a named subject’s stagger throws
- where: src/types/mix.ts:251 (Mix.blend)
- scenario: Cue a two-member blend with a named subject and a `stagger` callback that throws when the subject’s layout is unavailable. Both members pass the initial checks. `cueBlend` then calls `namedOf` outside the per-member catch, so the host gets the original error with no `member` index or `cause` wrapper, even though the public method promises both for a rejected member.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts, src/engine/voice/cue.ts
- size: function
- cause: named-subject preparation runs outside the member error wrapper
- confidence: sure

## Mix.trace describes interval sampling for traces that emit grid steps
- where: src/types/mix.ts:470 (Mix.trace)
- scenario: With a mix grid of 100 ms, trace a changing numeric channel from 0 to 250 without a trace grid. The declaration describes patch breakpoints or sampling at `TraceOptions.grid`, but `traceMix` takes the fully gridded branch and emits jumps at mix-cell boundaries. A host following the method description gets a different set of times and must handle repeated timestamps at jumps.
- evidence: read
- severity: low
- size: line
- cause: sampling summary omits the fully gridded trace branch
- confidence: sure

## Files read
src/types/arc.ts
src/types/mix.ts

<!-- done: 5 findings, files read: 2 -->
