## A refresh requested by the first snapshot callback can keep a failed subscription alive
- where: packages/panel/src/delivery.ts:67 (Delivery.renew)
- scenario: On a synchronous wire, subscribe with a handler that calls refresh on its first mixes event and throws on the next event of the original snapshot. Renew changes its opening flag immediately even though the renewal event is queued behind that snapshot. The original snapshot error is thrown on a microtask, the handler stays subscribed, and subscribe returns. The original snapshot should retain its opening error handling until the queued renewal takes effect.
- evidence: read
- severity: low
- fix: packages/panel/src/delivery.ts
- size: line
- cause: opening flag changes ahead of the queued renewal
- confidence: sure

## The legacy mark listing includes announcements beyond the reverse clock's history floor
- where: packages/panel/src/marks.ts:71 (listed)
- scenario: Use the legacy Watched shape exercised in marks.test.ts with a tape that reaches 0, sync at 0 and 1000, set rate to -1, and announce a mark at host time 3000. The drive stops at mix time 0 at host time 2000. The future upper plot bound cannot be reached, so hostEnd returns Infinity, and mix.time maps host time 3000 onto the floor. The fallback includes the resulting mark at 0, while the current Watched.marks leaves it out because the clock stops before reaching its timestamp.
- evidence: read
- severity: low
- fix: packages/panel/src/marks.ts
- size: function
- cause: fallback treats an unreachable upper bound as an unlimited host range
- confidence: sure

## Late subscribers get voice weights from the previous subject
- where: packages/panel/src/wire.ts:88 (wireSource keep)
- scenario: Use the typed Source and Wire seam documented in the panel README. A source sends picked for mix 1 and subject A, then voices reporting a weight of 1, then picks subject B in the same mix. Before the next voices event, subscribe a second Panel. The existing Panel clears the weights to NaN on the subject change, but the second Panel receives the cached voices after B's pick and shows A's weight as B's. The replay should reflect the same unknown weights as the live reducer until the next voices event.
- evidence: read
- severity: medium
- fix: packages/panel/src/wire.ts
- size: function
- cause: subject changes reset cached samples but leave cached subject weights
- confidence: sure

## The legacy mark listing misses the return leg of a ramp through zero
- where: packages/panel/src/marks.ts:63 (hostEnd)
- scenario: Use the legacy Watched shape exercised in marks.test.ts. At mix and host time 1000, ramp from rate 1 to -1 over 200000 ms and announce a mark at host time 191000. It falls at mix time 10500 on the return leg, inside the plot window. The clock first reaches the window's upper edge of 31000 on the outward leg, and hostEnd cuts off the query there, so the legacy listing drops the mark. The mark belongs in the window, as reported by Watched.marks.
- evidence: read
- severity: low
- fix: packages/panel/src/marks.ts
- size: function
- cause: first crossing used as the end of a nonmonotone window
- confidence: sure

## Files read

packages/panel/src/deliver.ts
packages/panel/src/delivery.ts
packages/panel/src/marks.ts
packages/panel/src/protocol.ts
packages/panel/src/store.ts
packages/panel/src/wire.ts

<!-- done: 4 findings, files read: 6 -->
