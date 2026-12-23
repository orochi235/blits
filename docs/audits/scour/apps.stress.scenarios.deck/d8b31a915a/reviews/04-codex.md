## A seek that lands at the wrong time can pass the deck check
- where: apps/stress/src/scenarios/deck/script.ts:51 (go)
- scenario: A NEXT to a build at 500 ms returns without throwing but lands a frame early. If the fresh deck's seek has the same bug, the next live frame can be sampled at 500 ms and the reference can also still show the zero-opacity entrance pose. The check derives its endpoint from the live clock and compares poses, so it can pass even though the action missed its requested timestamp. The presenter should check where the seek actually landed before the following sync advances the clock.
- evidence: read
- severity: medium
- size: function
- cause: successful seek inferred from absence of an exception
- confidence: likely

## Deck cards clip in narrow browser panes
- where: apps/stress/src/scenarios/deck/view.ts:24 (draw)
- scenario: In a 200 CSS px viewport the page padding leaves a canvas about 166 px wide. The first visible part of every entrance starts near x=16 with a 180 px rectangle, so the right edge is clipped. As the entrance proceeds, the negative travel range can also carry the left edge off canvas. Card width and available travel should scale with the canvas.
- evidence: read
- severity: low
- size: function
- cause: fixed card width and negative travel range
- confidence: sure

## A pasted deck size can freeze the stress page during construction
- where: apps/stress/src/scenarios/deck/build.ts:67 (build)
- scenario: Set Size to 10000 in the stress page and select or restart Deck. The size passes the registry's finite-positive check and leaves the frame count at its usual 3600. Before the page can step or render even one frame, build synchronously allocates 400,000 owners and at least 800,000 keyed voices, then asks for their marks. An accidental large size can monopolize the UI thread or exhaust memory. The deck needs a workload cap enforced before construction, as other stress scenarios use.
- evidence: read
- severity: low
- fix: apps/stress/src/registry.ts
- size: line
- cause: unbounded eager construction from the browser size field
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 3 findings, files read: 5 -->
