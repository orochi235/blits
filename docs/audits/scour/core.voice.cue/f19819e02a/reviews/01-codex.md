## Replacing a span child can throw after removing it and installing the new motion's loan
- where: src/engine/voice/cue.ts:216 (take)
- scenario: Give a running span a custom fit and two children. Tag one named child, then enable a throw in the fit and cue an unanchored top-level spring that replaces that child's tag for all its subjects. The cue skips rehearsal and the new voice has no owner to trial-fit. Joining it installs the loan and retires the tagged child, whose retirement refits the span with the surviving sibling. The throw escapes after the donor has left and the new patch has been changed. The failed cue should leave both as they were.
- evidence: read
- severity: high
- fix: src/engine/voice/replaces.ts, src/engine/time/span-plan.ts
- size: design
- cause: replacement-triggered refits bypass cue rehearsal
- confidence: sure

## A copied setting loses shared state between keep owners
- where: src/engine/voice/sample-setting.ts:39 (keepAside)
- scenario: A patch uses one keep key for a small state object and a second keep key for a helper record that stores a reference to that same object. Its velocity callback updates the helper's reference and reads the first key. Both keys are initialized in normal play, where the update is visible through either key. Reading velocity through the copied setting clones each key separately, so the callback reads the old value through the first key and returns a different velocity. The copied setting should preserve the reference relationship while isolating both entries from the live state.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: kept values are cloned as separate graphs
- confidence: sure

## Spreading a blend selector's setting drops its frame gap
- where: src/engine/voice/sample-setting.ts:102 (SelectorSetting.dt)
- scenario: A blend signal forwards a snapshot with `{ ...setting }` to a function that reads `snapshot.dt`, for example to advance a smoothing accumulator by the gap. The spread type includes a numeric dt but the runtime value is undefined because dt is a prototype getter. The play setting deliberately exposes its lazy timing fields as own enumerable properties for this use. The selector should preserve its frame gap when copied too.
- evidence: read
- severity: low
- fix:
- size: function
- cause: lazy setting field is inherited
- confidence: sure

## Replacement velocity callbacks can change the mix during cue preflight
- where: src/engine/voice/replaces.ts:89 (takeover)
- scenario: Probe a tagged function-patch donor, then cue a spring replacing it. If the donor's velocity callback calls mix.cue to report or visualize the handoff, the nested cue succeeds. The replacement calls velocityUnder outside a read guard, whereas mix.velocity wraps the same call in readDepth. If the callback then throws, its nested cue survives the failed replacement. The nested mutation should be refused during the read.
- evidence: read
- severity: high
- fix: src/engine/mix/mixer.ts, src/values/motion/easing/velocity.ts
- size: function
- cause: direct velocity read bypasses the callback guard
- confidence: sure

## Replaying an arc reads later replacement velocities after earlier donors have left
- where: src/engine/voice/cue.ts:550 (recue)
- scenario: Give an arc two simultaneous enter springs replacing two separately tagged donors. Let the second donor be a sampled function patch whose velocity uses mix.probe on a separate subject animated by the first donor only. During the original cue, take reads both loans before removing either donor. When a tape seek replays the cue, each part has its own record, so the second loan is read after the first part has removed its donor. The probe can now return rest and the second spring starts at a different speed. Replay should see the same pre-cue mix as the original loan reads.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: replay splits a batched takeover into individual reads and writes
- confidence: likely

## Files read
src/engine/voice/cue.ts
src/engine/voice/replaces.ts
src/engine/voice/sample-setting.ts
src/engine/voice/writes.ts

<!-- done: 5 findings, files read: 4 -->
