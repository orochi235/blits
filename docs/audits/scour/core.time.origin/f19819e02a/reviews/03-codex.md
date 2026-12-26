## A span fit advances a pending span before its anchored start
- where: src/engine/time/span-clock.ts:54 (readingAt)
- scenario: Anchor an owned span to a future mark on another voice while its owner is paused. The anchor records both the owner's stationary reading as the span's start and the future mix time as its start floor. Resume the owner before the mark, then cue a child into the still-pending span. The trial and actual fit treat the span as already advancing once its owner's reading exceeds the local start. They place the child from that fictitious elapsed time and can change how much of a fixed span budget it gets, even though the engine still bars the span from starting until the floor.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: line
- cause: pending start check ignores the absolute start floor
- confidence: likely

## Trimming misses child readings between two owner seeks in one frame
- where: src/engine/time/trim.ts:186 (legsOf)
- scenario: Hold an owner's clock at a fixed position, give its live child a faster rate there, then seek the owner forward and back at the same mix time using state keep. A child stagger threshold can be crossed on the first seek and fall ahead again on the second. The origin reader can inspect the individual seek orders, but the trim walk collapses the owner breaks to one mix time and checks only the readings before all writes and after all writes. If the child never advanced on that faster clock outside the transient seek, compaction can remove it as spare and lose the child's reading at the first seek.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: owner breaks lose write order at shared mix times
- confidence: likely

## Trimming counts a seek away from an exact endpoint as a new arrival
- where: src/engine/time/trim.ts:484 (passes)
- scenario: A freeze-after voice runs past its end, reverses below it, then runs forward to the exact end again and pauses. Seek it further forward with state keep. For the end's elapsed time, the seek departs from equality, so the runtime jump search does not count it as a fresh arrival. The trim walk includes both endpoints of the jump, assigns the end to the seek, and stops looking for the actual arrival. After enough further rate writes, the clock that dated the second arrival can be compacted away even though the frozen pose still depends on its date.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inclusive departure edge in the trim jump range
- confidence: likely

## Files read

src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/trim.ts

<!-- done: 3 findings, files read: 3 -->
