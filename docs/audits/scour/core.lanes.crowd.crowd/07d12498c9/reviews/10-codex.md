## A bare tween can fold into a discarded channel buffer after its easing probes a new subject
- where: src/engine/lanes/crowd/bare.ts:97 (bareRows)
- scenario: Warm up a busy crowd of named tweens on a numeric sum channel, with the mix's subject numbers at capacity. During the next fill, have one tween's custom easing probe a new subject. The nested probe can number it and grow the lane channels. The tween writes its contribution into the old values buffer saved before the easing call, so the outer probe can read the channel's rest instead of the tween's value.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: channel buffer retained across an easing callback
- confidence: sure

## A crowd fill can resample a tween already read by a nested probe in that frame
- where: src/engine/lanes/crowd/bare.ts:42 (bareRows)
- scenario: In a warmed-up crowd, give two named tweens different custom easings and put A before B. During the first fill of a new frame, A's easing probes B and then changes a plain variable that controls B's easing. The nested probe reads B on the general path and caches its delta. A finishes its own easing evaluation, replacing the easing memo entry. The crowd still uses the `probed` value captured before A ran, so it samples B again with the new easing value. A subsequent lane probe of B in the same frame reads that new value instead of reusing the delta already read that frame, as `move` does. The general crowd loop has the same stale check when it takes its closed-form motion path.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts
- size: function
- cause: probe activity cached across callbacks that can probe the mix
- confidence: sure

## Files read

src/engine/lanes/crowd/bare.ts
src/engine/lanes/crowd/crowd.ts
src/engine/lanes/crowd/placed.ts
src/engine/lanes/crowd/seat.ts

<!-- done: 2 findings, files read: 4 -->
