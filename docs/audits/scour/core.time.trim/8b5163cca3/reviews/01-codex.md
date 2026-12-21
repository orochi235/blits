## A coincident child clock write hides an owner's backward seek from trim
- where: src/engine/time/trim.ts:112 (legsOf)
- scenario: While an owned voice is running, seek its owner backward with state kept and write the child's rate at that same mix time. Let the child read an already-met stagger delay again below its pre-seek high-water reading, then make enough writes to compact that part of the list. The owner seek is exactly at the interval's start and is consumed without setting landed. Dating can omit the clock that first reread the delay after the seek, although the live origin search restarts dating after the owner's seek.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: owner break at interval start discarded
- confidence: likely

## Joining across an omitted flat stretch can move an exact origin
- where: src/engine/time/trim.ts:403 (joined)
- scenario: In a long voice with frequent rate changes and no stagger, run forward toward a configured mark at elapsed 100, hold at 99, then briefly run backward before a later forward clock first crosses the mark. Thinning can omit the backward clock when the hold reads no higher than the peak already reached and no lower than the backward clock. Joining the preceding unpinned forward clock with the hold gives the hold a positive slope. The joined clock continues applying into the omitted stretch and can cross 100 before the pinned crossing. Keeping the crossing stint intact is insufficient because the origin search finds the synthetic crossing first.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: joined clock extrapolates past its covered interval
- confidence: likely

## Turning a ramp restamps an old seek that is still ahead of the voice
- where: src/engine/time/stints.ts:277 (turned)
- scenario: Seek an owned voice, rewind its owner by reversing playback, then run forward again so the child's earlier ramp turns before the old seek's local boundary. The future clock is correctly kept ahead, but its copied sought flag and new since timestamp also make the origin search see a seek at the turn. For a stagger delay already reached in the previous run and above the child's reading at the turn, lastShort can treat the turn as a fresh restart and date the record again. The turn made no seek and the copied clock has yet to come into force.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: copied clock retains seek event at new timestamp
- confidence: sure

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts

<!-- done: 3 findings, files read: 3 -->
