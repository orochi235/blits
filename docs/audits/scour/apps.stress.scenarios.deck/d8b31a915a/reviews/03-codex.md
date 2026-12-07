## The done watcher retains every resolved promise across a soak
- where: apps/stress/src/scenarios/deck/done.ts:34 (hook)
- scenario: Run an extended deck soak that repeatedly seeks backward across a slide end and then crosses that end again. The revived builds get fresh done promises. Every settled generation stays strongly referenced in resolved, so memory grows with the number of revisits even though the deck has a fixed number of handles.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: settled promises are stored in an append-only strong set
- confidence: sure

## The deck can jump past the history needed by its own wrap and jump actions
- where: apps/stress/src/scenarios/deck/build.ts:66 (build)
- scenario: Run a size-4 deck, which has 160 slides. Once a seeded jump reaches slide 151 or later, the transport's retention floor advances past mix time zero. A subsequent jump to slide 0 or NEXT wrapping to its first build throws for expired history and the scenario reports a failure for a navigation action it generated itself.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/script.ts
- size: function
- cause: a fixed ten-minute history backs a variable-length score with unrestricted backward seeks
- confidence: sure

## Cards appear at full opacity before their entrances and after the score ends
- where: apps/stress/src/scenarios/deck/build.ts:20 (BUILD)
- scenario: Open the deck at mix time zero. The later builds of slide 1 have no active cue yet, so their opacity reads as the multiplicative rest of 1 and draw renders them at x = 16. At each build's actual start its keyframes set opacity to 0, making the already-visible card disappear and fade back in. Once the last slide ends, its retired cards also read at rest and reappear in the clamped last-slide view.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/view.ts
- size: line
- cause: an opacity channel whose inactive value is fully opaque
- confidence: sure

## The numeric oracle treats finite values and infinities as equal
- where: apps/stress/src/scenarios/deck/scenario.ts:27 (same)
- scenario: If a pull regression returns Infinity for a live card's x while both fresh runs return 100, the tolerance test computes Infinity <= Infinity and the check reports no mismatch. It also accepts opposite-signed infinities.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the relative tolerance calculation accepts non-finite operands
- confidence: sure

## Fresh replay does not use the advertised frame cadences
- where: apps/stress/src/scenarios/deck/scenario.ts:100 (check)
- scenario: For a checkpoint 33.333 ms after its seek, the nominal 45 fps run takes two equal 16.667 ms steps, the same cadence as the 60 fps run. A defect that occurs with a 22.222 ms tick can escape the frame-rate comparison. The 45 fps replay should use its full first tick and then a partial tick to reach the checkpoint.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: replay divides the entire span equally among the rounded-up number of frames
- confidence: sure

## The presenter marks completed builds as mid-build and checks settled builds after the following entrance
- where: apps/stress/src/scenarios/deck/script.ts:65 (go)
- scenario: Seek to a 300 ms build at frame f. Seek anchors to the previous host timestamp, and that frame's sync advances by one tick. By f + 18 the build is past its built mark and the next anchored entrance has begun, yet the anytime sample is called mid-build until f + 19. The settled sample likewise waits until f + 19, about 33 ms into the following entrance, overlooking the actual build boundary.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/scenario.ts
- size: function
- cause: completion is inferred from an offset frame count instead of the mix clock and build mark
- confidence: sure

## Browser playback speed follows the display refresh rate
- where: apps/stress/src/scenarios/deck/scenario.ts:70 (step)
- scenario: Run the browser deck on a 120 Hz display. The browser calls step once per animation frame, but step sends the mix a synthetic 60 Hz timestamp. A 400 ms entrance plays in about 200 ms of wall time, and a 30 Hz display takes about 800 ms. The browser demo should sync to its host timestamp as required by CLAUDE.md. The CLI's fixed simulated cadence can still serve the reproducible stress run.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts, apps/stress/src/scenarios/deck/script.ts
- size: design
- cause: the browser shares the CLI's synthetic clock
- confidence: sure

## BACK statistics include a forward action from the first build
- where: apps/stress/src/scenarios/deck/script.ts:85 (act)
- scenario: Roll the BACK branch while on the first build. The presenter logs and performs NEXT to build 1, but increments backs, making the coverage counter report that a backward action was exercised.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the counter increments before the first-build fallback
- confidence: sure

## A fresh replay exception aborts the run before any findings are written
- where: apps/stress/src/scenarios/deck/scenario.ts:98 (check)
- scenario: If a history regression throws when a freshly constructed mix is sought directly to a later build, check closes the fresh mix but propagates the exception. The stress runner exits before serializing findings.json, losing the presenter's and done watcher's findings as well as the failing replay's checkpoint and cadence.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay cleanup has a finally block but replay failures are never converted to findings
- confidence: sure

## A returned start mark can silently replace a known build start
- where: apps/stress/src/scenarios/deck/build.ts:121 (markStarts)
- scenario: If the mark index returns a late timestamp for slide 0 build 1, markStarts replaces the independently computed start and still reports complete mark coverage. Both the presenter and the fresh oracle then seek to the same incorrect time, so even a late mark that consistently skips the beginning of an entrance can pass the check.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/scenario.ts
- size: function
- cause: the oracle checks mark presence and discards the expected timestamp
- confidence: sure

## The slide layout puts labels below their cards on short canvases
- where: apps/stress/src/scenarios/deck/view.ts:22 (draw)
- scenario: When a six-build slide is displayed on a 192 px canvas, as can happen in a short browser window, each row is 24 px and each card is only 14 px high. Its label baseline stays 22 px below the top of the card, so the dark text is drawn on the dark canvas instead of its colored card.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a fixed label baseline is used for responsive card heights
- confidence: sure

## Settled actions are silently dropped from the advertised per-action check
- where: apps/stress/src/scenarios/deck/scenario.ts:63 (record)
- scenario: Run the deck long enough to produce more than 40 settled presses. The settled reservoir drops some of them, and the independently sampled anytime reservoir offers no guarantee of covering the discarded actions. A mismatch confined to a discarded action can escape a run whose README and picker promise to check each stop.
- evidence: read
- severity: low
- fix: apps/stress/README.md, apps/stress/src/registry.ts
- size: design
- cause: a capped reservoir backs a per-action coverage claim
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 12 findings, files read: 5 -->
