## Changing a stock scalar's merge leaves the mix using its old arithmetic
- where: src/engine/fold/channels.ts:201 (scalarOp)
- scenario: Create a channel with `const x = sum(); x.merge = Math.max` before making the kit, leaving the stock rest, lerp and scale. Two full-weight patches contribute 2 and 3. Standalone fold calls the channel's merge and returns 3. A mix with lanes disabled selects the cached sum opcode by object identity and returns 5. A caller can assign the merge through the public Channel type.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts, src/engine/lanes/qualify.ts
- size: design
- cause: stock opcode outlives the callbacks it represents
- confidence: sure

## A rest-less numeric tuple has no usable column width
- where: src/engine/fold/channels.ts:156 (axesOf)
- scenario: Give a mix an optional position channel made with `last<[number, number]>()` and cue a patch writing [10, 20]. Probe returns the pair. Pull accepts this channel in Columns and the caller can supply two Float64Array cells per subject, but axesOf falls back to one cell and pull throws when it gets the pair.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/layout.ts, src/engine/lanes/pull/pull.ts, src/types/channel.ts
- size: design
- cause: replacement channels carry no declared array width
- confidence: sure

## A callable field in a plain-object rest makes pose creation throw
- where: src/engine/fold/blank.ts:26 (blanks)
- scenario: Define a custom channel whose value is a plain configuration object such as `{ gain: 0, format: (gain: number) => String(gain) }`, with a valid scale and a fold that changes gain. The channel contract says plain-object rests are copied for the fold, and checkFoldCopy accepts this rest. The first pose or probe using the default copier throws DataCloneError while copying the ordinary method field, so the fold never sees a writable rest.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts, src/engine/fold/stack.ts
- size: function
- cause: default rest copier applies structured-clone restrictions to plain values
- confidence: sure

## A nested probe can overwrite the record another subject just acquired
- where: src/engine/fold/fold.ts:407 (foldSharers)
- scenario: With lanes enabled and no history, cue an untargeted fn patch on a custom channel with a rest. The voice can share a record but the custom channel keeps it on the general path. When the patch runs for A, let it probe B and then return 1. When it runs for B, let it call setting.keep for the first time and return 2. The nested read unshares the voice and installs the open record as B's permanent record. A's suspended read still holds that object and overwrites its cached contribution with 1. A second probe of B in the same frame reuses A's 1 instead of B's 2.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/everyone.ts, src/engine/fold/contribution.ts, src/engine/fold/roles/roles.ts
- size: design
- cause: reentrant reads borrow one mutable subject record
- confidence: sure

## A nested read during pose creation can change which lanes a retarget reads
- where: src/engine/fold/fold.ts:249 (folded)
- scenario: Warm a subject B on a busy numeric lane, and leave a new subject A on the general path for that fill. Give the kit another custom channel whose copy callback probes B, with a guard against recursive copies. On A's first probe into an existing output object, a keyed voice cued from current has no prior sample for A and calls folded to find its base. Linked selects the general path for A, then the fresh pose runs the copy callback and the nested probe sets linkedLaned for B. The outer fold now reads lane data for A that was never filled for A and skips those voices on its general path. The retarget can start from rest instead of A's contribution.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts
- size: line
- cause: lane selection is read from shared state after calling user copy code
- confidence: likely

## An unchanged rest containing a Date is reported as active
- where: src/engine/fold/fold.ts:38 (restsAt)
- scenario: Use a custom channel with a plain object rest containing a Date, for example `{ started: new Date(0), gain: 0 }`. With no voices playing, pose creation copies the object and Date. AtRest compares that copy with the rest. The deep comparison rejects the two distinct Date objects without comparing their timestamps, so the host never sees this unchanged pose as resting.
- evidence: read
- severity: low
- fix: src/engine/fold/rest-equality.ts
- size: function
- cause: rest equality omits cloneable nested value types
- confidence: sure

## Standalone fold silently treats a channel with a rest and no scale as a switch
- where: src/engine/fold/stack.ts:38 (fold)
- scenario: Omit scale when implementing an additive custom numeric Channel with rest 0. The declaration accepts it. Call fold with a delta of 10 and weight 0.25. It returns 10 because it uses the replacement band's branch, so the caller gets a full-strength contribution from its weighted deltas. The channel type should reject the missing scale for a channel with a rest, as required by the channel contract.
- evidence: read
- severity: low
- fix: src/types/channel.ts
- size: design
- cause: rest and scale are independently optional
- confidence: sure

## Files read
src/engine/fold/blank.ts
src/engine/fold/channels.ts
src/engine/fold/fold.ts
src/engine/fold/stack.ts
<!-- done: 7 findings, files read: 4 -->
