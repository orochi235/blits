## Different names and tags can share a departure bucket and lose their query matches
- where: src/engine/voice/gone/departed.ts:260 (keyOf)
- scenario: Cue and forget same-channel voices with no tags, then a voice named "beat" tagged "accent", then repeat the first cue. Give both untagged voices the name "beat\u0000accent". The keys collide. If the tagged voice's marks lie between the other two voices' marks, the index drops it, so a later query for name "beat" or tag "accent" finds no match.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unescaped delimiters in a bucket key
- confidence: sure

## A long-lived motion keeps every recent release indefinitely after churn stops
- where: src/engine/voice/gone/lives.ts:53 (release)
- scenario: On a mix with a short history window and a motion voice that stays live, probe and drop many subjects within that window. Keep syncing and probing one remaining subject without dropping it. The released runs still retain all the dropped subjects and their stretches after the history window has passed. With a history store, those runs also never page out while the voice remains live.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: release expiry runs only on another successful release or when the entire voice pages out
- confidence: sure

## Reloaded stretches can attach to the wrong motion life after a same-frame drop
- where: src/engine/voice/gone/lives.ts:220 (restretch)
- scenario: Drop a motion subject, then probe and retarget it in the same transport frame. Let the old stretches of the new run page out under that frame, then prepare a read back to a later frame that still showed the new run's early motion. Reload gives the old stretches to the released life because their paging frame equals the release frame. The live run starts at its first unpaged stretch and the historical read loses the preceding trajectory.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: design
- cause: a transport frame does not distinguish subject lives within that frame
- confidence: sure

## Paging a voice drops the remaining send log of a subject that already left it
- where: src/engine/voice/gone/revive.ts:148 (pageSends)
- scenario: Probe a stateful patch that sends from its steps, then drop the subject shortly before the described voice retires. The dropped record survives in the packed voice's leavings, but its key has been removed from the current-subject index that pageSends walks. Prepare and seek to a frame before the drop. The reconstructed record lacks the in-memory tail of its send log, so stepping across already-sent ticks can send those events again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: send paging skips records in the voice's leavings
- confidence: sure

## Pausing an owner can erase a child's future mark from next queries
- where: src/engine/voice/gone/departed.ts:200 (pass)
- scenario: Keep an owner alive with a looping child, then cue three same-name siblings with future starts at owner times 100, 200 and 300 and cancel them before they start. Pause the owner before 100 and let another voice depart. The three starts now map to infinity, so pass stops retaining them for next and the middle sibling loses its only index entry. Resume and query next start after 100 but before 200. The index returns 300 even though 200 again lies ahead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pruning uses a snapshot of a clock that can resume
- confidence: sure

## A stored voice can still answer anchors after a seek removes its cue
- where: src/engine/voice/gone/departed.ts:109 (add)
- scenario: Cue a described voice named "beat" after the first frame, let it finish and page out, then prepare and seek to before its cue. On a new branch, cue a follower anchored after "beat" without recuing "beat". The seek parks the rebuilt voice and cuts its store records, but the departure has no frame provenance or rewind path. It still resolves the follower to the discarded future voice's end instead of waiting for a matching cue.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/history/tape/project.ts
- size: design
- cause: departed entries survive history cuts
- confidence: sure

## A revived pending voice loses live updates to its start anchor
- where: src/engine/voice/gone/revive.ts:248 (reviveVoice)
- scenario: Cue a described follower whose start follows a target's future end. Let the follower play, retire and page out. Prepare and seek back to a frame where the follower was still pending, then change the target's rate so its end moves. Ordinary cueing sets placing and the anchor follows the target. Revival leaves placing at its constructor default, so the restored follower keeps its old scheduled start.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: revival omits the start-anchor placement flag
- confidence: sure

## Forgetting a child while its owner is paused permanently moves its start mark
- where: src/engine/voice/gone/departed.ts:92 (add)
- scenario: Let a child start at owner time 100 and finish, pause its still-live owner at owner time 300, then let the child age out of history while the mix clock continues. The paused owner's clock inversion maps the child's start to the pause instant. The index converts that instant back to owner time 300 and stores it. After the owner resumes, a sibling anchoring to the departed child's start reads owner time 300 instead of 100.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: converting a mark through a paused clock loses its original owner time
- confidence: sure

## Files read

src/engine/voice/gone/departed.ts
src/engine/voice/gone/lives.ts
src/engine/voice/gone/revive.ts

<!-- done: 8 findings, files read: 3 -->
