## A replacing cue can retire a span child before a throwing fit refuses the cue
- where: src/engine/voice/cue.ts:217 (take)
- scenario: Put a tagged, named voice and a second child under a forward-running span with a custom fit. After syncing, cue a top-level spring that replaces the tagged voice's only subject. Have the fit throw when asked to lay out the surviving child alone. The top-level cue has no anchor or fitted owner, so it skips rehearsal. Its live join applies the velocity loan and retires the donor, which invokes the span fit after marking the donor done and orphaning it. The cue throws before the incoming spring joins, with the donor already removed. The fit should be asked before either change.
- evidence: read
- severity: medium
- fix: src/engine/voice/replaces.ts
- size: function
- cause: rehearsal eligibility omits refits triggered by donor retirement
- confidence: sure

## Tape replay presents a together-span fit with a partial blend
- where: src/engine/voice/cue.ts:364 (recordCue)
- scenario: Use the two-member blend under an order-together span from test/callbacks.test.ts:375, with a fit callback that rejects a one-child layout for this blend. The live cue succeeds because the callback receives both children together. After seeking to before the blend and playing across its cue, the first member's tape operation immediately refits with one child. The replay can throw on a layout the original cue never presented to the callback.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: one tape operation and refit per blend member
- confidence: sure

## A sampled setting breaks aliases between kept entries
- where: src/engine/voice/sample-setting.ts:39 (keepAside)
- scenario: A function patch with a velocity callback keeps an object under one owner and keeps an index containing that same object under a second owner. After a frame meets the subject, the callback can read the object through both entries and compare them to choose a rate. A handle velocity read or replacement samples through keepAside, which clones each entry independently, so the two paths now refer to distinct objects and the callback returns a different rate. A detached copy of the kept state should preserve the shared reference.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: separate clone identity maps for each keep entry
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/replaces.ts
src/engine/voice/sample-setting.ts
src/engine/voice/writes.ts

<!-- done: 3 findings, files read: 4 -->
