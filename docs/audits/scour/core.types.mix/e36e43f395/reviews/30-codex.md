## Closing a GPU mix ends GPU folding despite the documented continuation
- where: src/types/mix.ts:719 (Mix.close)
- scenario: Create a mix with the public GPU engine, register subjects, and read a channel buffer. Close the mix to remove its debug entry, sync again, and read the same GPU channel. The close contract says the mix still plays if synced, but unregister calls the GPU close hook, permanently shutting down the side and leaving channel reads null. The contract should tell the caller that only CPU playback remains after close.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: close documentation omits GPU teardown
- confidence: sure

## A named column excluded by pull can still reach it through a variable
- where: src/types/mix.ts:224 (Columns)
- scenario: Use a pose with numeric x and nullable y, and pass a reusable buffer object `const into = { x: new Float64Array(1), y: new Float64Array(1) }` to `mix.pull(['item'], into)`. The object typechecks because x matches and the mapped type erases y. The runtime enumerates both keys, and the general path throws on y when the pose holds null. A buffer for a known excluded channel should be rejected at the call.
- evidence: read
- severity: medium
- fix: test/strict-types.test.ts
- size: design
- cause: excluded channel keys disappear under structural assignment
- confidence: sure

## A typed optional subject can silently turn a global touch into a no-op
- where: src/types/mix.ts:743 (Mix.touch)
- scenario: A driver for a `Mix<string, Pose>` wraps table updates in `refresh(subject?: string) { mix.touch(subject); }` so an omitted subject can refresh every cached pose. `refresh()` passes one explicit undefined argument, which typechecks and invalidates only the undefined subject, leaving existing string subjects' cached deltas stale. The signature should distinguish no arguments from one actual subject. Explicit undefined can still select that subject on a mix whose subject type includes it, as the touch tests exercise.
- evidence: read
- severity: medium
- fix: test/strict-types.test.ts
- size: design
- cause: optional parameter conflates omission with a subject value
- confidence: sure

## The around contract incorrectly bounds the first blend alternative
- where: src/types/mix.ts:779 (Mix.around)
- scenario: Blend two constant patches with deltas 4 and 9 using `mix.around({ x: 0, r: 2 })`, then probe a subject at x = 3. The result is 4, as the existing around test requires, because selector zero chooses the first patch. The around contract says the ball bounds any voice it weighs, so it gives callers the wrong expectation that the outside subject will get no contribution.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: automatic bound documentation omits the blend exception
- confidence: sure

## The current-time projection docs incorrectly defer same-frame host changes
- where: src/types/mix.ts:488 (Mix.project)
- scenario: Sync a mix with a sum channel and a contributing voice, then set `mix.gain = 0` and call `mix.project(mix.now).probe(subject)` before syncing again. The projection uses zero gain immediately because the projection copy takes the live gain. The claim that host changes since the last sync land at the next sync conflicts with both this behavior and the next-read guarantee on `Mix.gain`.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: current projection docs overstate next-frame deferral
- confidence: sure

## Files read

src/types/mix.ts

<!-- done: 5 findings, files read: 1 -->
