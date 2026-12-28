## Watching a mix bypasses its existing read wrappers
- where: src/engine/mix/debug/tap.ts:168 (tap)
- scenario: Install a type-correct pull wrapper like the one in apps/stress/test/timeline.test.ts that calls the original pull and adjusts the output column. Subscribe to the mix and call pull again. The tap calls the prototype implementation directly, so the host stops getting the wrapper's output during the subscription. The same substitution bypasses own probe and drain methods.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts, src/engine/lanes/pull/pull.ts, src/engine/mix/mixer.ts
- size: design
- cause: interception replaces the public method and calls the prototype
- confidence: sure

## A held step can skip waking a sibling when the first mix drops itself
- where: src/engine/mix/debug/hold.ts:125 (stepBy)
- scenario: Hold a shared transport with two mixes whose wake listeners repaint them. Have the first listener drop its own mix when the debugger steps. The final stir loop calls that listener synchronously, and dropping the first mix splices the member array. The loop skips the second mix, so its listener misses the step even though its clock advanced.
- evidence: read
- severity: medium
- size: line
- cause: iterating a live member array across wake callbacks
- confidence: sure

## A failed hold acquisition discards clock calls accepted from the host
- where: src/engine/mix/debug/hold.ts:238 (hold)
- scenario: Rebase a synced mix, then take a hold. Acquisition syncs to consume the rebase. A booker's clock callback sets the host rate to 2 and then throws, as the callback in the pending-rebase failure test can do. The rate write successfully queues because the callback is host code, but acquisition clears the entire queue and restores only the ramp pending before the hold. After the exception the host has its clock back and its accepted rate write has vanished.
- evidence: read
- severity: low
- size: function
- cause: acquisition rollback drops accepted deferred calls
- confidence: sure

## The reported sample time can disagree with the pose read ahead
- where: src/engine/mix/debug/watch.ts:170 (register)
- scenario: On a transport with a tape, start ungridded, sync at 0, 50, and 100, set a 20 ms grid at 100, then seek back to 50. Ask the watched entry for sampledAt(135) and read(subject, 135). The seek cuts the live grid line, so sampledAt returns 135, while read projects ahead, replays the grid write, and samples at 120. The reported time should identify the sample the inspection actually read.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: design
- cause: sample time consults only the live grid line
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 4 findings, files read: 4 -->
