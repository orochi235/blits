## A subject placed after plot inherits coordinates from the unused tail of the array
- where: src/engine/mix/plot.ts:47 (place)
- scenario: Call plot(['a'], Float64Array.of(100, 100, 0, 0)), then place('b') without putting a position. The new index is 1, and a ball centered at (0, 0) can give b full weight because the spatial lookup checks the backing array's capacity. The documented contract gives a fresh index past the plotted list no position until the host supplies one.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: function
- cause: spare array capacity treated as initialized positions
- confidence: sure

## A sync drops late announcements before bookers can take them
- where: src/engine/mix/move.ts:66 (moveTo)
- scenario: In a mix without history, sync at 0, register a booker with ahead 10 and late 100, announce a mark at 50, then sync at 70. The mark is filtered out before the booker lists its window, so no callback fires even though the mark is only 20 ms late.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/time/transport/book.ts
- size: function
- cause: announcement retention ignores booking lateness
- confidence: sure

## A voice that freezes only before its start can take an out scheduled after it ended
- where: src/engine/mix/move.ts:225 (visitOne)
- scenario: Give a finite voice freeze: 'before', a natural end at 100, and an anchored out at 200. A sync at 100 retires it naturally with a zero fade, but jumping from before 100 to 200 takes the anchored out and retires it at 200. Freezing before the start does not keep a forward-playing voice alive past its end.
- evidence: read
- severity: medium
- size: function
- cause: either freeze edge suppresses natural-end precedence
- confidence: sure

## A reversing rate ramp can cross the end and come back between syncs without ending the voice
- where: src/engine/mix/move.ts:239 (visitOne)
- scenario: Start a 50 ms one-pass voice at 0 at rate 1, then ramp its rate to -1 over 400 ms. Its clock crosses the end before turning at host time 200, then is back inside the pass at 350. With a zero fade, syncing directly to 350 processes the turn first and leaves the voice live, while an intermediate sync at 60 detects the forward crossing and retires it.
- evidence: read
- severity: medium
- size: function
- cause: turn discards terminal crossings on the outgoing clock segment
- confidence: sure

## An owner's weightOf reads a new subject and returns the current weight instead of the last probed weight
- where: src/engine/mix/hosts.ts:272 (handleHost.weightOf)
- scenario: Make an owner with a subject signal and a child, probe subject A, then ask the owner for weightOf(B) before B has ever been probed. The owner branch runs the signal for B and returns its value. With a numeric owner weight, changing it after probing A also changes weightOf(A) immediately. The handle contract specifies zero for an unprobed subject and the last probed weight otherwise.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts
- size: design
- cause: owner weight diagnostic bypasses probe records
- confidence: sure

## A scheduled handle fade waits for a pending voice's start even when the fade is already due
- where: src/engine/mix/move.ts:223 (visitOne)
- scenario: After sync(0), cue a voice starting at 500 and call fade({ at: 100, over: 0 }). At sync(100) it stays pending, and at sync(500) it begins before immediately retiring. Calling the same fade at sync(100) instead retires the pending voice immediately. The scheduled call promises a fade at mix time 100 and should give the same result.
- evidence: read
- severity: medium
- fix: src/engine/voice/due.ts
- size: function
- cause: pending state excluded from scheduled fades
- confidence: sure

## Files read

src/engine/mix/hosts.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts

<!-- done: 6 findings, files read: 3 -->
