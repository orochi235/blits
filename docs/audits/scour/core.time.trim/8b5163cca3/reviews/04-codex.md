## Waking after a rate write moves an earlier seek's record rebuild
- where: src/engine/time/stints.ts:333 (wokeStints)
- scenario: Seek a running voice with the default state behavior at 1200 ms, let the mix go inert in that frame, change the voice's rate while it sleeps, and wake at 1600 ms. The stint-number guard leaves the seek itself at 1200, but the function returns 1200 as the time of a rebuild to move. wakeVoice calls redated with that value and moves the voice's and its descendants' rebuild boundary to 1600. Stateful dates that should include play between the seek and the wake now start at the wake.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts
- size: function
- cause: wake conflates a shared timestamp with a rebuild performed during sleep
- confidence: sure

## Trimming can lose the last arrival at an end when the clock later rests exactly there
- where: src/engine/time/trim.ts:281 (endings)
- scenario: On a stateful voice frozen after elapsed 100 ms, run forward to 200, reverse to 50, pause, run forward to 150, then reverse to exactly 100 and pause. Resume with alternating positive rates until the earlier clocks are trimmed. The last forward crossing of 100 was midway through the run from 50 to 150. The backward scan stops at a leg whose low is exactly 100, so it never pins that earlier crossing. The thinning pass can delete the forward stint because the preceding pause at 50 stays within its replacement bounds and the first pass already reached 200. The frozen record then loses the date of the actual forward arrival.
- evidence: read
- severity: medium
- size: line
- cause: equality stops the search for a leg strictly short of the end
- confidence: sure

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts

<!-- done: 2 findings, files read: 3 -->
