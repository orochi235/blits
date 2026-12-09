## A nested remap dates backward marks at the forward edge of its plateau
- where: src/engine/time/owner.ts:84 (mixTime)
- scenario: Extend the plateau case in test/engine/time/owner.test.ts by putting the remapped owner under a plain outer owner. Let both clocks reach 400, then set only the outer owner's rate to -1. The inner clock runs backward in mix time and first reaches the child's start value of 100 at mix time 500, when the inner clock reaches 300. mixTime inverts the inner remap using only its own positive rate, chooses inner time 100, and dates the mark at 700.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: function
- cause: remap inversion ignores ancestor direction
- confidence: sure

## A projection loses the cached start of a nested owner's fade
- where: src/engine/time/origin.ts:367 (startedAt)
- scenario: Use the nested fade and repeated outer rate writes in test/engine/time/owner.test.ts, then project just ahead past the writes while the inner owner's 1000 ms fade is still running. The live owner has its start at 100 cached. The projection copies the voice but has no entry in the WeakMap, so it extrapolates from the oldest retained outer clock after compaction. That clock has a different rate from the original one, moving the projected fade's start and changing its weight.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts, src/engine/voice/voice.ts
- size: design
- cause: cached start is tied to voice identity
- confidence: sure

## Frozen state steps past its end after a child clock change on a rewound branch
- where: src/engine/time/origin.ts:220 (endOrigin)
- scenario: Cue a stateful child of duration 120 with freeze 'after' under a plain owner, both starting at 0 and rate 1. Let it pass its end, then at mix time 150 set both rates to -1. Sync to 200 and probe, so the owner's local clock is at 100 and unfit has restored the child's original rate-1 clock. Set the child rate to 2 and the owner rate to 1, then sync and probe at 230. The child actually recrosses elapsed 120 at mix time 210, but crossing also accepts local 120 from the discarded rate-1 clock recorded through local 150 on the first trip. On the new owner leg this becomes mix time 220 and wins as the latest crossing, giving the stateful patch ten extra milliseconds of stepping.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: obsolete local clock interval reused on a new owner leg
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 3 findings, files read: 3 -->
