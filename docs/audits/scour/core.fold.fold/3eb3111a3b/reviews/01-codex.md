## A kit silently drops its non-enumerable own channels
- where: src/engine/fold/channels.ts:433 (namesOf)
- scenario: Build a typed kit with a visible position channel and an opacity channel installed with Object.defineProperty using a value descriptor. The opacity channel is an own string property and passes validation, but the mix's channel list omits it, so even a blank pose lacks the required opacity field.
- evidence: read
- severity: low
- fix:
- size: line
- cause: validation considers all own keys but channel discovery considers only enumerable keys
- confidence: sure

## A bounded stock channel can never report rest when its neutral value is outside the bounds
- where: src/engine/fold/fold.ts:37 (restsAt)
- scenario: Set up opacity with mul({ bounds: [0, 0.8] }) to cap its displayed value. With no voices, both probe and the atRest fold clamp the neutral opacity of 1 to 0.8, but atRest compares the delivered 0.8 to the unclamped 1 and returns false indefinitely. The same issue affects a position using sum({ bounds: [10, 100] }).
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: function
- cause: resting-pose detection compares a clamped pose against the arithmetic identity
- confidence: sure

## A stock array channel can overwrite its own patch input when used as the probe output
- where: src/engine/fold/fold.ts:305 (foldWith)
- scenario: Use lanes: false and vec(2, sum()) for position. A patch returns the subject's position as its delta, and the host calls probe(subject, subject) to apply the pose directly, or passes an output initially holding the same position array. With position [8, 3], the fold zeroes that array before reading the patch. The patch then contributes [0, 0] instead of [8, 3]. Writing the result into out should happen without first erasing the contribution.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: output array reuse assumes an ownership guarantee the probe API does not require
- confidence: sure

## Replacement poses share nested arrays with their input deltas
- where: src/engine/fold/fold.ts:176 (apply)
- scenario: Use last<number[][]>() for a list of points and contribute [[4, 6]]. After a probe, editing pose.points[0][0] changes the original delta. The standalone fold, whose documentation promises the pose shares no array with a delta, has the same behavior. The first contribution is shallow-copied by first and subsequent replacements are shallow-copied by merged.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: replacement copies own only the outer array
- confidence: sure

## A copied Date inside a resting value makes atRest return false
- where: src/engine/fold/rest-equality.ts:27 (near)
- scenario: Define a custom resting object channel with a neutral value containing a Date, such as { time: new Date(0), offset: 0 } for a timeline marker. With no voices, the fold clones the plain object and its Date. The rest check rejects the two Dates because they are different objects and neither is plain, even though the folded value is a copy of the rest.
- evidence: read
- severity: low
- fix:
- size: function
- cause: rest equality cannot compare Date values that pose copying clones
- confidence: sure

## Foreign floating-point typed arrays are clamped to integer endpoints
- where: src/engine/fold/typed-bounds.ts:27 (fitting)
- scenario: A bounded Float32Array channel uses a documented copy callback to allocate a fresh array in the same iframe realm as its rest. With rest [1] and bounds [0.2, 0.8], probe throws after storing 0 rather than the greatest Float32 value at or below 0.8. A local Float32Array from the same callback clamps successfully.
- evidence: read
- severity: low
- fix:
- size: function
- cause: realm-sensitive constructor tests send foreign floating arrays through integer rounding
- confidence: sure

## Numeric channel bounds can change without updating compatibility checks
- where: src/engine/fold/channels.ts:274 (numberChannel)
- scenario: Build a channel with sum({ bounds }) using a mutable [0, 1] tuple, then reuse the tuple to configure another channel by changing the maximum to 2. The first channel now clamps at 2 but retains kind sum[0, 1]. A patch written against an independent sum with bounds [0, 1] still passes cue's kind check and can produce a value above its expected maximum.
- evidence: read
- severity: low
- fix:
- size: line
- cause: bounds are retained by reference while the kind is snapshotted
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/typed-bounds.ts
<!-- done: 7 findings, files read: 4 -->
