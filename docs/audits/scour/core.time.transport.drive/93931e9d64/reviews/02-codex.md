## Retrying a failed driven sync advances the drive twice
- where: src/engine/time/transport/drive.ts:28 (driven)
- scenario: Record a call at mix time 150 that succeeds on its original run, then seek back to mix time 100 and set the drive rate to 1. Have the callback throw on its first replay attempt. A sync 60 ms later tries to reach 160. The seek rolls back to 100 and the failed sync restores the previous host timestamp, but the drive keeps its 60 ms advance. Retrying at the same timestamp targets 220 instead of 160.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: sync rollback restores the host timestamp without restoring the drive wall
- confidence: sure

## A host-time start can miss the sync that stops the drive at the history floor
- where: src/engine/time/transport/drive.ts:40 (driven)
- scenario: On a taped mix with a pace already installed, cue a voice in the initial frame for host timestamp 250. At host time 100, with mix time above the history floor, record a call and set rate to -1. Sync at host time 300 with the floor less than 200 mix ms away. The drive holds at the floor with host time already past 250, but the backward seek restores the voice as pending and bypasses the held-drive pin check. A second sync at 300 starts the voice even though no time has passed since the first sync.
- evidence: read
- severity: medium
- size: function
- cause: pending host starts are checked only when the mix time did not change
- confidence: sure

## Files read

src/engine/time/transport/drive-host.ts
src/engine/time/transport/drive.ts

<!-- done: 2 findings, files read: 2 -->
