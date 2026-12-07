## A null event on the burst tag aborts the write and can erase particles already owed
- where: packages/quarks/src/drive.ts:259 (write)
- scenario: A patch sends null under the driver's tag before a valid burst for another subject. The generic argument to drain does not validate event payloads, so reading null.count throws after the queue was drained and whole rate particles were taken from the carry. The valid burst is lost, and a successful probe on the next write overwrites the old rate count. An invalid burst payload should add nothing while valid bursts and rate emission proceed.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unchecked event payload
- confidence: sure

## The write API promises an empty first rate write when elapsed time can already be owed
- where: packages/quarks/src/drive.ts:66 (Driver.write)
- scenario: Create the driver, attach a subject at 10 particles per second, advance an already synced mix by 100 ms, and call write for the first time. It emits one particle because played was sampled at creation on line 140. The interface should describe that baseline so callers can predict the first write.
- evidence: read
- severity: low
- fix:
- size: line
- cause: stale first-write documentation
- confidence: sure

## Exact carry silently stops emitting after splitter overflow
- where: packages/quarks/src/carry.ts:15 (twoProduct)
- scenario: A finite rate of 1e301 and a finite elapsed time of 1e-299 give a product of about 100, which passes the driver's positive finite-product check. SPLIT times the rate overflows, the error term becomes NaN, and the carry remains poisoned even after the host restores an ordinary rate. The finite product should increase carry without corrupting later writes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unscaled floating-point splitter
- confidence: sure

## Dropping a source stops after the first emitter if its mix was already removed
- where: packages/quarks/src/source.ts:76 (wire, source.drop)
- scenario: Create a source with two emitters on a shared transport, remove its mix with transport.drop, then call source.drop to clean up the particle integration. The first emitter detaches from the driver, but its binding calls mix.drop on a removed mix and throws. The loop never reaches the second emitter, so its binding and system stay registered. Source cleanup should detach all emitters even if one binding cleanup fails.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: teardown loop exits on the first error
- confidence: sure

## A subject that detaches in its position callback still emits and leaves live-captured values scaled
- where: packages/quarks/src/drive.ts:143 (emit)
- scenario: With capture set to write, the last subject on a system receives a burst with a speed multiplier of two. Its position callback detects that the target is gone, detaches the subject, and returns the last known position. The driver continues the emit using the removed binding and doubles startSpeed. Detach has already removed the system from the map that the write's cleanup traverses, so the doubled speed remains on the system. Detaching before birth should prevent emission and leave authored values intact.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: attachment can change during the position callback
- confidence: sure

## Generator scaling remains visible to the next subject's position callback
- where: packages/quarks/src/drive.ts:288 (write)
- scenario: Two subjects share a system whose authored startSpeed is 5. The first emits with a multiplier of two. The second computes its position from the system's startSpeed and sees 10, even though the first emit call has returned. Its position should be computed from the host's authored value of 5. The scaled values are supposed to be scoped to the individual birth operation.
- evidence: read
- severity: low
- fix:
- size: function
- cause: restoration delayed until the entire emission loop ends
- confidence: sure

## Live capture stops checking the world-space prerequisite after attachment
- where: packages/quarks/src/authored.ts:35 (capture)
- scenario: Attach a world-space system in write capture mode, then turn worldSpace off on the same system in a tuning panel. The next write validates its generators and continues sending world-coordinate positions to a local-space system. A translated emitter can put particles in the wrong place. The live capture path should reject the same unsupported coordinate mode as initial attachment.
- evidence: read
- severity: low
- fix:
- size: line
- cause: world-space check limited to construction
- confidence: sure

## Exact carry can hang when the particle count cannot advance by one
- where: packages/quarks/src/carry.ts:46 (take)
- scenario: A rate of 1e19 for 1000 ms gives an exactly representable carry of 1e22 particle-milliseconds. The initial n is 1e19, where n + 1 rounds back to n, and the carry reaches n times 1000. The increment loop therefore runs indefinitely before emission. An out-of-range count should be bounded or rejected without hanging the write.
- evidence: read
- severity: low
- fix:
- size: function
- cause: loop assumes unit increments are representable
- confidence: sure

## Dynamic burst tags leave empty registry entries for the life of a mix
- where: packages/quarks/src/drive.ts:108 (drainers)
- scenario: A long-lived mix creates short-lived drivers with per-effect burst tags, attaches their subjects, then detaches them and discards the drivers. Every distinct tag and its empty set remain in the mix's registry. The registry should release a tag when its last drainer goes away, and creating an unattached driver should not allocate a permanent tag entry.
- evidence: read
- severity: low
- fix:
- size: function
- cause: tag entries allocated eagerly and never pruned
- confidence: sure

## Files read

packages/quarks/src/authored.ts
packages/quarks/src/carry.ts
packages/quarks/src/channels.ts
packages/quarks/src/drive.ts
packages/quarks/src/index.ts
packages/quarks/src/source.ts

<!-- done: 9 findings, files read: 6 -->
