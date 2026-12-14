## Boomerang playback runs on its own wall clock on the return leg
- where: site/src/explainers/kit/playhead.ts:84 (Playhead.sync)
- scenario: Select Boomerang on an explainer, then let it turn around. The return leg integrates requestAnimationFrame timestamps and seeks the mix to the resulting score time every frame. A speed set on the mix in the panel affects the outgoing leg but does not scale the return leg. CLAUDE.md requires playback speed and elapsed time to come from blits.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/playhead.ts
- size: design
- cause: separate wall-clock accumulator for reverse playback
- confidence: sure

## The player retains frame bookkeeping and trace samples beyond the mix history window
- where: site/src/explainers/kit/player.ts:311 (Player.sync)
- scenario: Select Loop on a recording explainer such as Time, then run it forward using the debugger's held clock. The hold advances on sync but defers the host's wrap seek. The player can keep sampling past the run, retaining both its absolute frame bookkeeping and every trace entry after the engine's history window expires. Slicing in frame() only bounds the returned copy.
- evidence: read
- severity: low
- fix:
- size: design
- cause: frame tables have no horizon-based eviction
- confidence: likely

## Once playback shows motion beyond the slider's end after a slow frame
- where: site/src/explainers/kit/playhead.ts:104 (Playhead.sync)
- scenario: Select Once and let a slow browser frame cross the duration by several samples on a scene with continuing motion. Player.sync has already sampled the later time when Playhead.sync clamps its slider and reports ended. The displayed pose and trace remain past the endpoint, while dragging the same slider to its end samples the endpoint.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the playhead number is clamped at completion
- confidence: sure

## Scrubbing forward from a live hidden interval loses elapsed host time
- where: site/src/explainers/kit/player.ts:289 (Player.sync)
- scenario: In Time's simulated hidden-tab comparison, let live playback reach the middle of the default hidden interval, then drag forward to the first visible frame. The hidden live path has advanced k without advancing sampleAt. Player.step counts only the remaining hidden frames, so the plain mix's next sync lands short of the requested score frame. Player.step follows that earlier mix time and stops the seek. Scrubbing from the start to the same destination accounts for the whole hidden interval.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: switching from live sync to fixed sampling drops the accumulated hidden gap
- confidence: sure

## A replay-only event can be skipped on the second lap
- where: site/src/explainers/kit/player.ts:474 (Player.due)
- scenario: Play through the Time comparison once, then loop. On the next lap a slow frame straddles the frame containing the rebased scene's hidden-tab exit. Because reached is still at the previous lap's end, due starts the search at k - 1 instead of the last frame processed. The rebase event falls outside that single-frame interval, and the tape cannot restore it. The supposedly rebased twin advances through the hidden gap.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay event window uses the nominal preceding sample
- confidence: sure

## The Time twin keeps playing while the main mix is held
- where: site/src/explainers/kit/players.ts:44 (usePlayers)
- scenario: During the Time comparison, hold the main mix from the debug panel for a second. The main playhead follows the held clock, but Explainer calls sync on the twin's independent playhead with the same wall timestamp. The twin advances, potentially entering or leaving the hidden interval while the main panel is still showing a different score moment. The two transports must stay separate for the rebase demo, but the twin is meant to follow the main score time.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/players.ts
- size: design
- cause: twin live playback is driven independently instead of following main score time
- confidence: sure

## Fractional scrubs record Signal's previous host input at the new position
- where: site/src/explainers/kit/player.ts:240 (Player.seek)
- scenario: In Signal's square-input demo, play past 2 seconds where the host input becomes 0.1, then drag to a fractional time around 1 second where it was 0.9. The seek replays and probes the mix at the destination but never refreshes the scene's closed-over written value, which only beforeSync updates. Replacing the destination trace sample with keep() records input 0.1 beside the rewound output. The retained trace before this resampling had the correct host input.
- evidence: read
- severity: medium
- fix: site/src/explainers/signal/scene.ts
- size: design
- cause: trace resampling reads scene state that the mix tape cannot rewind
- confidence: sure

## Resuming after a scrub into a hidden interval uses the old playback position
- where: site/src/explainers/kit/player.ts:269 (Player.sync)
- scenario: Play Time's hidden-tab comparison beyond the default hidden interval, scrub back into its middle, then press Play. The seek restores the mix to the last visible frame before the gap, but leaves lastRaf at the original later playback position. The resume code subtracts that restored mix timestamp from the stale lastRaf, treats the result as time already spent hidden, and jumps forward out of the interval on the first live frame. It should resume counting from the scrubbed position.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hidden resume measures the gap from a timestamp left by the abandoned position
- confidence: sure

## The fade-call demo starts its fade on the frame before the selected time
- where: site/src/explainers/kit/player.ts:285 (Player.sync)
- scenario: Set “Call fade() at” to 2600 ms in the Fade explainer. Even with a sample exactly at 2600, the event calls handle.fade() before that sample syncs. The untimed fade starts at the preceding mix sample, so it is already in progress on the marked sample. Player.step does the same for the fixed preview.
- evidence: read
- severity: medium
- fix: site/src/explainers/blending/Fade.tsx
- size: line
- cause: untimed fade is dispatched before the clock reaches the event
- confidence: sure

## The end mark uses a host-time interval for a mix-time duration
- where: site/src/explainers/kit/player.ts:321 (Player.sync)
- scenario: Use the watched mix to set mix.rate to 2 before the rebased Time twin exits the simulated hidden interval and announces end. With 3000 score ms remaining, the code places the mark 3000 host ms ahead, which maps to 6000 mix ms ahead. The player reaches its score end after 1500 host ms, before the mark. The same unit mismatch is present in fixed sampling.
- evidence: read
- severity: low
- fix:
- size: function
- cause: remaining score time is added directly to a host timestamp
- confidence: sure

## A fractional seek can move the slider while the held mix stays still
- where: site/src/explainers/kit/playhead.ts:71 (Playhead.seek)
- scenario: Hold a visible mix in the debugger on a sample boundary, allow the player to observe the hold, then drag the slider a few milliseconds forward within the same sample. Player.seek declines to move a held mix and returns the existing frame. Since its sample number equals the requested sample, Playhead.seek accepts the requested fraction and the slider advances despite the transport remaining at its held time.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/playhead.ts
- size: design
- cause: a matching sample number is treated as proof of a successful fractional seek
- confidence: sure

## A slow sync can strand repeat playback beyond the end
- where: site/src/explainers/kit/playhead.ts:113 (Playhead.sync)
- scenario: Leave a looping explainer active through a long main-thread stall that advances its mix far enough to expire the start and end of the run from history. Player.sync advances before the wrap is attempted. The requested wrapped position is then older than anything seekKept can restore, so Player.back falls back to a frame already beyond the end. The following ticks repeat the same failed wrap, leaving the slider pinned at the end.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/playhead.ts
- size: design
- cause: the outgoing sync can expire the tape needed to wrap
- confidence: likely

## Files read
site/src/explainers/kit/inert.ts
site/src/explainers/kit/player.ts
site/src/explainers/kit/players.ts
site/src/explainers/kit/playhead.ts

<!-- done: 12 findings, files read: 4 -->
