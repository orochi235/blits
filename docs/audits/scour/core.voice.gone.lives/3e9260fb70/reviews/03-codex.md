## Restoring a paged voice can replace the run of a live successor
- where: src/engine/voice/gone/revive.ts:359 (reviveVoice)
- scenario: Cue a described tween, give subject 'a' a set, end the voice, and cue the same tween instance again. Give 'a' a different set on the successor and let the first voice page out. Use a history reviver that returns the existing spec for that descriptor. Preparing and projecting a time before the first voice left restores its archived run into the tween that the successor is still using. The next live sample can see the old set, and the historical projection should have left the successor's run intact.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: design
- cause: archived runs installed into a motion patch without isolating its live owner
- confidence: sure

## A frame read inside a pause can miss a released subject life
- where: src/engine/voice/gone/lives.ts:172 (pageLives)
- scenario: Use a store that returns all frame records and the documented latest-at-or-before-time record plus later records for the released stream. Pause a mix containing a tween and keep syncing. Set 'a' to 5 and probe it in a frame before its first drop. Set and probe it again at 8, then drop it again in another frame. Let those frames page while the mix is paused. Preparing the paused timestamp and projecting the numbered frame before the first drop loads only the last released record at that time. The earlier run with 5 is unavailable, so the projection uses the second life and filters out its later set, instead of reading 5.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/paging.ts
- size: design
- cause: releases split by frame but the load contract only retains one record at the paused timestamp
- confidence: sure

## Out-of-order scheduled changes can restore the wrong stretch
- where: src/engine/voice/gone/lives.ts:438 (prune)
- scenario: On a running tween, schedule sets for voice times 400, 300, and 200 in that order, from mix times 20, 40, and 60. Keep probing until the first three stretches have paged and the 400 stretch remains current. The 200 stretch is keyed at mix time 60 and the 300 stretch at mix time 40. A store returning the documented latest record at or before 350 and every record after it returns the record at 60, which contains the initial and 200 stretches, omitting the active 300 stretch. Preparing and projecting 350 therefore reads the 200 stretch when it should read the 300 stretch.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/unpage.ts
- size: design
- cause: the store's latest write-time record need not contain the stretch active at the read's voice time
- confidence: sure

## An unread replacement subject loses its inherited velocity when the voice is paged
- where: src/engine/voice/gone/revive.ts:217 (packVoice)
- scenario: With lanes off, cue a described zero-velocity glide that replaces a moving tagged glide for a named subject. End the replacement without probing the subject and let the voice page out. Prepare and project a time while it was active, then probe the subject. The replacement's velocity is still in its original motion patch's loan store and was never materialized as a run. A reviver that builds a fresh glide starts it at zero velocity. The same historical probe while the voice is kept in memory uses the inherited velocity.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: function
- cause: voice packing captures numbered runs but omits unapplied replacement velocities
- confidence: sure

## Dropping an unread replacement subject erases its pre-drop velocity from history
- where: src/engine/voice/gone/lives.ts:95 (release)
- scenario: With lanes off, cue a zero-velocity glide replacing a moving tagged glide for named subject 'a'. Advance without probing 'a', then drop it. A historical projection to a time between the replacement cue and the drop now probes a zero-velocity glide. Before the drop the same projection uses the inherited velocity, which belongs to the subject's life at that frame. Release forgets the loan and exits without saving a run because the subject was never numbered.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: design
- cause: the unnumbered life has no release record for its unapplied loan
- confidence: sure

## Released subjects can stay strongly held after a retained patch's voice leaves history
- where: src/engine/voice/gone/lives.ts:104 (release)
- scenario: In a mix with a short history window and no store, probe and drop many distinct object subjects on a glide, end the voice before those releases expire, and retain the glide patch. Keep syncing until the voice and its releases are outside the history window. The transport expires releases only on playing patches, so the patch's released array still strongly holds every subject and run indefinitely. Those references should be shed once history can no longer use them.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/transport.ts
- size: function
- cause: release expiry is tied to active patch use
- confidence: sure

## Files read

src/engine/voice/gone/lives.ts
src/engine/voice/gone/revive.ts

<!-- done: 6 findings, files read: 2 -->
