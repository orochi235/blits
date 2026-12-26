## A seek away from a freeze boundary hides the crossing that actually reached it
- where: src/engine/time/trim.ts:485 (passes)
- scenario: Run a freeze-after voice well past its end, reverse below the end, and run forward through it again without reaching the old peak. Reverse again, pause exactly at the end, then seek ahead with state kept. The pause puts the second forward crossing on a separate stint from the seek and its departure. After enough later rate writes to trim this interval, the seek claims the end because its jump range includes its departure endpoint. This consumes the end query before the second forward crossing can pin its stint. The engine's lastJump requires the clock to have been strictly short of the end before the jump, so the second crossing should remain eligible for retention.
- evidence: read
- severity: medium
- size: function
- cause: inclusive jump departure endpoint
- confidence: likely

## Trimming merges distinct owner seeks written in one frame
- where: src/engine/time/trim.ts:209 (legsOf)
- scenario: Keep a freeze-after child on an owner. After the child has previously run beyond its end, bring it short of the end, seek the owner forward past that boundary, then seek it back to the same short position before another sync, both with state kept. Later child rate writes trigger trimming. The trim splits once at the shared mix timestamp, reads the owner before all writes and after all writes, and sees no jump over the end. The live time map checks each write by order and can see the forward jump. Trimming can therefore discard the child clock needed to preserve that passage.
- evidence: read
- severity: medium
- size: function
- cause: owner breaks grouped by timestamp without write order
- confidence: likely

## Files read

src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/trim.ts

<!-- done: 2 findings, files read: 3 -->
