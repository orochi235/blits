## A paused debugger can trigger the next scene event before its time
- where: site/src/explainers/kit/player.ts:207 (Player.step)
- scenario: Pause the main mix in the debugger on the frame before a fade event. When the explainer requests the next frame, the player runs the fade and advances reached before it syncs and discovers that the main mix stayed put. While paused, the fade has already changed the voice state even though the event frame was never reached.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: event dispatch precedes clock verification
- confidence: sure

## An event on the two-frame boundary runs twice
- where: site/src/explainers/kit/player.ts:209 (Player.step)
- scenario: Give a scene an event at 2 * FRAME. Frame 2 runs it, then frame 3 also runs it because 3 * FRAME - FRAME rounds below 2 * FRAME. A cue in that event creates two voices instead of one.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: line
- cause: independently rounded event interval boundaries
- confidence: sure

## Seeking before a subject's first probe displays its future pose
- where: site/src/explainers/kit/player.ts:334 (Player.read)
- scenario: Suppress probes for a subject until one second, play until it has a visible pose, then scrub to frame zero. The backward lookup finds no prior probe and leaves the future pose in the array, although frame zero originally showed the initial empty pose.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: line
- cause: empty historical lookup leaves stale pose
- confidence: sure

## The player creates unnamed mixes and immediately hides the ledger mixes
- where: site/src/explainers/kit/player.ts:104 (Player.constructor)
- scenario: Open a ledger explainer with the debug panel. The per-voice mixes are created without names and immediately removed from the panel, hiding the mixes that produce the ledger's solo values. The repository requires demo mixes to be named and listed.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: optional naming and immediate unlisting of solo mixes
- confidence: sure

## A scene that supplies a transport throws on its first frame
- where: site/src/explainers/kit/player.ts:231 (Player.step)
- scenario: Return { transport } from Scene.options. The constructor passes the transport into every mix, then the first frame calls mix.sync. Mixer.own throws because only the shared transport can sync or seek those mixes.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: shared transport accepted but driven through private-mix methods
- confidence: sure

## The explainer player maintains a clock apart from the mix
- where: site/src/explainers/kit/player.ts:64 (Player)
- scenario: In ordinary playback the explainer supplies a time from its animation loop, and the player advances its own synthetic wall by one fixed increment per requested scene frame. That clock schedules events and hidden intervals before the mix is even synced. The repository requires real frame timestamps to drive blits and playback, scrubbing, and timing to use the mix or transport clock.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/scene.ts, site/src/explainers/kit/Explainer.tsx
- size: design
- cause: playback driven by host-maintained time and frame counters
- confidence: sure

## A debugger jump bypasses the attachment's jump notification
- where: site/src/explainers/kit/player.ts:266 (Player.follow)
- scenario: Seek the Score explainer's mix from the debugger while a note is sounding. The sought branch of at and the paused moved path both call follow directly, so the attachment never receives moving(false) for the jump. In Score that notification is the path that hushes sounding voices and disables booking during a jump.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: debugger movement bypasses attachment lifecycle callback
- confidence: sure

## A debugger move can leave a visible frame labeled hidden
- where: site/src/explainers/kit/player.ts:278 (Player.follow)
- scenario: While the Time explainer shows its modeled hidden interval, use the debugger to seek back to a visibly active frame. The player updates k and probes at the new frame but leaves hidden true, so the drawing still receives the hidden flag for the old frame.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: line
- cause: follow does not update frame visibility
- confidence: sure

## Initial hidden frames cannot be scrubbed back to
- where: site/src/explainers/kit/player.ts:290 (Player.back)
- scenario: Set Time's Hide the tab at control to 0, play until the tab returns, then scrub to 0. There is no synced frame at or before the requested time, so back returns without moving the player or restoring the initial hidden pose.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: rewind requires a preceding synced frame
- confidence: sure

