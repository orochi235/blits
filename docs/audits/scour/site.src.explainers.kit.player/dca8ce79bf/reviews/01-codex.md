## The explainer player runs on its own clock and computes repeat motion in the frame loop
- where: site/src/explainers/kit/playhead.ts:81 (Playhead.sync)
- scenario: Every running explainer accumulates animation timestamp deltas in the playhead, uses modulo or reflection to compute loop and boomerang positions, and feeds those positions to Player.at. Player.step then synthesizes its own sync timestamp at player.ts:245. CLAUDE.md requires frame sync with the actual timestamp, the mix or transport as the clock, and looping implemented through blits.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/players.ts
- size: design
- cause: independent playhead and synthetic host clock
- confidence: sure

## Once playback stops when the debugger-held mix has yet to reach the end
- where: site/src/explainers/kit/playhead.ts:92 (Playhead.sync)
- scenario: Hold the mix near the end in the debugger while the explainer plays once. The next animation delta can cross the requested end even though seek follows the held mix and returns a frame before the end. The returned ended flag stops playback on that earlier frame.
- evidence: read
- severity: medium
- size: line
- cause: completion uses the requested step instead of the resulting position
- confidence: sure

## Resuming a loop from an end scrub immediately jumps to the start
- where: site/src/explainers/kit/playhead.ts:31 (advance)
- scenario: Scrub a paused loop to its duration and resume. The first sync has dt=0 and computes duration modulo duration, returning the start frame before any time has passed, despite the documented first sync keeping the current position.
- evidence: read
- severity: low
- size: function
- cause: modulo wraps the inclusive endpoint on a zero-delta sync
- confidence: sure

## A debugger branch can permanently skip scene events the player already ran
- where: site/src/explainers/kit/player.ts:294 (Player.due)
- scenario: Play through a scheduled handle fade, seek the main mix to before the fade in the panel, then make a recorded non-rate edit that cuts off the tape ahead. On replay the tape no longer has the fade, but the frame is still below reached, so due skips the fade and the scene plays without it.
- evidence: read
- severity: medium
- size: design
- cause: event replay eligibility assumes the old tape branch still exists
- confidence: sure

## An external seek and branch can remove the end mark for the rest of the run
- where: site/src/explainers/kit/player.ts:263 (Player.step)
- scenario: In a scene with a mid-run event, play past the frame that announces end, seek the main mix in the panel to before the announcement, and make a recorded edit that cuts off the later tape. The player follows the external seek without resetting unmarked, so as it plays back through the announcement frame the missing end mark is never restored.
- evidence: read
- severity: medium
- size: function
- cause: only player-initiated back seeks invalidate the announcement flag
- confidence: sure

## Holding a solo mix in the panel freezes just that voice's ledger readout
- where: site/src/explainers/kit/player.ts:254 (Player.step)
- scenario: Select one of the listed solo mixes and hold it in the panel while the explainer plays. The solo's sync leaves it held, but the player checks only whether the main clock moved and then probes the stale solo pose. The ledger reports an old contribution alongside the current fold.
- evidence: read
- severity: medium
- size: design
- cause: main and ledger mixes use independent transports
- confidence: sure

## Following a debugger into a hidden frame probes subjects and saves a sync that never happened
- where: site/src/explainers/kit/player.ts:342 (Player.follow)
- scenario: In the hidden-tab explainer, seek the main mix in the debugger to a time inside the hidden interval. The player notices the frame is hidden but still records a clock and sequence for it and probes new poses. The normal hidden-frame path freezes the poses and records no sync, so later scrubbing into the hidden interval can show this debugger-generated pose instead of the last visible one.
- evidence: read
- severity: medium
- size: function
- cause: follow applies visible-frame bookkeeping to hidden frames
- confidence: sure

## The trace retains every recorded frame beyond its documented limit
- where: site/src/explainers/kit/player.ts:454 (Player.keep)
- scenario: Advance a recording player through more than ten seconds, for example by following the panel clock forward and continuing to play. Each frame adds a retained values array. The 600-frame slice limits only returned frames, so retention grows with continued forward playback despite Scene.record documenting a 600-frame limit.
- evidence: read
- severity: low
- size: design
- cause: trace cap applies only to the returned copy
- confidence: sure

## A throwing twin factory leaks the newly created main player
- where: site/src/explainers/kit/players.ts:35 (usePlayers)
- scenario: The main player attaches successfully, then the twin factory throws for the current config. The effect never returns a cleanup, leaving the main mix registered and its scene attachment active after React handles the error.
- evidence: read
- severity: low
- size: function
- cause: setup acquires the main player before installing failure cleanup
- confidence: sure

## Looping across an unplayed end skips the tail of the scene
- where: site/src/explainers/kit/playhead.ts:92 (Playhead.sync)
- scenario: Play a 1000 ms loop to 980 ms, then deliver a frame 40 ms later. The only request sent to Player is for 20 ms. It seeks backward without ever playing the frames from 980 ms through the boundary, so a scene event due on the final frame never runs on that lap.
- evidence: read
- severity: medium
- size: design
- cause: repeat calculation retains only the destination of a boundary crossing
- confidence: sure

## Closing a player leaves its mix listeners installed
- where: site/src/explainers/kit/player.ts:153 (Player.close)
- scenario: A scene attachment or another consumer retains the main mix after the player is closed. Its onSeek and onWake subscriptions still capture the closed player and remain callable. The retained mix therefore keeps the player, ledger mixes and recorded trace alive. Mix.close only unregisters the mix from the panel.
- evidence: read
- severity: low
- size: function
- cause: the player discards the listener unsubscribe functions
- confidence: sure

## A throwing scene setup leaves resources acquired inside the player active
- where: site/src/explainers/kit/player.ts:145 (Player.constructor)
- scenario: A scene's attach has registered a host listener and returned its cleanup, but its events factory throws for the configuration. Construction aborts before a caller can receive the Player and call close. The host listener and any other resources attached by the scene remain active.
- evidence: read
- severity: low
- size: function
- cause: constructor has no cleanup for partial setup
- confidence: sure

## Files read

site/src/explainers/kit/inert.ts
site/src/explainers/kit/player.ts
site/src/explainers/kit/players.ts
site/src/explainers/kit/playhead.ts

<!-- done: 12 findings, files read: 4 -->
