## A reentrant wire refresh can leave a new subscriber with state from the old page
- where: packages/panel/src/delivery.ts:66 (Delivery.renew)
- scenario: In a wire event callback, subscribe a second listener and immediately refresh after switching the backing page. The second listener's cached snapshot is queued ahead of the refresh because delivery is already draining. It has not heard a callback yet when renew selects recipients, so it gets the old snapshot followed by the new page's state without the renewal event. A listener that clears its marks on renewal retains the old page's marks if the new source omits marks.
- evidence: read
- severity: medium
- fix: packages/panel/src/wire.ts
- size: function
- cause: renewal checks delivered state but overlooks a queued snapshot
- confidence: sure

## A reentrant hello can misclassify the agent snapshot as live changes
- where: packages/panel/src/wire.ts:186 (serve)
- scenario: With the synchronous joined wire used in the wire tests, an existing listener handles a circles broadcast, unsubscribes, then installs a first listener that throws from its opening state. The new first subscription sends hello while the agent is still draining the circles broadcast. The agent's snapshot callbacks run after source.subscribe and the synchronous hello return, so serve leaves off opening and wireSource keeps the failing listener. The listener should be released after its first snapshot error.
- evidence: read
- severity: medium
- fix: packages/panel/src/delivery.ts, packages/panel/src/protocol.ts, packages/panel/src/agent.ts
- size: design
- cause: snapshot classification depends on synchronous callback timing
- confidence: sure

## A later wire subscriber can see the previous subject’s voice weights
- where: packages/panel/src/wire.ts:90 (wireSource keep)
- scenario: A source sends a picked subject A and a voices list with a weight of 1, then picks subject B on the same mix. Subscribe from the callback for B's picked event, before B's voices event arrives. The cached snapshot supplies B's pick and A's weight of 1. An already subscribed Panel clears the old weight to NaN on that same picked event, so the two subscriptions disagree until the next voices event.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: same-mix pick changes preserve subject-specific cached weights
- confidence: sure

## The legacy marks lookup loses marks after a clock reenters the plot window
- where: packages/panel/src/marks.ts:63 (hostEnd)
- scenario: Use the compatibility path without Watched.marks, a playing mix with tape history at mix time and host time 0, an initial rate of 10, and a 20,000 ms ramp to -10. Announce a mark at host time 19,000. The ramp peaks at mix time 50,000 and reads 9,500 at the mark, so the mark belongs inside the 30,000 ms plot window. hostEnd cuts off the host query at the first 30,000 crossing on the way up and misses the mark on the way back. Watched.marks includes it.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: first crossing used as the end of a nonmonotone time window
- confidence: sure

## Wire samples lose the sign of negative zero
- where: packages/panel/src/wire.ts:19 (encode)
- scenario: A custom Source used by a Panel reports a sample with x equal to Math.round(-0.25). A direct subscriber can distinguish the signed zero with Object.is to retain the side from which the position rounded to zero. The same subscriber behind serve and wireSource receives +0 because the JSON codec only tags nonfinite numbers. The signed zero is valid sample data and survives structuredClone.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: JSON canonicalizes signed zero
- confidence: sure

## Files read

packages/panel/src/deliver.ts
packages/panel/src/delivery.ts
packages/panel/src/marks.ts
packages/panel/src/protocol.ts
packages/panel/src/store.ts
packages/panel/src/wire.ts

<!-- done: 5 findings, files read: 6 -->
