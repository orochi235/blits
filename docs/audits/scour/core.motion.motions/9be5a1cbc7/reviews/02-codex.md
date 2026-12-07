## A run initialized before cueing can retain the long route on an angle channel
- where: src/values/motion/motions.ts:206 (cuedOn)
- scenario: Create a tween from 350° to 10° and queue a set at a future voice time before cueing it on a degree channel. The set allocates the initial run while `turns` is null. Cueing installs the full turn without updating that run, so before the set takes effect the tween crosses 180° instead of crossing 0°.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: channel geometry is installed after the initial target is stored
- confidence: sure

## A momentary rest sample can leave a moving voice marked landed
- where: src/values/motion/motions.ts:534 (landed)
- scenario: Give a scalar spring stiffness 100, damping 0, settle 1, a start 0.5 units from its target, and zero starting velocity. At voice time 0 the distance and speed pass the test and a landed query caches true. About 157 ms later the spring is moving at about 5 units per second and a sample reports motion, but landed still returns true. A custom tween easing that crosses 1 before overshooting can also make the cached answer stale.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a successful instantaneous rest test is cached as a permanent result
- confidence: sure

## A dropped object subject stays strongly retained by replacement velocity
- where: src/values/motion/motions.ts:303 (lend)
- scenario: Cue a replacement spring for an object that has nonzero incoming velocity, then drop the subject and keep the replacement patch for later use. Releasing the subject clears its run and slot, but the patch still holds the object as a key in the loan Map. If the same object is met afresh later, the old replacement velocity is also added again.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts
- size: function
- cause: replacement velocity has no per-subject release
- confidence: sure

## Reentrant tween reads can disable the outer read's velocity
- where: src/values/motion/motions.ts:655 (read)
- scenario: A custom easing function calls read on a different, already initialized tween while computing the outer tween's easing value. The inner read exits and sets the shared slope flag to false. The outer sample then skips its slope calculation and returns zero velocity on a moving stretch.
- evidence: read
- severity: low
- fix: src/values/motion/easing/tweened.ts
- size: function
- cause: nested reads reset a shared boolean instead of restoring its previous value
- confidence: sure

## A nested duration callback can change another subject's stored value kind
- where: src/values/motion/motions.ts:255 (slot)
- scenario: Before cueing, initialize a numeric tween subject whose per-subject duration callback initializes a second subject with a one-element array value on the same patch. Both pass the axis count check. The nested initialization overwrites freshFlags after the numeric subject set it, so reading the numeric subject returns an array. The same scratch field is used by freshRun.
- evidence: read
- severity: low
- fix:
- size: function
- cause: scratch flags survive across a user callback that can initialize another subject
- confidence: sure

## A rejected cue can change how a running patch aims its next stretch
- where: src/values/motion/motions.ts:207 (cuedOn)
- scenario: Run a tween on a degree angle in one mix. Attempt to cue that same patch on a plain numeric channel in another mix with both target and subjects supplied. The cue throws for the conflicting options, but its compatibility check already cleared the patch's turns. Retarget the original voice from near 350° to 10° and it now takes the long route.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: compatibility checking installs channel configuration before cue validation succeeds
- confidence: sure

## Files read

src/values/motion/motions.ts

<!-- done: 6 findings, files read: 1 -->
