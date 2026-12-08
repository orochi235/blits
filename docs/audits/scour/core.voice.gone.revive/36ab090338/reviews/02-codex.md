## Paging a voice loses the step-send history of subjects it already dropped
- where: src/engine/voice/gone/revive.ts:160 (pageSends)
- scenario: A stateful patch sends an event for a subject, the host drops that subject before its next send, and the described voice later finishes and pages out. The final send entries are on the departed held record. Dropping removes the subject from the current keyed set, and leaving expiry archives the held record without its send log. A seek before the drop restores state without the send counts needed to distinguish events already sent from events to replay.
- evidence: read
- severity: medium
- fix: src/engine/history/leave-expiry.ts
- size: function
- cause: the final send-log flush visits only current subject records
- confidence: sure

## A restored motion throws when committing a change from an immutable store record
- where: src/engine/voice/gone/lives.ts:186 (unpack)
- scenario: An in-memory store returns frozen plain-data snapshots. Queue a timed change to a described motion voice, let the voice finish without probing the subject again, and page it out. Seek back to after the change was queued and before its due time. The restored run uses the frozen pending array directly, so the probe that reaches the change throws when commit shifts the queue.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: archived queue installed as mutable live state
- confidence: sure

## Revival can split a motion patch that two voices originally shared
- where: src/engine/voice/gone/revive.ts:264 (reviveVoice)
- scenario: Cue two overlapping described voices for different subjects using the same tween patch. Retarget the first voice’s subject while both are live. The live patch records the change against the newest voice’s id, and both voices read the shared run. After both voices page out, a descriptor factory that constructs a new tween per call gives each voice its own patch. Seeking to the overlap before the retarget and replaying applies the change only to the newest voice’s patch, so the first voice’s subject no longer retargets.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: design
- cause: serialized voice data carries no shared motion identity
- confidence: sure

## A revived voice that stays done can no longer archive new subject releases
- where: src/engine/voice/gone/revive.ts:315 (reviveVoice)
- scenario: Archive a described motion voice with a subject run, then prepare and seek to after its end but before the current in-memory window. The rebuilt voice stays done, so seek only assigns a paging owner to other voices that are still active. Drop the subject from this gone voice and advance until it pages again. The archived voice record now lacks the run, and the separate released stream never receives it because the rebuilt patch has neither its paging owner nor the voice id. A subsequent seek into the voice’s life loses the motion state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: revival restores run data but leaves the patch’s paging identity unset
- confidence: sure

## Seeking into a revived voice throws when its archived control log is immutable
- where: src/engine/voice/gone/revive.ts:299 (reviveVoice)
- scenario: An in-memory store returns frozen plain-data snapshots. Page out a described voice whose control log remains in the packed voice, then prepare and seek back into its lifetime. If no older control records were loaded for this voice, revival keeps the frozen array. Seek assigns to its length while restoring the voice and throws after starting the rewind.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: archive and live voice share a mutable control-log array
- confidence: sure

## Files read

src/engine/voice/gone/lives.ts
src/engine/voice/gone/revive.ts

<!-- done: 5 findings, files read: 2 -->
