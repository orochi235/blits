## Builds appear fully opaque before their entrances
- where: apps/stress/src/scenarios/deck/build.ts:20 (BUILD)
- scenario: On a two-build slide, while the first build is entering, the second subject has no active contribution. Its multiplication channel rests at 1, so draw renders the second card fully opaque at x=16. It should remain hidden until its entrance starts at opacity 0.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: opacity uses the multiplicative identity as its resting pose
- confidence: sure

## Large decks can no longer seek back to earlier slides
- where: apps/stress/src/scenarios/deck/build.ts:66 (build)
- scenario: Run with size 5, which builds 200 slides spanning 800 seconds. After a seeded jump to slide 190, the history floor moves past 160 seconds, so a subsequent jump to slide 10 throws. The presenter is designed to target any slide throughout the run.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed history window shorter than the scaled deck
- confidence: sure

## A finite pose and an infinite pose compare equal
- where: apps/stress/src/scenarios/deck/scenario.ts:27 (same)
- scenario: If a live read returns Infinity where the fresh deck returns 40, both the difference and the scaled tolerance are Infinity. The comparator passes and the checker suppresses the divergence. Opposite infinities pass for the same reason.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: relative tolerance applied to non-finite operands
- confidence: sure

## Fresh comparison failures abort the check and discard its findings
- where: apps/stress/src/scenarios/deck/scenario.ts:99 (check)
- scenario: If a regression makes a fresh deck's direct seek throw for a sampled build that the live run reached through earlier presses, the exception leaves check after closing the fresh mix. The runner never receives the existing presenter or done findings, or a finding identifying the failed fresh replay.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay errors propagate out of the findings collector
- confidence: sure

## The last slide is displayed after all of its builds have ended
- where: apps/stress/src/scenarios/deck/view.ts:8 (draw)
- scenario: Let the mix reach the end of the last slide before the next press wraps. The clock is outside every slide's scheduled interval, but the clamp still selects the last slide and draws its cards with their resting poses. The display should reflect that no slide is active.
- evidence: read
- severity: low
- fix:
- size: line
- cause: active slide index is clamped past the end of the score
- confidence: sure

## The browser demo's playback speed depends on display refresh rate
- where: apps/stress/src/scenarios/deck/scenario.ts:70 (step)
- scenario: Open the deck in the stress canvas on a 120 Hz display. The browser calls step once per animation callback and step advances the host timestamp by 16.67 ms every time, so the mix advances about two seconds in one wall-clock second. A 30 Hz display advances it by half a second. CLAUDE.md requires demos to sync the mix to the current time each frame. The headless runner can still supply deterministic synthetic timestamps.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: browser playback uses the benchmark's frame counter as its clock
- confidence: sure

## Checkpoints are marked settled using a frame deadline instead of mix time
- where: apps/stress/src/scenarios/deck/script.ts:65 (go)
- scenario: Pause the deck mix in the panel while an entrance is underway. The browser continues stepping the presenter, so settled emits the press when its frame deadline arrives even though the mix has not played out the entrance. The same deadline feeds the mid-build label in the checker. Settlement should track the mix reaching the build's end.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/scenario.ts
- size: function
- cause: frame-count deadline assumes uninterrupted unit-rate mix playback
- confidence: sure

## Fresh replays do not use the frame intervals reported by the checker
- where: apps/stress/src/scenarios/deck/scenario.ts:100 (check)
- scenario: For a checkpoint 33.33 ms after a press, the nominal 45 fps replay takes two steps of about 16.67 ms, identical to the nominal 60 fps replay. This misses behavior triggered by a 22.22 ms step. For other offsets both runs use evenly shrunk steps, so reported frame rates describe the upper bound on interval length rather than the intervals the mix received.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: replay divides elapsed time evenly by a rounded step count
- confidence: sure

## The checker silently drops settled actions from long runs
- where: apps/stress/src/scenarios/deck/scenario.ts:63 (record)
- scenario: Run long enough to settle 41 presses. The settled reservoir retains only 40, and the independent anytime sample need not contain a frame for the discarded action. The README and deck test describe checking every stop, so a defect confined to the discarded action can go unreported.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: action coverage is capped by a reservoir intended for sampling
- confidence: sure

## Repeated deck passes retain every resolved promise
- where: apps/stress/src/scenarios/deck/done.ts:34 (hook)
- scenario: Run a small deck for a large frame count. Repeatedly seeking back into a departed build and letting it finish gives the same handle fresh done promises. The resolved Set keeps each old promise strongly reachable even after hooked replaces it, so watcher memory grows with passes through the same fixed set of handles.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: strong references to obsolete promise generations
- confidence: sure

## Duplicate resolution findings point to the frame that attached the handler
- where: apps/stress/src/scenarios/deck/done.ts:39 (hook)
- scenario: If a spurious replacement done promise is first seen at frame 100 and resolves at frame 220 without a revival, the duplicate finding is recorded at frame 100. That sends triage to the wrong workload event instead of the scan at which the duplicate resolution occurred.
- evidence: read
- severity: low
- fix:
- size: function
- cause: asynchronous detection uses a captured subscription frame
- confidence: sure

## A BACK roll can advance the deck and still count as a back
- where: apps/stress/src/scenarios/deck/script.ts:85 (act)
- scenario: When the presenter is on the first build, a BACK roll seeks to the second build and logs next, but increments backs. A short run can therefore report exercising BACK without ever issuing one.
- evidence: read
- severity: low
- fix:
- size: line
- cause: counter tracks the roll instead of the action dispatched
- confidence: sure

## Card labels disappear on short canvases
- where: apps/stress/src/scenarios/deck/view.ts:22 (draw)
- scenario: At canvas height 120 with six builds, rows are 12 px apart and cards are 4 px tall. Text baselines sit 22 px below their card tops, placing dark labels on the dark background or another row and clipping the last label below the canvas. Labels should stay legible and associated with their own cards.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed text baseline offset with height-dependent card geometry
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts
<!-- done: 13 findings, files read: 5 -->
