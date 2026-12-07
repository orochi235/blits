## A call just before a step misses that step
- where: packages/rapier/src/world.ts:146 (applyLog)
- scenario: With 16 ms steps, sync to mix time 15.99 ms, call impulse on an existing body, then sync to 16 ms. The 16 ms step skips the impulse and the 32 ms step applies it, although the 16 ms step is the first one after the call. The same cutoff delays adds and drops.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: design
- cause: replay tolerance shifts the live event boundary
- confidence: sure

## A failed collider creation can apply an earlier impulse twice
- where: packages/rapier/src/world.ts:185 (step)
- scenario: Queue an impulse on a live body and then an add whose collider creation throws. On the next attempt to step the same state, the first impulse runs again. Removing the partially built body does not undo earlier entries, and the time cursor only advances after a successful world step.
- evidence: read
- severity: low
- fix:
- size: design
- cause: partial log application without a committed cursor
- confidence: sure

## A hold discards an impulse on the hand-back step
- where: packages/rapier/src/world.ts:185 (step)
- scenario: While a body is held by an authored pose, switch its simulated weight back on and call impulse between frames to launch it as it is released. The next step applies the impulse and then places the body using the prior frame's hold. Placement overwrites linear velocity, so the released body leaves with only the hold velocity.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: impulse applied before held velocity is restored
- confidence: sure

## Reduced motion bypasses the catch-up limit
- where: packages/rapier/src/physics.ts:174 (world patch step)
- scenario: Set reduce to true and maxDt to 100, then sync after a two-second idle period. With the default tick the loop runs about 120 Rapier steps instead of the six that the same physics settings produce at full motion. A long suspension can stall the UI on resume.
- evidence: read
- severity: medium
- size: function
- cause: Infinity fallback uses the full elapsed gap without applying maxDt
- confidence: sure

## A zero step interval hangs reduced-motion sync
- where: packages/rapier/src/physics.ts:174 (world patch step)
- scenario: Construct physics with stepMs: 0 and reduce: true, sync once to initialize the world, then sync at a later time. The core treats zero as disabling fixed steps and sends Infinity. The fallback loop never advances its computed step end and runs forever.
- evidence: read
- severity: medium
- size: function
- cause: manual fixed-step loop accepts a zero interval
- confidence: sure

## A nearby earlier frame can supply the controls for a later step
- where: packages/rapier/src/physics.ts:322 (step)
- scenario: With 16 ms steps, sync at 15.99 ms with a drive off, turn it on, then sync at 16 ms. The first frame takes no step. The second takes a step but treats its new readings as a duplicate and skips recording them. The world looks up its controls at 15.984 ms and uses the earlier frame instead of the frame that takes the step.
- evidence: read
- severity: medium
- fix: packages/rapier/src/frames.ts
- size: design
- cause: time tolerance conflates distinct control samples
- confidence: sure

## Switching branches with the same first timestamp leaves the wrong control history selected
- where: packages/rapier/src/tape.ts:44 (madeSince)
- scenario: Two tape branches start with different drive changes carrying the same host-time stamp, which the core stamp implementation permits across branches. Switch between them at the fork. Before replay, the next stamps compare equal so there is no detected switch. After replay, the first played stamp still matches the old next stamp and the driver can reuse the old branch's force.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts, src/engine/history/tape/tape.ts
- size: design
- cause: comparing entry timestamps as branch identities
- confidence: likely

## A forward seek after switching branches can step with the previous branch's controls
- where: packages/rapier/src/physics.ts:226 (seek listener)
- scenario: Keep two tape branches whose force histories differ. Seek to the fork, switch to the alternate branch, and seek forward along it before calling step. The seek listener replaces the remembered tape position with the post-seek position, so the only path that swaps frame histories never sees the branch switch. A world read can step using the abandoned branch's forces, goals and holds.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: branch reconciliation only runs during the frame loop
- confidence: sure

## Wrapping an already wrapped physics store drops the outer worlds' frame records on load
- where: packages/rapier/src/store.ts:26 (physicsStore)
- scenario: A shared helper wraps a store and a transport's setup calls physicsStore on it again. The outer wrapper accepts and pages a physics mix's records, but on prepare the inner wrapper removes their host records before the outer wrapper can restore them. A seek past memory can replay without its recorded forces and goals.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: wrapping is not idempotent
- confidence: sure

## Turning reduced motion off repeats physics steps already taken
- where: packages/rapier/src/physics.ts:170 (world patch step)
- scenario: Supply a live reduce callback, let the mix advance several intervals while it returns true, then turn it off. The manual reduced-motion loop advances the Rapier world, but the mix's fixed-step counter stays where it was. When fixed steps resume, the finite-dt path integrates the already played intervals again, making a body fall farther than the elapsed time warrants.
- evidence: read
- severity: medium
- size: function
- cause: finite steps do not check the world's integrated time
- confidence: sure

## A body probe in a transport seek listener can show the pose from before the seek
- where: packages/rapier/src/physics.ts:190 (simulated patch)
- scenario: Register a transport onSeek listener that probes a falling body to redraw it immediately. Seek backward after it falls. Transport listeners run before the driver's mix listener sets stale. Unlike sim.world(), the simulated patch's read path does not check whether the transport advanced to a new frame without playing time, so it can return the old Rapier pose.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek detection differs between world and pose reads
- confidence: sure

## Files read

packages/rapier/src/channels.ts
packages/rapier/src/index.ts
packages/rapier/src/physics.ts
packages/rapier/src/rapier.ts
packages/rapier/src/store.ts
packages/rapier/src/tape.ts
packages/rapier/src/world.ts

<!-- done: 11 findings, files read: 7 -->
