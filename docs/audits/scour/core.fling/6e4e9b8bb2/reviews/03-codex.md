## A release outside a target without pointer capture leaves the drag stuck
- where: src/fling.ts:141 (down)
- scenario: Attach to a target such as a ShadowRoot that supplies the listener methods without pointer capture. Press inside it, move outside, and release outside. The release never reaches the target, so the old pointer ID stays active and subsequent presses are ignored. The drag should end when the active pointer is released.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: target-local release handling without guaranteed capture
- confidence: sure

## Normal release and cancellation leave explicit capture active on stand-in targets
- where: src/fling.ts:183 (up and cancel)
- scenario: Use a supported stand-in whose capture methods explicitly control event routing. After pointerup or pointercancel, fling forgets the ID without releasing it. Calling the returned teardown afterward also skips release, so the stand-in still routes events to the ended drag's target. Both terminal events should relinquish the capture.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: explicit release only runs during active teardown
- confidence: sure

## A subject caught just inside the overscroll limit can be pulled farther out
- where: src/fling.ts:163 (place)
- scenario: With an upper bound of 1000 and give of 120, catch the subject at 1119. The catch is beyond the 1118.8 handoff threshold, so the outward drag should leave it at 1119. A 10,000 px outward drag instead moves it to about 1119.18 because the resisted candidate overtakes the caught position. The lower edge has the mirrored behavior.
- evidence: read
- severity: low
- fix:
- size: line
- cause: resisted candidate bypasses the caught-position clamp
- confidence: sure

## Pressing a spring does not hold it still
- where: src/fling.ts:150 (down)
- scenario: Attach fling to a spring currently moving toward a different target. Press and hold the pointer still while the mix advances. The zero push and set leave the spring's target in place, so it resumes moving toward that target without any pointer movement. The adapter accepts springs and promises to stop the subject where it is on press.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: zero velocity does not disable a spring's restoring force
- confidence: sure

## A bounds callback that throws leaves the next drag blocked
- where: src/fling.ts:143 (down)
- scenario: A custom motion's bounds callback reads layout data and throws on a press while that data is unavailable. Fling has already captured and recorded the pointer but has yet to initialize its position and velocity state. A subsequent move can use empty or previous-gesture state, and another press is ignored while the failed gesture remains active. A failed press should leave fling ready for the next gesture.
- evidence: read
- severity: low
- fix:
- size: function
- cause: capture and active ID are committed before initialization succeeds
- confidence: sure

## A fresh vector tracker returns scalar zero
- where: src/fling/track.ts:43 (track)
- scenario: Create `track<[number, number]>()` and destructure its velocity before the first pointer sample, such as during the initial render of a velocity indicator. The call is statically typed as a two-number tuple but returns the number 0, and destructuring throws. Clearing the tracker before the first sample has the same result.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: generic vector shape is unavailable at runtime before the first sample
- confidence: sure

## One NaN timestamp prevents the tracker from evicting samples
- where: src/fling/track.ts:47 (add)
- scenario: A stream adapter passes a NaN timestamp while its clock initializes, followed by ordinary timestamps. Every subsequent add fails the age comparison against that first timestamp. The arrays keep growing and velocity stays zero because the regression's mean time is NaN.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unvalidated timestamp defeats age comparisons
- confidence: sure

## A drag keeps using old bounds after a resize
- where: src/fling.ts:143 (down)
- scenario: A scroll glide supplies per-subject bounds based on the viewport size. Start dragging with an upper bound of 1000 and give of 0, then enlarge the viewport so the upper bound becomes 600. The same drag can still set the scroll position to 900 because bounds are only read on press. This exceeds the current hard edge.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: gesture-long snapshot of dynamic bounds
- confidence: sure

## Files read

src/fling.ts
src/fling/track.ts

<!-- done: 8 findings, files read: 2 -->
