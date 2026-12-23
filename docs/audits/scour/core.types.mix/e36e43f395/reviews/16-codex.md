## A mix can promise a concrete callback host without receiving one
- where: src/types/mix.ts:42 (MixOptions.host)
- scenario: Create `mix<void, { x: number }, { gain: number }>(kit({ x: sum() }))` and cue a patch that returns `{ x: setting.host.gain }`, as the callback in test/input-contract.test.ts does with a supplied host. Omitting the options also typechecks, but the callback gets undefined and throws on its first sample. A mix that promises this host type should require the host when constructed.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/lean.ts
- size: design
- cause: optional constructor host paired with required callback host
- confidence: sure

## A blend selector can run twice for one subject in one frame
- where: src/types/mix.ts:242 (Mix.blend)
- scenario: Use `level(0)` as the selector of a two-member blend, probe a subject, call `level.set(1)` from an input handler, then probe that subject again before syncing. The changed level invalidates the selector cache and the second probe runs it again. The once-per-frame contract gives callers the wrong expectation about when selector reads and state effects occur. Document selector invalidation on a reported input change.
- evidence: read
- severity: low
- fix: src/types/mix.ts
- size: line
- cause: selector cache keyed by both frame and input revision
- confidence: sure

## A transport projection offers a pose for a mix before it joined
- where: src/types/transport.ts:122 (Transport.project)
- scenario: On a transport with a tape, sync and save its frame, add a second mix, and sync again. Project the saved frame and call `.of(secondMix).probe(subject)`. The projection copies every current member and can return the second mix's rest pose even though seeking to that frame makes `transport.has(secondMix)` false. The historical projection should exclude a mix that had yet to join, just as it excludes a mix absent after a historical drop.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, src/engine/time/transport/joined.ts
- size: function
- cause: projection roster starts from current membership without checking join history
- confidence: sure

## Files read

src/types/mix.ts
src/types/transport.ts

<!-- done: 3 findings, files read: 2 -->
