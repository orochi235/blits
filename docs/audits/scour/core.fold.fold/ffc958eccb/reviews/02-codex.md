## A copied foreign Date at rest is reported as moving
- where: src/engine/fold/rest-equality.ts:30 (near)
- scenario: Follow the foreign-constructor custom channel pattern in test/rest.test.ts with a Date rest and a copy callback that returns a new Date from the same iframe or VM realm. A rest-only probe gives the same timestamp in a fresh Date. Both instanceof checks fail against the mix's Date constructor, and atRest returns false.
- evidence: read
- severity: low
- fix: src/engine/fold/rest-equality.ts
- size: function
- cause: realm-specific Date detection
- confidence: sure

## A plain rest containing a Map never settles after it is copied
- where: src/engine/fold/rest-equality.ts:37 (near)
- scenario: Use a custom channel with rest { offsets: new Map([['x', 0]]) } and no active voices. The standard plain-object copy creates a new Map with the same entries, then atRest rejects the Map pair because neither is plain. The identical resting pose should report at rest. The same path rejects a copied Set.
- evidence: read
- severity: medium
- fix: src/engine/fold/rest-equality.ts
- size: function
- cause: copied collection types missing from rest equality
- confidence: sure

## A rest-less channel leaks through a reused output's prototype
- where: src/engine/fold/fold.ts:318 (foldWith)
- scenario: Use the Object.create(pose) output pattern exercised in test/engine/lanes/pull/copyout.test.ts, with a previous subject's probe as the prototype and an optional last<string>() channel populated on that subject. Probe a different subject with no contribution to the channel into that output. The reset deletes only own fields, so the returned pose reads the previous subject's string instead of undefined, and rest detection can report motion solely from that inherited value.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts
- size: function
- cause: inherited value exposed after deleting the own field
- confidence: sure

## A throwing merge can erase a band transition from history
- where: src/engine/fold/fold.ts:190 (apply)
- scenario: Use history and two voices writing a rest-less custom channel with band { on: 0.7, off: 0.3 }. The first writes throughout. Establish an off mark for the second at weight 0.2. At weight 0.8 its merge throws once, after apply sets the band's byte to on and before it calls recordBands. Retrying the probe succeeds but does not log the change, since the byte is already on. Probe a later frame at weight 0.5, advance and seek back to that frame. bandsAt restores the old off mark, so the second contribution disappears inside the band even though the successful original probe included it.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts
- size: function
- cause: band mutation is committed before merge but logged after it
- confidence: sure

## Bounds silently do nothing for BigInt typed arrays
- where: src/engine/fold/typed-bounds.ts:37 (clampIndexed)
- scenario: Apply the bounded replacement typed-array pattern in test/engine/fold/stack.test.ts to a BigInt64Array holding integer samples. A last<BigInt64Array>() channel with bounds [0, 100] accepts BigInt64Array.of(120n) and returns 120n, although both endpoints are exactly representable and Channel.bounds promises a clamp. The same configuration with Int16Array gives 100.
- evidence: read
- severity: low
- fix: src/engine/fold/typed-bounds.ts
- size: function
- cause: BigInt typed arrays bypass bounds
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/typed-bounds.ts

<!-- done: 5 findings, files read: 4 -->
