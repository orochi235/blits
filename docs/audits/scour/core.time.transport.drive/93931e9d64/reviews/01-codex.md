## A host-time start misses the sync that first holds the drive at the history floor
- where: src/engine/time/transport/drive.ts:50 (driven)
- scenario: Cue a voice with a future numeric host start on a paced, taped mix. Keep the cue in history at the floor and record a later weight write so the drive stays active after rewinding. Make the first reverse sync land exactly on the retained floor frame at the host timestamp of the pending start. The seek restores the floor frame with the voice still pending, and the due-pin check runs only on a later sync. The start should land in the first held frame whose host time reaches it.
- evidence: read
- severity: medium
- size: function
- cause: due pins are processed only when the sync begins and ends at the same mix time
- confidence: sure

## Retrying a failed held sync counts the same host interval twice
- where: src/engine/time/transport/drive.ts:28 (driven)
- scenario: Keep a taped drive held at the history floor with a recorded call ahead. Give a member a pending host-time start and stir it. If its reduce callback throws once while the held sync moves that member, the transport's error recovery restores the previous host timestamp because mix time did not change. Retrying at the same timestamp adds the interval to the drive wall again, so a pin due in that extra interval can start early.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: sync recovery restores the timestamp without restoring the drive wall
- confidence: sure

## Files read

src/engine/time/transport/drive-host.ts
src/engine/time/transport/drive.ts

<!-- done: 2 findings, files read: 2 -->
