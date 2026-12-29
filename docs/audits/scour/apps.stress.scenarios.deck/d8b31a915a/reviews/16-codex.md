## A second ending can pass without its own done resolution
- where: apps/stress/src/scenarios/deck/done.ts:124 (end)
- scenario: Extend the controlled-handle revival sequence in deck-detail.test.ts. A voice is scanned as done with pending promise A, is scanned as live after a seek back, then is scanned as done again before grace expires while still showing A. Resolve A once. The second ending adopts the first ending's record and removes it from owed, so one resolution satisfies both and the watcher reports success. Each ending should be judged separately.
- evidence: read
- severity: medium
- size: function
- cause: one ending record reused across revivals
- confidence: sure

## The watcher accepts voices that end before their slide is over
- where: apps/stress/src/scenarios/deck/done.ts:190 (scan)
- scenario: In the controlled-handle setup in deck-detail.test.ts, let a voice scheduled to end at mix time 1000 become done and resolve at mix time 500. The ending is accepted because the scheduled time is only consulted for handles still live. In the deck, this would let a build finish during its required hold and disappear early. Both fresh replays can share that same behavior, so comparing their poses with the live deck does not catch it.
- evidence: read
- severity: medium
- size: function
- cause: scheduled end only checked for lateness
- confidence: sure

## Scrubbing before the last target records false mid-build samples
- where: apps/stress/src/scenarios/deck/scenario.ts:81 (record)
- scenario: Let the stress browser reach a later build, then use the debug panel to hold and seek to a time before that build starts. The browser continues to call verify while held. Record feeds the frames into the mid-build reservoir under the old target, so they can evict genuine entrance frames. A replay of such a checkpoint asks for a negative host-time delta from that target's start. The mid-build reservoir should only admit frames inside the target's entrance.
- evidence: read
- severity: low
- size: line
- cause: missing lower bound on entrance time
- confidence: sure

## A voice can become done after its grace period without a finding
- where: apps/stress/src/scenarios/deck/done.ts:201 (scan)
- scenario: In the overdue-handle sequence in deck-detail.test.ts, let frame 1 be the first frame past the scheduled end. Keep the voice live through frame 61, then make it done and resolve its promise at frame 62. Frame 62 is outside the 60-frame grace period, but the done branch clears the overdue timestamp before checking it and accepts the completion.
- evidence: read
- severity: medium
- size: function
- cause: overdue deadline checked only while still live
- confidence: sure

## Cards overlap on a short stress canvas
- where: apps/stress/src/scenarios/deck/view.ts:19 (draw)
- scenario: With a docked viewport about 100 CSS pixels tall, the stress page sizes the canvas to about 60 pixels. On a six-build slide the row spacing is about 2 pixels, and each card is at least 4 pixels tall. Later cards paint over preceding cards and their labels. The layout should keep the cards distinct at the canvas height passed by the page.
- evidence: read
- severity: low
- size: function
- cause: minimum card height exceeds available row spacing
- confidence: sure

## Files read
apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 5 findings, files read: 5 -->
