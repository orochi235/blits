## A pull exposes a later voice’s committed retarget to an earlier callback
- where: src/engine/lanes/crowd/sample.ts:285 (move)
- scenario: In a mix without history, cue an off-lane patch before a spring and warm up both with pulls over the same subjects. Give the spring a timed retarget at voice time 540, then pull at 600. Have the earlier patch use `spring.read(subject, 530)` to compute its output. The fill commits the spring’s retarget before the earlier patch runs and can discard the stretch that covers 530. The earlier patch observes the new stretch where a general-path pull still reads the old stretch in voice order.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the early-commit guard checks whether the pull will read the subject but ignores reads from earlier callbacks
- confidence: sure

## A throwing tween easing can decrement a subject’s idle count twice during crowd retirement
- where: src/engine/lanes/crowd/rows.ts:347 (leaveCrowd)
- scenario: Let a named tween crowd sample while busy and then go idle as probes become sparse. Retire a tween while another voice still writes its channel. After another tween sample has displaced its easing result from the memo, let the retired tween’s custom easing throw once when `settle` reconstructs its last bare sample. The row still has its slot and seat, but the placement index and idle count have already been updated. A later qualification retries the departure and decrements the count again. A subject whose idle count becomes negative keeps taking the general path after all idle voices leave.
- evidence: read
- severity: low
- fix:
- size: function
- cause: placement and idle accounting change before sample reconstruction can throw
- confidence: likely

## Files read

src/engine/lanes/crowd/rows.ts
src/engine/lanes/crowd/sample.ts

<!-- done: 2 findings, files read: 2 -->
