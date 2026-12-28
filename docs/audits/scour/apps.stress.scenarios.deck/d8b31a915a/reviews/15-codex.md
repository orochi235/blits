## Rotating done promises can make the final check hang
- where: apps/stress/src/scenarios/deck/done.ts:44 (hook)
- scenario: A build stays done, but a completion regression gives its handle a different pending promise on each frame. Each replacement starts a fresh grace window, so outstanding() stays true and scenario.check() keeps stepping and attaching handlers forever. A voice that stays done without resolving should fail within a bounded number of frames, even if its promise identity changes.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/scenario.ts
- size: function
- cause: completion deadline can be renewed indefinitely
- confidence: sure

## Fresh replays can compare poses at the wrong mix time
- where: apps/stress/src/scenarios/deck/scenario.ts:141 (check)
- scenario: For a post-slide checkpoint, the replay seek lands correctly but a clock regression makes the replay's last sync stop one frame short. Both times are after all builds have ended, so every pose still matches and the check passes. Replays should verify that the final mix time matches the checkpoint before comparing poses.
- evidence: read
- severity: medium
- size: line
- cause: replay verifies the seek time only
- confidence: sure

## A debugger hold queues presenter presses that the script reports as failed
- where: apps/stress/src/scenarios/deck/script.ts:62 (go)
- scenario: Open the stress deck with ?panel and hold its clock before the first scheduled press. The browser keeps stepping frames and Mix.seek defers the press until the hold is freed. The immediate time comparison calls it a miss and leaves the presenter index unchanged. After release the queued seek moves the deck anyway, and the next NEXT is calculated from the old index and can repeat the same build.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/scenario.ts
- size: design
- cause: presenter assumes every seek completes before returning
- confidence: sure

## Build labels overflow their cards on narrow canvases
- where: apps/stress/src/scenarios/deck/view.ts:34 (draw)
- scenario: At the 80 px canvas width covered by the deck drawing tests, the card is 28.8 px wide and the text starts 10 px inside it. A normal 15 px system-font label such as “build 0” exceeds the remaining 18.8 px, so part of the dark label is drawn on the dark canvas beyond the card. The label should fit inside the card.
- evidence: read
- severity: low
- size: line
- cause: text width is independent of card width
- confidence: sure

## Fresh replay setup discards malformed start-mark findings
- where: apps/stress/src/scenarios/deck/scenario.ts:134 (check)
- scenario: The existing test setup can omit a start mark from a freshly constructed replay deck while leaving the live deck and pose evaluation intact. build() returns markIssue for that replay, but check() inspects only the live deck's markIssue. The replay seeks using the scheduled time and can pass every pose comparison despite the missing mark.
- evidence: read
- severity: low
- size: line
- cause: replay setup result is only partially checked
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 5 findings, files read: 5 -->