## Holding an earlier frame retains live pose and trace arrays
- where: site/src/explainers/kit/player.ts:187 (Player.frame)
- scenario: Save the Frame returned by at(0), then call at(FRAME). The saved frame still reports t = 0 but its poses and alone now refer to the later samples, and its history can include the later time. A caller drawing the saved frame uses inconsistent data.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: published frame arrays are mutated in place
- confidence: sure

## Recording keeps every sample even though the Scene contract caps the trace
- where: site/src/explainers/kit/player.ts:351 (Player.keep)
- scenario: Keep advancing a player with record enabled past 600 frames. Returned frames expose the last 600 samples, but every earlier values array is still retained and every seek filters the full accumulated trace. Player.at accepts times beyond the declared duration, so a long-running caller can grow this without a bound.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/scene.ts
- size: design
- cause: trace retention limit only applies to returned views
- confidence: sure

## A numeric timeline channel disappears if the voice starts late
- where: site/src/explainers/kit/player.ts:408 (coursesOver)
- scenario: Sample a voice that starts halfway through and writes a numeric channel with no rest, such as last(). Samples before the voice starts are undefined and skipped. Even when the later samples visibly change, the channel is discarded because the row is shorter than the sample grid.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: missing samples invalidate the entire numeric curve
- confidence: sure

## Settling to zero leaves replacement channels fully visible
- where: site/src/explainers/kit/settle.ts:90 (settled)
- scenario: Blur the Time explainer while its sweep is visible. Its sweep uses last(), which has no scale method. Even after the settle mix reaches zero, settled copies the held sweep unchanged and the drawing can still show it. A voice at zero weight would no longer supply the replacement value.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/settle.ts
- size: function
- cause: channels without scale bypass settling
- confidence: sure

## A custom scale method loses its channel receiver
- where: site/src/explainers/kit/settle.ts:90 (settled)
- scenario: Pass a valid kit whose scale method reads this.rest to interpolate toward its rest value. The library fold calls it as a channel method, but the first settle frame invokes it as a detached function and throws when it reads this.rest.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/settle.ts
- size: line
- cause: detached channel method call
- confidence: sure

## A toggle row drops additional voices that share its name
- where: site/src/explainers/kit/Ledger.tsx:93 (rows)
- scenario: Supply two voice definitions named Pulse for two subject groups and one enabled Pulse toggle. The switch row uses the first match and the remaining rows exclude both matches by name, so the second voice affects the folded pose but has no ledger row. Voice names have no uniqueness constraint in the Scene interface.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/Ledger.tsx
- size: function
- cause: name treated as unique voice identity
- confidence: sure

## Debugger-followed frames never enter the trace
- where: site/src/explainers/kit/player.ts:284 (Player.follow)
- scenario: Play the State explainer with the debugger setting the mix to half speed. Clock mismatches call follow, which updates the displayed pose but never calls keep. When the mix first reaches a frame through follow, the trace has no corresponding sample even though the current pose is on screen.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: debugger-follow path bypasses recording
- confidence: sure

## The settle display stops responding to debugger seeks at rest
- where: site/src/explainers/kit/settle.ts:75 (useSettle)
- scenario: Let the settle tween reach its target, then seek its named mix back to the middle of the transition in the debug panel. The animation callback has stopped and the hook listens only for name and rest changes. Its returned shown value stays at the endpoint even though the mix was moved to an intermediate value.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/settle.ts
- size: function
- cause: idle settle hook has no debugger wake or seek listener
- confidence: sure

## Infinite requested time hangs the player
- where: site/src/explainers/kit/player.ts:156 (Player.at)
- scenario: Ask an ordinary visible player for at(Infinity), for example when a caller uses Infinity as an end sentinel. The target is Infinity and the synchronous step loop keeps advancing past the declared duration instead of returning or rejecting the time.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts
- size: line
- cause: unvalidated playback target
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/player.ts
site/src/explainers/kit/scene.ts
site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts

<!-- done: 18 findings, files read: 5 -->
