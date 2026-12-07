## Builds appear fully opaque before their entrance starts
- where: apps/stress/src/scenarios/deck/build.ts:20 (BUILD)
- scenario: Open the first slide before its second build starts. The pending voice has no contribution, so its opacity reads as the multiply channel's identity of 1. The renderer draws its card at full opacity at x=16, then the entrance resets it to zero and fades it in. The card should stay hidden until its entrance.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: opacity channel has an opaque resting value
- confidence: sure

## Browser playback speed depends on the display refresh rate
- where: apps/stress/src/scenarios/deck/scenario.ts:70 (step)
- scenario: Open the deck on a 120 Hz display. The browser calls step once per animation frame, and the deck supplies 16.67 synthetic milliseconds per call, so a 400 ms entrance plays in about 200 ms of wall time. Host timestamps should drive the browser mix clock under CLAUDE.md, with deterministic timestamps supplied by the stress runner.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: synthetic frame timestamps drive browser playback
- confidence: sure

## Large decks forget slide starts that the presenter can still select
- where: apps/stress/src/scenarios/deck/build.ts:66 (build)
- scenario: Run with size 5 and let a seeded jump reach slide index 175 at mix time 700000. The retained history then starts at 100000 or later. A later jump to slide 0 throws, and seeking earlier within the retained subset never restores the discarded beginning. The presenter selects from the entire deck, so its history must cover that range.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed history window for a variable-length score
- confidence: sure

## The done watcher retains every previously resolved promise
- where: apps/stress/src/scenarios/deck/done.ts:14 (doneWatch)
- scenario: Run a small deck for many wraps. Rewinding revives the same handles with fresh promises, and each completion adds a promise to the strong set. The map only tracks the latest promise per handle, but the set keeps every old resolved promise for the entire scenario, so memory grows with completions even at constant deck size.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: strong retention of obsolete promise identities
- confidence: sure

## Duplicate done reports are stamped with the frame that registered the promise
- where: apps/stress/src/scenarios/deck/done.ts:39 (hook)
- scenario: After a voice completes, suppose a regression replaces its promise while the handle remains done, and that replacement resolves several frames later. The duplicate-resolution finding points at the replacement's registration frame instead of the frame that delivered the duplicate completion, sending triage to the wrong step.
- evidence: read
- severity: low
- fix:
- size: function
- cause: promise callback captures hook frame
- confidence: sure

## Fresh runs use the same sync schedule for some checkpoints labeled 60 and 45 fps
- where: apps/stress/src/scenarios/deck/scenario.ts:100 (check)
- scenario: For a checkpoint roughly 50 ms after seeking, both nominal cadences give three steps and the loop splits the interval into the same three 16.67 ms steps. A bug triggered by the wider 45 fps step can pass this check. Each run should use its requested cadence, with a final partial step to land on the common checkpoint.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: interval divided evenly by rounded frame count
- confidence: sure

## Checkpoint comparison silently accepts nonfinite poses
- where: apps/stress/src/scenarios/deck/scenario.ts:27 (same)
- scenario: If a regression returns Infinity for a live coordinate and 42 in both fresh decks, the difference and tolerance both become Infinity and the comparator passes. If all decks return NaN, Object.is also passes. These channels are computed from finite inputs and invalid poses should produce findings.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: tolerance and identity comparison accept nonfinite values
- confidence: sure

## Finished entrances can be counted as mid-build coverage
- where: apps/stress/src/scenarios/deck/scenario.ts:55 (keep)
- scenario: A 300 ms build is sought before sync on frame f. That sync already advances the mix one frame, so by f+18 the entrance is finished. The target is considered unsettled until f+19, causing sampled finished poses to be labeled mid-build and counted toward checkedMid. The classification should use the mix position against the build's end.
- evidence: read
- severity: low
- fix:
- size: line
- cause: mid-build classification uses a conservative host-frame deadline
- confidence: sure

## Rechecking the same captured frames inflates coverage statistics
- where: apps/stress/src/scenarios/deck/scenario.ts:107 (check)
- scenario: Call check twice without stepping in between. The same checkpoints are rechecked, doubling checked and checkedMid and doubling framedAt if any checkpoint is cadence-sensitive. These stats should describe the captured checkpoints in the result independently of how often it is inspected.
- evidence: read
- severity: low
- fix:
- size: function
- cause: result counters accumulate across repeated checks
- confidence: sure

## Presses keep seeking through the deck while its mix is paused
- where: apps/stress/src/scenarios/deck/script.ts:74 (act)
- scenario: Pause the deck mix while the browser continues calling step. The frame number still reaches the next scheduled press and act seeks to another build, moving the rendered deck even though its mix is paused. Demo playback and scheduled advances should follow blits' clock and stay put during pause.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/scenario.ts
- size: design
- cause: presenter schedule advances on an independent frame counter
- confidence: sure

## A BACK roll at the first build advances and increments the backward count
- where: apps/stress/src/scenarios/deck/script.ts:85 (act)
- scenario: Roll BACK on the first press, or immediately after wrapping to the first build. The presenter moves from build 0 to build 1, logs NEXT, and increments backs anyway. The run claims backward coverage even though this press made a forward seek.
- evidence: read
- severity: low
- fix:
- size: line
- cause: backward counter increments before boundary fallback
- confidence: sure

## Build labels fall outside their cards on short screens
- where: apps/stress/src/scenarios/deck/view.ts:22 (draw)
- scenario: On a 320 px tall landscape viewport the canvas can be 192 px tall. A six-build slide gets 24 px rows and 14 px tall cards, but every label baseline sits 22 px below the card top. The dark labels spill onto the dark stage instead of remaining legible inside their cards.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed text baseline with variable card height
- confidence: sure

## A frame sampled by both reservoirs is checked and reported twice
- where: apps/stress/src/scenarios/deck/scenario.ts:92 (check)
- scenario: With a successful first press, its first settled frame falls within the first 40 anytime offers and is initially stored in both reservoirs. End the run there and check. That frame is replayed twice at both cadences, inflates checked and can produce two identical live mismatch findings.
- evidence: read
- severity: low
- fix:
- size: function
- cause: reservoir union retains duplicate frame numbers
- confidence: sure

## The presenter keeps an unbounded log of repeated seek failures
- where: apps/stress/src/scenarios/deck/script.ts:55 (go)
- scenario: Keep a large deck running after its first slides have fallen out of retained history. Repeated seeded jumps to those slides each append another error string, even for the same target and underlying throw. Long runs retain every occurrence and expand the final findings without bound.
- evidence: read
- severity: low
- fix:
- size: function
- cause: every failed press is retained indefinitely
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 14 findings, files read: 5 -->
