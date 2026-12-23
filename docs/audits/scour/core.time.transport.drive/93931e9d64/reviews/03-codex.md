## Retrying a failed held sync advances the drive's host clock twice
- where: src/engine/time/transport/drive.ts:28 (driven)
- scenario: Keep a reverse drive at the floor with a future tape call, as in the held-start test in test/engine/time/transport/drive.test.ts. Cue two host-pinned starts due at 1000 and 1020 before reversing. Sync at 960, then let a reduce callback throw once in the held move at 1000. Since mix time did not change, cutShort restores last to 960, but drive.wall still includes the extra 40 ms. Retrying sync(1000) counts those 40 ms again and can start the second voice early.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: sync rollback omits drive state
- confidence: sure

## A start due on the sync that reaches the reverse floor waits an extra frame
- where: src/engine/time/transport/drive.ts:50 (driven)
- scenario: Use the held-start setup in test/engine/time/transport/drive.test.ts with a pin at host time 1000 and a later tape call to retain the drive. Make the first reverse sync at 1000, with enough time elapsed to hit the floor. The seek restores the exact floor frame and leaves the voice pending. The host pin is already due, but only the unchanged-time branch checks pins and moves waiting voices. A second sync is needed to start the voice at the floor.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: held-start processing is skipped after a moving seek
- confidence: sure

## Files read

src/engine/time/transport/drive-host.ts
src/engine/time/transport/drive.ts

<!-- done: 2 findings, files read: 2 -->
