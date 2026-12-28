## An unread subject brought back by two rewinds can stay faded before its fade
- where: src/engine/history/seek/restored.ts:193 (Restored.sort)
- scenario: Fade a never-probed subject out of a general voice, drop it, and rewind to between the fade and drop. Without probing it, rewind again to before the fade. The first rewind saved the negative record from the drop. The second rewind takes back the fade, but lazy restore still returns that negative record, so probing the subject skips the voice. It should meet the subject and render the voice. A direct rewind to before the fade discards the same negative record via `Leavings.at`.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/leavings.ts
- size: function
- cause: retained leaving loses the fade boundary
- confidence: sure

## A second rewind leaves future records of object subjects outside history expiry
- where: src/engine/history/seek/restored.ts:196 (Restored.sort)
- scenario: Keep an object subject in the host, probe it for the first time in a stateless voice, drop it, and rewind to between its first probe and drop. Rewind again to before its first probe without reading it, then branch and sync past the original drop and the history window. The object record was never queued for reclassification, so expiry never removes it and a later probe can reuse its old target or stagger answer. Repeat with host-retained objects and the voice keeps a record for each canceled life beyond history reach.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: only value keys are revisited for expiry
- confidence: sure

## Restored value-key leavings keep their records after the subject is dropped
- where: src/engine/history/seek/restored.ts:196 (Restored.sort)
- scenario: Probe and drop a batch of string-keyed subjects in a long-lived stateful voice, rewind to before the drops, then probe and drop those subjects again on the new branch. Sync past the history window without another rewind. Every original record and its snapshots still sit in `standing`, even after paging or expiry removes the new leavings. Dropping those subjects and aging out the history should release their old records.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: consumed entries remain strongly referenced by the rewind worklist
- confidence: sure

## Files read

src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/restored.ts

<!-- done: 3 findings, files read: 3 -->
