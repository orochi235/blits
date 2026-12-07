## The explainer advances on a separate clock from its mix
- where: site/src/explainers/kit/playhead.ts:82 (Playhead.sync)
- scenario: Start an explainer and change its mix rate in the debug panel. The playhead still integrates animation timestamps and computes repeat position and completion from that independent clock, then sends frame targets to the player. CLAUDE.md requires the mix clock to own playback, with the frame loop syncing the mix and repeat motion implemented through blits.
- evidence: read
- severity: high
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: frame-loop playback clock
- confidence: sure

## Ledger mixes advance on independent clocks
- where: site/src/explainers/kit/player.ts:122 (Player constructor)
- scenario: Open an explainer with a ledger. Its main mix and solo mixes are separately constructed and synced even though they represent the same frame. Holding, stepping, or changing the rate of one through the panel can make its clock disagree with the others. CLAUDE.md requires mixes in one demo to share a transport.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts
- size: design
- cause: no shared transport
- confidence: sure

## The trace retains every sample beyond the documented history window
- where: site/src/explainers/kit/player.ts:454 (Player.keep)
- scenario: Play a recorded scene past 600 frames. The returned trace is sliced to 600 samples, but the player retains every sample since the start. A caller can keep advancing at any finite time with no retention bound, despite the scene's ten-second history contract.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: history cap applied only to output
- confidence: sure

## Once playback can stop before the displayed mix reaches its end
- where: site/src/explainers/kit/playhead.ts:92 (Playhead.sync)
- scenario: Hold the main mix in the debugger just before the end and let a once-mode frame request the end. Player.at follows the held mix and returns an earlier frame, but sync still returns ended true from the requested time. The caller stops playback on a frame that has yet to reach the end.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: completion based on requested time
- confidence: sure

## Player seeks into history the mix has already discarded
- where: site/src/explainers/kit/player.ts:371 (Player.back)
- scenario: Advance a listed player well beyond its nominal duration, for example by following a forward debugger seek, then scrub to zero. The mix has a finite history window, but Player treats any frame with a saved sequence number as still seekable. It passes the expired sequence to the mix and the seek throws.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: stale frame sequence bookkeeping
- confidence: sure

## The twin explainer also runs on a separate transport
- where: site/src/explainers/kit/players.ts:35 (usePlayers)
- scenario: Open Time's side-by-side hidden-tab demo and hold or step one side in the debug panel. The other player only receives a requested display time and advances or seeks its own mix, so its clock can disagree with the controlled mix. CLAUDE.md requires the demo's mixes to share a transport.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/Time.tsx
- size: design
- cause: independent transports for twin players
- confidence: sure

## Rewinding an unlisted player throws because it has no tape
- where: site/src/explainers/kit/player.ts:371 (Player.back)
- scenario: Make a Player with listed false and ordinary scene options, call at(500), then at(250). Player records a frame sequence and tries to seek it even though the constructor deliberately omitted the history required by Mix.seek. The public at method promises backward playback without restricting it to listed players.
- evidence: read
- severity: low
- fix: —
- size: design
- cause: rewind assumes history exists
- confidence: sure

## Rewinding an entirely hidden run leaves elapsed host time ahead
- where: site/src/explainers/kit/player.ts:364 (Player.back)
- scenario: Hide a scene until 600 ms. Advance to 400 ms, scrub back to 100 ms before any frame has synced, then advance through 600 ms. Back changes the displayed frame but leaves wall at the old point, so the first sync sees 300 ms more host time than it would on a fresh run. A patch reading the absolute timestamp or a host-time marker gets the wrong time.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: host clock omitted from pre-sync rewind
- confidence: sure

## Following a debugger into a hidden frame probes a pose that the scene should hold
- where: site/src/explainers/kit/player.ts:348 (Player.follow)
- scenario: In Time's hidden-tab demo, seek the mix with the debugger from before the hidden interval to a time inside it. Follow marks the frame hidden, but probes at that new time and records the new pose. Ordinary playback to the same hidden frame keeps the last visible pose and trace value.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: debugger follow bypasses hidden-frame sampling
- confidence: sure

## A paused debugger seek can change the pose at the same mix time without redrawing
- where: site/src/explainers/kit/player.ts:215 (Player.moved)
- scenario: Seek between two recorded frames at rate zero, where mix time is identical but a host write changed a voice's weight between frames. onSeek flags the move but moved returns null based only on the clock delta, leaving the paused explainer on the old pose.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: move detection compares time alone
- confidence: sure

## A write to a solo placeholder changes what later events read from it
- where: site/src/explainers/kit/inert.ts:7 (inert)
- scenario: An event writes handles[0].weight while evaluating voice 1's solo mix, where slot 0 is inert. The write changes the shared placeholder, so a later event checking that absent voice's weight can take a different branch, even in another player. A write aimed at an absent voice should have no effect.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: mutable shared placeholder properties
- confidence: sure

## Scene events disappear when a debugger edit branches the tape
- where: site/src/explainers/kit/player.ts:296 (Player.due)
- scenario: Play past a scene event that fades a voice, rewind before the fade, and write that voice's weight from the debugger. The new host write cuts off the tape containing the fade. Playing again skips the fade because reached still says the scene event was played and it has no replays flag.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: furthest played frame outlives the recorded branch
- confidence: sure

## A listed end mark can be announced before held events execute
- where: site/src/explainers/kit/player.ts:263 (Player.step)
- scenario: Hold the mix just before a scene's final event and let the player attempt that frame. The end mark is announced even though the mix stayed put and the event was withheld. If the final event rebases the clock when playback eventually reaches it, the existing mark bypasses replacement even though it was placed before that rebase.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: end mark committed before frame and events are accepted
- confidence: sure

## Unlisted sampling mixes briefly appear in the debugger
- where: site/src/explainers/kit/player.ts:144 (Player constructor)
- scenario: Open the debugger while an explainer recalculates its timeline courses. The supposedly unlisted sampling player creates ordinary registered mixes and closes them afterward, so watch subscribers see transient add and gone notifications for the sampling mixes.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/watch.ts, src/types/mix.ts
- size: design
- cause: unregistering after creation
- confidence: sure

## An attachment exception leaves the player suppressing debugger wakes
- where: site/src/explainers/kit/player.ts:180 (Player.at)
- scenario: An attachment's moving callback throws for a play request. A caller catches the error and waits for a debugger wake. The callback ran after own was set and before the try, so the wake is silently treated as the player's own until another at call clears the flag.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: attachment callback outside the finally guard
- confidence: sure

## Files read

site/src/explainers/kit/inert.ts
site/src/explainers/kit/player.ts
site/src/explainers/kit/players.ts
site/src/explainers/kit/playhead.ts
<!-- done: 15 findings, files read: 4 -->
