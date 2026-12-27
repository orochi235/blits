## A refit forgets a pending seek on a child it previously skipped
- where: src/engine/time/span-plan.ts:61 (initialElapsed)
- scenario: Give a child an earliest start of 100 ms and use a custom fit that skips it when it is alone, then plays it when another child joins. While the skipped child is still pending, seek its handle to 40 ms, then cue the sibling. The refit uses the original cue's seek or zero when it unskips the first child, so the child starts at the wrong position and the remaining claim uses the wrong length.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: function
- cause: skipped position and authored pending seek are conflated
- confidence: likely

## An empty span's budget interrupts its explicit fade
- where: src/engine/time/spans.ts:321 (lapse)
- scenario: Sync at 0, create an empty span with a 100 ms budget, then call its handle's fade with `over: 500`. At sync 100 the span is still fading and has no playing children. The budget sweep retires it at 100, so its handle and end mark say it left 400 ms before the requested fade end.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: line
- cause: budget lapse accepts a span already fading
- confidence: sure

## A parent queue starts its next child while a nested span still waits on an anchor
- where: src/engine/time/span-plan.ts:83 (remaining)
- scenario: In an unbudgeted queue, put a nested span with a 100 ms budget before a patch voice. Inside the nested span cue a child whose earliest anchor awaits a score mark that has not been cued. The nested span stays alive past 100 ms by the unresolved-anchor rule, but the next child in the parent starts at 100 ms. The parent queue should wait for the nested span to end.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts
- size: design
- cause: a nested span's nominal budget is used as its end even while it must wait
- confidence: sure

## Removing a waiting child can report a child end at the current time
- where: src/engine/time/spans.ts:187 (fit)
- scenario: In a 1,000 ms span let a 100 ms child end, leaving a second child with earliest 800 ms pending. At 300 ms fade the pending child out immediately. The span's result now says its children end at 300 ms, even though the only child that played ended at 100 ms and the removed child never started.
- evidence: read
- severity: low
- fix: src/engine/time/spans.ts
- size: function
- cause: empty remaining layout is treated as ending at the refit time
- confidence: likely

## A queue starts the next child at the old end after discovering a later stagger
- where: src/engine/time/spans.ts:116 (fit)
- scenario: Cue a 100 ms patch with an unnamed subject stagger of 50 ms, then cue its successor in the default queue. After the initial fit, probe the first subject at 25 ms. The predecessor's end moves to 150 ms, but the successor is still scheduled at 100 ms. At sync 100 the predecessor is not ending, so the turn loop starts the successor and both play. A queue should place the successor after the predecessor's updated end.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: design
- cause: newly discovered stagger updates the voice's end without invalidating its span layout
- confidence: sure

## Files read

src/engine/time/span-plan.ts
src/engine/time/span-staggers.ts
src/engine/time/spans.ts

<!-- done: 5 findings, files read: 3 -->
