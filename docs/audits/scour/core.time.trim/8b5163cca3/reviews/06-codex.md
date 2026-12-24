## Compaction can erase the seek that restarts a stateful subject
- where: src/engine/time/trim.ts:403 (joined)
- scenario: On a looping voice, let a stateful subject with an already observed delay of 200 ms start, run the voice backward to 100 ms, pause it there, then seek forward to 150 ms with `{ state: 'keep' }` while paused. Resume and cross 200 ms again. Later, with enough rate writes to trigger joining, the pause and the seek can be joined. The seek is forward relative to the pause but still lands below 200 ms. Joining keeps the pause's non-seek flag, so the record's last-short search no longer sees the seek and the subject can be dated to its first crossing instead of its restart. The crossing after the seek can itself stay whole while this happens.
- evidence: read
- severity: medium
- size: function
- cause: the merge guard compares the seek landing only with the preceding reading, and zone pinning ignores the zero-width rewind answer
- confidence: likely

## Trimming misses readings just before a nested owner runs back out of its start
- where: src/engine/time/trim.ts:89 (localAt)
- scenario: Start an inner owner under an outer owner and give the inner owner's looping child a start at local 100 ms. Let the child begin, reverse the outer owner, and write the child's negative rate while the inner owner is running backward, so that the write holds as the owner runs back. The child can advance while the inner owner's reading falls from 100 ms toward 0. Probe a staggered subject whose delay is first reached in that stretch. If the inner owner runs back past its opening before the next clock write, the trimming sweep treats the closed endpoint as local 100 ms. The sweep does not cut the leg at the inner owner's opening, so it misses the elapsed times reached on the way down to local 0. Later compaction can discard the clock that dated the already-observed delay.
- evidence: read
- severity: medium
- size: function
- cause: a closed owner is treated as the child's start, and owner start crossings are missing from the leg boundaries
- confidence: likely

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts
<!-- done: 2 findings, files read: 3 -->
