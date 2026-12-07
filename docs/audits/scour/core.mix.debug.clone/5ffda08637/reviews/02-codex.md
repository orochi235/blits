## A fallback reads state getters twice and can record a value that native cloning would never see
- where: src/engine/mix/debug/clone.ts:16 (clone)
- scenario: Clone an object with an enumerable getter that returns an incrementing counter, followed by a property holding a Map. The fast pass invokes the getter, hits the Map and restarts in structuredClone, which records the second value and invokes the getter's side effect twice.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: speculative property reads before whole-object fallback
- confidence: sure

## The clone fast path accepts proxies that structuredClone rejects
- where: src/engine/mix/debug/clone.ts:97 (copied)
- scenario: Clone a reactive Proxy around a shallow plain object or array. Its prototype and keys pass the fast path, so the copy succeeds and traps can run, even though native structuredClone rejects the proxy. Add a deeply nested value and the same state can suddenly throw when the path falls back.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: prototype checks cannot establish native clone eligibility
- confidence: sure

## Resizable buffers can lose length tracking when their public flag is shadowed
- where: src/engine/mix/debug/clone.ts:172 (clonedView)
- scenario: Define an own resizable property with value false on a resizable ArrayBuffer and clone an object containing the buffer and a length-tracking view. Resizing the cloned buffer leaves the cloned view at its original length because the fast path reconstructed a fixed-length view. Native cloning preserves the view's tracking.
- evidence: read
- severity: low
- fix:
- size: function
- cause: public properties used for internal buffer flags
- confidence: sure

## One large clone permanently grows the module's scratch arrays
- where: src/engine/mix/debug/clone.ts:19 (clone)
- scenario: Clone a large flat log of small records, let it go and resume cloning small records. Object references are cleared, but both module-global scratch arrays retain their high-water length and backing storage for the lifetime of the module.
- evidence: read
- severity: low
- fix:
- size: function
- cause: scratch capacity is retained without a bound
- confidence: sure

## A bounded log can be reported as leaking at a slow mix rate
- where: src/engine/mix/debug/drivercheck.ts:283 (checks)
- scenario: Use the default frame count and a rate of 0.01 with a driver that keeps one sample per frame for the last 1000 mix milliseconds. Warm-up stops at 2400 frames, after 384 mix ms, and the next sample is taken at 768 mix ms. The 1000 ms window is still filling, so its count nearly doubles and the checker reports growth for a bounded driver.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: growth is checked even when the warm-up time was never reached
- confidence: sure

## Pause checking misses an erroneous append to an otherwise quiet cumulative log
- where: src/engine/mix/debug/drivercheck.ts:214 (checks)
- scenario: Return a cumulative log that is empty throughout straight playback but appends one event when the mix first pauses. The baseline never grows, so the checker treats it as per-frame output and uses the log after the erroneous append as the paused reference. The remaining paused frames all pass.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/outputs.ts
- size: design
- cause: output semantics inferred from observed growth
- confidence: sure

## Forward seek can replay calls beyond the intended frame while paused
- where: src/engine/mix/debug/drivercheck.ts:94 (run.seek)
- scenario: A restoring driver runs at rate zero and records a host call after the intended forward seek frame, at the same mix time. The double-seek check seeks forward by that shared mix time. Numeric seek replays calls up to that time inclusive, including the later call, and can report a mismatch against the earlier reference frame for a correct driver.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame identity lost when seeking forward by mix time
- confidence: sure

## A short scene can completely skip the double-seek comparison
- where: src/engine/mix/debug/drivercheck.ts:328 (seeksAgain)
- scenario: Set frames to 1, which is explicitly allowed. The second seek pair targets frame zero twice because eighth, quarter, half and on are all zero. A regression specific to a back-then-forward seek with no intervening frame goes unchecked.
- evidence: read
- severity: low
- fix:
- size: function
- cause: rounded frame targets coincide
- confidence: sure

## Copying a pose with an unsupported channel breaks aliases among the supported channels
- where: src/engine/mix/debug/frame.ts:41 (copyPose)
- scenario: A pose exposes the same vector under two channel keys and also exposes a function-valued channel. Full cloning fails and the fallback clones each vector independently. A watcher receives different objects for the two keys, unlike the original pose and the normal clone path, and changes through one key are no longer visible through the other.
- evidence: read
- severity: low
- fix:
- size: function
- cause: each fallback channel gets a separate clone graph
- confidence: sure

## Fallback snapshots discard enumerable array properties and fill holes
- where: src/engine/mix/debug/outputs.ts:19 (plainCopy)
- scenario: Return a sparse array with a function element that forces fallback and an enumerable status property. If only status differs between the standalone and shared runs, the checker sees equal snapshots because the fallback discards status. It also converts holes to own undefined entries, which same distinguishes from holes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fallback arrays are reconstructed by index instead of enumerable own keys
- confidence: sure

## Baseline compression drops output differences that live outside array indices
- where: src/engine/mix/debug/outputs.ts:109 (extends_)
- scenario: A driver returns Object.assign([1], { status: 'ready' }) each frame, with identical output on the two run modes. The baseline accepts the array and reconstructs it with slice, dropping status. Comparison against the shared run's intact snapshot reports a difference starting at frame zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: prefix comparison and reconstruction ignore named array properties
- confidence: sure

## Baseline compression replaces past array holes with later explicit undefined entries
- where: src/engine/mix/debug/outputs.ts:110 (extends_)
- scenario: Return a sparse one-slot array on frame zero and fill the slot with undefined on frame one, identically in both run modes. The prefix test sees undefined at both indices and discards the sparse snapshot. At frame zero the reconstructed baseline has an own entry while the standalone and shared snapshots originally both had a hole, so the checker reports a difference.
- evidence: read
- severity: low
- fix:
- size: function
- cause: prefix comparison ignores presence of indexed properties
- confidence: sure

## Class-based scenes can throw before the checks run
- where: src/engine/mix/debug/drivercheck.ts:130 (checkDriver)
- scenario: Pass a DriverScene class instance with a frames getter that returns a private field. The getter runs with the Object.create wrapper as its receiver and throws a private-brand TypeError, even though reading scene.frames directly works. The same issue affects tape and restores accessors.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scene accessors run with a different receiver
- confidence: sure

## Size checking copies the entire output history on frames where it only uses the clock
- where: src/engine/mix/debug/drivercheck.ts:283 (checks)
- scenario: Give a driver a size method and an output array that grows by one record per frame. At slow rates the size check can run thousands of frames beyond the ordinary comparison window. It deep-copies each successive log despite discarding every result, making the extra size check quadratic in the number of frames.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame work and output sampling are coupled
- confidence: sure

## Driver snapshots keep live shared memory instead of the bytes observed on that frame
- where: src/engine/mix/debug/outputs.ts:7 (snapshot)
- scenario: A driver returns a Uint8Array backed by a SharedArrayBuffer and updates its bytes in place each frame. Native cloning of the backing buffer creates another wrapper over the same storage. Every earlier snapshot therefore shows the latest bytes. A correct driver can be reported as differing when its shared-transport run starts at the initial byte value but the standalone baseline already reflects the final frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: native shared-buffer cloning preserves live storage
- confidence: sure

## Files read
src/engine/mix/debug/clone.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/frame.ts
src/engine/mix/debug/outputs.ts

<!-- done: 15 findings, files read: 4 -->
