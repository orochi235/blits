## A clock write at an owner's automatic jump can date the child's old clock on the far side of the jump
- where: src/engine/time/trim.ts:123 (legsOf)
- scenario: Give an inner owner a seek under an outer owner, then run the outer owner back across the inner owner's seek boundary. Write a child rate at the mix time of that crossing, then keep writing rates until trimming runs. The old child leg ends at the crossing and reads just before it, but the new leg begins by reading the exact boundary, where the inner owner can still be on the high side of its jump. Its endpoint is on the low side. Trimming treats the intervening local times as continuous reverse play, so it can keep or drop clocks based on elapsed values the child jumped over.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a jump coincident with a stint boundary bypasses the right-side sample
- confidence: likely

## Compaction can erase a seek that restarts a previously met stagger delay
- where: src/engine/time/trim.ts:415 (joined)
- scenario: Let a stateful voice pass a delay already met, run it back below that delay, then make a keep-state seek a little forward while still below it. Let it cross the delay again and continue changing rates until the old clocks are compacted. Origin lookup uses the seek as the latest landing short of the delay. The seek can be merged into its predecessor because it jumped forward relative to the immediately preceding reading. The merged stint retains the predecessor's seek flag and time, so a subsequent origin lookup can date the delay from an earlier pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: join eligibility tests the immediately preceding reading instead of preserving a seek that invalidates an earlier pass
- confidence: likely

## Trimming a child can throw when an owner has a long history of frame-by-frame rate changes
- where: src/engine/time/trim.ts:222 (breaksOf)
- scenario: Keep an hour of history and vary an owner's and child's rates on each frame at 60 Hz, as with continuously modulated playback. Once the oldest child clocks become eligible for trimming, the owner can still have over 200,000 writes within history. Each finite write contributes a change, and spreading that list into one push can exceed the runtime's argument limit and throw during the child rate write.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unbounded argument spread
- confidence: sure

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts

<!-- done: 3 findings, files read: 3 -->
