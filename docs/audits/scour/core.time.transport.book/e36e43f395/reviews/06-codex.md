## A voice that finishes between its cue and the next sync loses every hit
- where: src/engine/time/transport/book.ts:316 (Book.hits)
- scenario: With a booker already installed, cue a 10 ms voice from a between-reads callback after the current booking pass, then sync 16 ms later with a 50 ms late allowance. A hit at voice ms 5 is within the late allowance, but the voice is already in the retired list and has never had a track. The retired scan skips it instead of delivering the hit late.
- evidence: read
- severity: medium
- size: line
- cause: retired scan requires a preexisting track
- confidence: sure

## An outside clock jump can replay an item the outside clock already passed
- where: src/engine/time/transport/book.ts:373 (Book.scan)
- scenario: At host and outside time 0, book a hit for 100 ms using 150 ms lookahead. At host time 16, the outside clock reads 120 ms and has passed the booking. The offset snaps to the outside reading, so the hit now maps to 204 ms. Because the old host time 100 is still ahead of 16, scan retracts the old hit and queues it again. Book.marks makes the same decision for a mark at 100 ms.
- evidence: read
- severity: medium
- size: function
- cause: retiming eligibility follows the old host deadline
- confidence: sure

## A failed wake subscription leaves a phantom mix driving the ticker
- where: src/engine/time/transport/ticker.ts:204 (ticker.add)
- scenario: Add a Ticked adapter whose onWake throws while subscribing to a closed source. add throws and hands out no remove, but leaves the adapter in mixes without an unwakes entry. When a working mix is added and later goes inert, the failed adapter can keep requesting frames through its inert or next result even though the ticker never syncs it.
- evidence: read
- severity: medium
- size: line
- cause: membership is published before subscription succeeds
- confidence: sure

## Waking inside an after callback can leave a timer alive after close
- where: src/engine/time/transport/ticker.ts:188 (frame)
- scenario: A gridded mix has its next boundary a second away. An after callback calls wake once, scheduling a frame immediately and setting woken. At the end of the same frame the ticker also starts a sleep timer. The extra frame bypasses the boundary guard because it was woken, and starts a second timer, overwriting the only stored timer handle. Closing before the boundary cancels only the second timer. The first can still request a frame after close.
- evidence: read
- severity: medium
- size: line
- cause: sleep timer scheduled despite an already requested frame
- confidence: sure

## Files read
src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts
src/engine/time/transport/doze.ts
src/engine/time/transport/ticker.ts

<!-- done: 4 findings, files read: 4 -->
