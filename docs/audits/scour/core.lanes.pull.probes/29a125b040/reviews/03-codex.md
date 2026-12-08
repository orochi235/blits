## Probe history drops numeric values containing NaN
- where: src/engine/lanes/pull/probes.ts:183 (noterFor)
- scenario: A numeric patch produces NaN while an input is missing, or a vector pose contains NaN on one axis. A probe returns that value, but its recorded pose drops the whole channel because valueAt treats NaN as absence. A subsequent retarget from current starts at the channel rest instead of the last probed value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: numeric storage accepts the absence sentinel as a present value
- confidence: sure

## Probe history cannot retain a pose containing an uncloneable field
- where: src/engine/lanes/pull/probes.ts:194 (noterFor)
- scenario: A custom channel returns a plain object such as { label: 'selected', render: () => null }. Folding can return the object, but a normal probe without an out object then throws DataCloneError in the probe noter when it copies the object, so the caller never receives the pose.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: strict structured clone used for arbitrary channel values
- confidence: sure

## A zero-width channel can erase its neighbour in probe history
- where: src/engine/lanes/pull/probes.ts:194 (noterFor)
- scenario: A kit has numeric x first and vec(0, last<number>()) second, with no contribution to the empty channel. On the third probe at a distinct time, recording its absent value at the end of the first half writes NaN over x in the second half, wiping out the previous x sample and its retarget velocity. A write from the second half can instead hit the next subject's timestamp. The zero-width channel itself also reads back as [] when absent.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/sample.ts
- size: function
- cause: absence sentinel written and decoded without accounting for zero-width storage
- confidence: sure

## Lane copy-out loses a channel named __proto__ on a plain output object
- where: src/engine/lanes/pull/copyout.ts:41 (copier)
- scenario: Make a kit with an own computed ['__proto__'] key and a sum channel. With a voice writing that channel on a lane, probe a subject served by the lane into {}. The generated assignment hits the inherited prototype setter, which ignores the number, and leaves no own output field. An array channel under the same name instead changes the output object's prototype. The general fold explicitly creates an own field for this key, and the fallback loop in copyout has the same bug as the generated copier.
- evidence: read
- severity: low
- fix:
- size: function
- cause: lane copier skips the general fold's prototype-key handling
- confidence: sure

## A bounded role leader loses its place in the lane fold
- where: src/engine/lanes/pull/gather.ts:67 (gatherRole)
- scenario: Cue a bounded member of role R, an independent voice, then a second member of R, all writing the same ordered color channel such as color(overlay()). For an already probed subject outside the first member's bound but reached by the second, the general fold keeps the first member as a zero-weight placeholder, so the role's color is under the independent voice. The lane gather skips the bounded member before recording the role's first member, so the role's color goes over the independent voice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: outside-bound members are skipped before the role's fold position is recorded
- confidence: sure

## Editing a returned class-valued pose rewrites its probe history
- where: src/engine/lanes/pull/probes.ts:194 (noterFor)
- scenario: A custom channel holds a mutable class instance and supplies channel.copy to make an independent instance. Probe without out, then change a field on the returned value. The note stores the instance by reference through the generic copy helper, so a later from-current retarget starts from the edited field instead of the field at probe time. The channel's copy callback is available at construction but never used.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the noter discards channel-specific copying and retains opaque values by reference
- confidence: sure

## Files read
src/engine/lanes/pull/copyout.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/written.ts
<!-- done: 6 findings, files read: 5 -->
