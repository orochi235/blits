## A detached mix reports host timestamps from syncs it never received
- where: src/engine/mix/mixer.ts:569 (Mixer.timestamp)
- scenario: Sync a shared transport at 100, drop one member, and sync the transport again at 200. The dropped mix still stands at its drop time, but its timestamp reads 200. Its last sync was at 100, already retained as droppedTimestamp.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: timestamp reads the live shared clock after drop
- confidence: sure

## Touch wakes listeners before the tape records the change
- where: src/engine/mix/mixer.ts:827 (Mixer.touch)
- scenario: After a sync on a mix with a tape, register an onWake listener that cues a voice to respond to the next external-input change. A touch runs the listener synchronously through stir before recording itself, so the tape stores the listener's cue ahead of the touch that caused it. If the listener also syncs, the touch is stamped in that later frame. The touch should be recorded in its original frame before notifying listeners.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: touch lacks the wake deferral used by cue and mute
- confidence: sure

## A member's ordinary role tag prevents it from joining a blend
- where: src/engine/mix/mixer.ts:614 (Mixer.blend)
- scenario: Make a mix with roles: ['lighting'], then pass two BlendMember objects tagged ['lighting'] to blend. The member tags are supported and the blend promises its own common role, but roleOf treats the tag as a conflicting second role and throws before cueing the alternatives. The generated blend role should own folding while the member tags remain available for filtering.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: design
- cause: synthetic blend role goes through ordinary role-tag inference
- confidence: likely

## Reading inert after a drop re-subscribes the mix to input wakes
- where: src/engine/mix/mixer.ts:784 (Mixer.inert)
- scenario: Sync a mix with a frozen voice weighted by a level, drop it from its transport, and then read its inert property. The mix is still restful, so the read registers it with the level again after drop removed its registration. Changing the level calls the detached mix's onWake listeners and wakes its former transport. A detached mix should stay unsubscribed.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the sleep registration has no dropped-mix guard
- confidence: sure

## Mutating reused fade options rewrites recorded mute calls
- where: src/engine/mix/mixer.ts:819 (Mixer.mute)
- scenario: On a mix with a tape, call mute with a reusable options object containing over: 200. Later change the object's over to 0, then seek back before the mute and play across it. The recorded call reads the object again and cuts the voices immediately, although the live call faded them over 200 ms. Each tape entry should retain the fade settings from its own call, as Handle.fade does.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: replay closure captures the caller's mutable options object
- confidence: sure

## Dropping a paused mix changes when it first reached its stop time
- where: src/engine/mix/mixer.ts:719 (Mixer.when)
- scenario: Pause a shared transport at host and mix time 100, then sync at host time 200 with the rate still zero. Drop a member. Its when(100) now returns 200, though it first read 100 at host time 100 and the retained pace still knows that. Dropping the mix should preserve the earliest timestamp at which it reached its final reading.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the final time is special-cased to the drop timestamp even after a plateau
- confidence: sure

## Files read
src/engine/mix/mixer.ts
src/engine/mix/touch.ts

<!-- done: 6 findings, files read: 2 -->
