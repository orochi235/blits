## Playback uses an independent clock to drive the mixes
- where: site/src/explainers/kit/playhead.ts:81 (Playhead.sync)
- scenario: Normal playback accumulates RAF deltas in Playhead, then Player advances a separate synthetic wall timestamp in fixed steps. A debugger-held or slowed mix still receives sync calls driven by those external clocks. CLAUDE.md requires the mix or its transport to own playback time, with the host passing the frame timestamp to sync.
- evidence: read
- severity: high
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: playhead and player both maintain host time
- confidence: sure

## Mixes in the same explainer have independent transports
- where: site/src/explainers/kit/player.ts:122 (Player constructor)
- scenario: Open an explainer with a ledger or a comparison twin. The main, solo and twin mixes are created independently, so a debugger clock operation on one mix has to be approximated afterward with separate seeks. CLAUDE.md requires several mixes in a demo to share a transport.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts
- size: design
- cause: mix construction omits shared transport
- confidence: sure

## Once playback stops before a debugger-slowed mix reaches the end
- where: site/src/explainers/kit/playhead.ts:92 (Playhead.sync)
- scenario: Select once, slow or hold the mix in the panel near the end, then let a RAF delta carry the requested time over the duration. Player.at follows the mix back to an earlier frame, but sync returns ended from the original request, so Explainer stops before the displayed run ends.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: completion follows requested time rather than the returned frame
- confidence: sure

## A repeat can skip an entire pass and its events
- where: site/src/explainers/kit/playhead.ts:84 (Playhead.sync)
- scenario: On a slow frame the host crosses the loop or boomerang turning point before the player has reached it. For a 1000 ms run at 950 ms with a 120 ms RAF gap, loop seeks straight to 70 ms and boomerang goes straight back to 930 ms. An event at 980 ms is never run for that pass, and the mix never reaches its end.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the final folded position is played
- confidence: sure

## A debugger seek can make ordinary scrubbing request expired history
- where: site/src/explainers/kit/player.ts:371 (Player.back)
- scenario: After playing the start, seek sufficiently far forward in the debugger and let the player follow. The mix advances its retention floor, but the player still has the original frame-zero sequence. Drag the timeline to zero and back asks the mix for that expired frame, which throws instead of selecting a reachable frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: saved sequence numbers are mistaken for retained frames
- confidence: sure

## A debugger-slowed run leaves its solo ledger ahead of the main mix
- where: site/src/explainers/kit/player.ts:254 (Player.step)
- scenario: On a ledger scene set the main mix to half speed using the panel. After a follow aligns the solos, the main clock can cross into the next frame on the next half-step while the solos advance a full step. That step takes the normal read path with no alignment, so the displayed solo contributions come from a later mix time than the folded pose.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts
- size: design
- cause: reconciliation runs only when the main clock falls outside the requested frame
- confidence: sure

## Paused debugger seeks to the same clock time leave the displayed pose stale
- where: site/src/explainers/kit/player.ts:215 (Player.moved)
- scenario: Pause playback and use the debugger to seek by frame across a rate-zero interval where a voice was retargeted or its weight changed. onSeek sets sought, but moved returns null when the seek leaves the same now, so the paused display does not read the restored state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: change detection uses clock time alone
- confidence: sure


## A cut scheduled beyond a shorter song suppresses its end marker
- where: site/src/explainers/kit/player.ts:147 (Player constructor)
- scenario: In Score, choose a fast tempo and set the cut near the top of its allowed range, which is based on the longest possible song. The cut is beyond this configuration's duration. The player waits until that event's frame to announce end, but playing once or scrubbing to the end never gets there.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: last event is considered even when it is outside the run
- confidence: sure

## The first sync under a debugger hold can run a scene event early
- where: site/src/explainers/kit/player.ts:241 (Player.step)
- scenario: Hold the mix just before a Score cut while the explainer is still playing. Acquiring the hold wakes the transport without calling the mix's onWake listener. The next Player step executes the cut before attempting sync, then discovers that the clock did not advance. The voice has already been faded on the held frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cached hold state is checked before actual clock movement
- confidence: sure

## A debugger branch can permanently drop scheduled scene actions
- where: site/src/explainers/kit/player.ts:300 (Player.due)
- scenario: Play Score past its cut, scrub back before the cut, then make a debugger change that branches the tape and removes the future fade call. Play through the cut again. The player treats that frame as already reached and skips the unflagged event, leaving line 2 uncut.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: furthest displayed frame is used as proof that a call remains on the tape
- confidence: sure

## Writing an absent voice's rate or weight changes other solo runs
- where: site/src/explainers/kit/inert.ts:7 (inert)
- scenario: A ledger scene's event assigns a rate or weight to one handle. Solo invocations for other voices assign that value to the shared inert handle. Later event code that reads another absent handle's weight or rate gets the value written for the first voice, including across players, and may update the real solo voice on that basis.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the shared no-op handle has mutable data properties
- confidence: sure

## A failed twin setup leaves the main player attached
- where: site/src/explainers/kit/players.ts:35 (usePlayers)
- scenario: A comparison scene factory throws for a config after the main player has been created and attached, or the twin player rejects a cue. The effect exits before returning its cleanup, so the main mix remains listed and its attachment remains registered.
- evidence: read
- severity: low
- fix:
- size: function
- cause: effect cleanup is registered only after both players are constructed
- confidence: sure

## A failed scene setup leaves partially created mixes listed
- where: site/src/explainers/kit/player.ts:123 (Player constructor)
- scenario: A scene cue is rejected after mix creation, or a scene's attach or events callback throws after some mixes have been made. Construction exits without a player for the caller to close, leaving the created mixes registered and any completed attachment active.
- evidence: read
- severity: low
- fix:
- size: function
- cause: construction acquires resources without unwinding on failure
- confidence: sure

## An attachment cleanup error prevents mix teardown
- where: site/src/explainers/kit/player.ts:156 (Player.close)
- scenario: An attachment close callback throws. Player.close has already set closed and exits before unregistering any mix, so a retry skips teardown. If the failing player is the main one, the hook also never closes the twin.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/players.ts
- size: function
- cause: teardown short-circuits at the first exception
- confidence: sure

## A debugger seek can leave the playhead outside the timeline bounds
- where: site/src/explainers/kit/playhead.ts:104 (Playhead.moved)
- scenario: Seek the mix past the explainer's duration in the debugger. The returned frame is outside the timeline and moved sets the slider time directly to that value. A seek through Playhead.seek can do the same when it follows a pending debugger seek, even though it clamps the input before calling the player.
- evidence: read
- severity: low
- fix:
- size: function
- cause: debugger-derived time bypasses the timeline clamp
- confidence: sure

## Files read

site/src/explainers/kit/inert.ts
site/src/explainers/kit/player.ts
site/src/explainers/kit/players.ts
site/src/explainers/kit/playhead.ts

<!-- done: 15 findings, files read: 4 -->
