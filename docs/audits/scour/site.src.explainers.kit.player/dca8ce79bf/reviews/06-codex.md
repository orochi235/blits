## Boomerang playback uses a host clock while the mix is held
- where: site/src/explainers/kit/playhead.ts:84 (Playhead.sync)
- scenario: Let an explainer turn backward, then hold its mix in the debug panel. The reverse branch computes elapsed time from successive RAF timestamps and issues seeks instead of syncing. It can keep submitting backward seek requests while held and discards the panel's playback rate. Reverse motion should follow the blits clock like forward motion, as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: separate RAF-driven reverse clock
- confidence: sure

## The twin operates on a separate clock from the main scene
- where: site/src/explainers/kit/players.ts:39 (usePlayers)
- scenario: Open the Time explainer's side-by-side hidden-tab comparison and hold or slow the main mix in the panel. The live RAF calls both playheads independently, so the twin keeps advancing and can wrap while the main scene is still earlier in the run. The twin should follow the main scene's run time and the mixes should share a transport per CLAUDE.md.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/Explainer.tsx
- size: design
- cause: each player constructs its own timing source
- confidence: sure

## A long frame can stop a once run with a pose beyond the end
- where: site/src/explainers/kit/playhead.ts:104 (Playhead.sync)
- scenario: In once mode, let a frame arrive well after the end following a browser scheduling stall. The slider clamps to the run duration and playback stops, but the displayed frame comes from the overshot time. A looping voice can show a different phase from the one reached by scrubbing to the end.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: terminal time clamps without clamping the rendered frame
- confidence: sure

## Scrubbing into a hidden interval makes resume replay part of the gap
- where: site/src/explainers/kit/player.ts:270 (Player.sync)
- scenario: Play the Time explainer with its default 2–4.5 s hidden interval until 6 s, scrub back to 3 s, then press Play. Rewind restores the mix to just before 2 s. The seek preserves the host timestamp, so lastRaf minus the mix timestamp is zero and resume loses the roughly one second already spent in the simulated gap at the scrub target. The displayed time sticks near 3 s while the mix catches up, and the gap ends about a second late.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hidden resume derives the gap from pre-scrub timestamps
- confidence: sure

## A browser stall longer than a full run can leave a loop unable to wrap
- where: site/src/explainers/kit/playhead.ts:114 (Playhead.sync)
- scenario: At 6.9 s in the Voice explainer's 7 s loop, let a blocked main thread delay the next RAF by 11 s without a focus change. The next sync advances to about 17.9 s, moving the history horizon to at least 9.9 s. The 3.9 s wrap target and the entire original 7 s run have expired. Subsequent ticks can only return frames beyond the end, leaving the slider pinned there while playback continues. The loop should continue from its wrapped time.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: history expires before the overshoot is wrapped
- confidence: sure

## An after-sync event is lost if its frame is hidden
- where: site/src/explainers/kit/player.ts:287 (Player.sync)
- scenario: Use the scene API to combine a timed after-sync fade with the Time explainer's host model that skips syncs during a hidden interval. When RAF visits the fade's due frame inside the gap, the event is skipped by the hidden return, but reached has already advanced. The first accepted sync after the gap starts its event scan past the fade and it never runs. The fixed-step path has the same issue at line 414. The fade should run at the next accepted sync.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: skipped sync advances the after-sync event cursor
- confidence: sure

## A debugger rewind can select a clock offset from after a rebase
- where: site/src/explainers/kit/player.ts:510 (Player.follow)
- scenario: In the Time explainer's rebased comparison, seek by frame in the debugger to the last sync before the hidden interval after playing through it. The first sync after the interval rebased the clock and has the same mix time to within 0.5 ms. The seek callback drops the later sequence numbers, but follow scans the corresponding stale timestamps anyway and takes the newer lead. That maps the earlier mix frame to the far side of the hidden interval instead of its original scene time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: lead lookup ignores the seek's sequence boundary
- confidence: sure

## A replay can skip the Time explainer's rebase event at a low frame rate
- where: site/src/explainers/kit/player.ts:475 (Player.due)
- scenario: Play the Time comparison through its 4.5 s rebase once, rewind before it and play forward again. If RAF moves from 4480 ms to 4520 ms on the replay, the frame at 4500 ms is skipped. Because the destination is below reached, due scans only the last frame bucket. The rebase event is outside that bucket and is never called; the rebased side counts the simulated hidden gap instead of skipping it as it did on the first run.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay event scan ignores crossed frame buckets
- confidence: sure

## The end mark uses mix milliseconds as host milliseconds
- where: site/src/explainers/kit/player.ts:321 (Player.sync)
- scenario: Before the Voice explainer's default 4.5 s fade, set its shared clock to 2× in the panel and keep that rate through the end. When the fade fires, placeEnd adds the remaining 2.5 s of mix time directly to the host timestamp. The scene reaches its end after about 1.25 s of host time, while the mark is placed about 2.5 s ahead. The debug panel's end mark should land where the player ends.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mark placement omits transport rate conversion
- confidence: sure

## Files read

site/src/explainers/kit/inert.ts
site/src/explainers/kit/player.ts
site/src/explainers/kit/players.ts
site/src/explainers/kit/playhead.ts
<!-- done: 9 findings, files read: 4 -->
