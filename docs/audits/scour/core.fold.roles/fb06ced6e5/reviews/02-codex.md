## A flat role drops independent axis weights on a mixed numeric vector
- where: src/engine/fold/roles/rolefold.ts:53 (role)
- scenario: Fold one alternative on vec([sum(), mul()]) with values [4, 3] and weights [0, 1]. The flat fold returns the rest [0, 1] and reports [0, 0] taken. The second axis has full weight, so the pose should be [0, 3] with [0, 1] taken, as in a mix with the same axis weights.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a vector of independent scalar members takes the whole-channel path because its members use different arithmetic
- confidence: sure

## The flat numeric role can overflow when averaging two equal finite values
- where: src/engine/fold/roles/rolefold.ts:92 (role)
- scenario: role(sum()) with two alternatives [1e308, 1e308] at weights [1, 1] returns Infinity. The equivalent mix lerps between equal values and folds at weight 1, yielding the finite input 1e308.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unnormalized weighted sum overflows before division
- confidence: sure

## A NaN weight silences other members of the role
- where: src/engine/fold/roles/role.ts:106 (foldRole)
- scenario: With lanes disabled, cue two sum patches in one role. One weight signal briefly yields NaN, for example while normalizing a zero-length measurement, and the other member writes 4 at weight 1. The first patch is treated as silent by the contribution reader, but the role sums its NaN weight, returns NaN, and the caller discards the role. The valid member should still contribute 4.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: role accumulation accepts weights that fail the reader's positive-weight test
- confidence: sure

## A band stays on when its channel loses all weight but the role stays active
- where: src/engine/fold/roles/roles.ts:146 (foldRoles)
- scenario: In one role, one voice writes a last channel called tag and a second voice writes a sum channel at constant weight 1. With band thresholds on=0.5 and off=0.2, probe as the tag voice's weight goes 1, 0, 0.3. The tag disappears at 0 but reappears at 0.3. Its channel had zero contributing weight in the middle frame, so it should have switched off and remained off until it reached 0.5.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: per-slot band updates visit positive-weight writers only, with a reset only when the entire role goes to zero
- confidence: sure

## A bounded role can revive a band after a zero-weight frame outside its bound
- where: src/engine/fold/roles/roles.ts:77 (foldRoles)
- scenario: With lanes disabled, a single non-stepping role patch writes a last channel and uses a bounded weight signal. Probe the subject inside the bound at weight 1, outside it, then inside again at weight 0.3, with band thresholds on=0.5 and off=0.2. The outside read returns null with zero weight and never forms a role group, so the band remains on and the value reappears at 0.3. The zero-weight frame should switch the band off, as it does for an unbounded role.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: the bound's early null bypasses the role's zero-weight membership and band reset
- confidence: sure

## Subject chains retain departed role names indefinitely
- where: src/engine/fold/roles/roles.ts:142 (foldRoles)
- scenario: Without history or lanes, repeatedly cue short-lived numeric voices with fresh role names, sync and probe the same subject while each is active, and let each retire. The head map gains a channel-sized Uint8Array for every role and ordinary relinking carries the map to the next head. Memory keeps growing even with only one voice active at a time and even though numeric channels have no bands.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/chain.ts
- size: design
- cause: role band state has no expiry and is allocated even for roles with no banded channels
- confidence: sure

## A wide flat role loses one-element array members
- where: src/engine/fold/roles/rolefold.ts:187 (byMember)
- scenario: Use role on vec([vec(1, sum()), quat()]) and fold one alternative [4, 0, 0, 0, 1] at full weight. The nested one-element vector's fold receives the scalar 4 where it expects [4]; it reads past the scalar and falls back to rest, putting 0 in the first output axis instead of 4.
- evidence: read
- severity: low
- fix:
- size: function
- cause: member width is used to distinguish scalars from arrays
- confidence: sure

## A throwing channel lerp leaves axial flags set for later probes
- where: src/engine/fold/roles/role.ts:175 (foldRole)
- scenario: Probe a role with a vector member that supplies axes and another channel whose custom lerp throws. Catch the exception, retire the axial voice, and probe another role whose members use one weight for the whole vector. The old flag still routes that role through the axis-by-axis path, with a second pass over its members, on every probe at that scratch depth until some role supplies axes again. The axis marks belonged to the failed fold and should have been cleared when it unwound.
- evidence: read
- severity: low
- fix: src/engine/fold/roles/roles.ts
- size: line
- cause: axial flags are cleared only on normal return
- confidence: sure

## Files read

src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 8 findings, files read: 4 -->
