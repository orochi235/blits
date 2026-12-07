## Explicit keyframe eases can be silently discarded when editing another channel at the same time
- where: apps/playground/src/blits/keys.ts:57 (stopsOf)
- scenario: A stop writes scale and opacity. Edit their timeline key eases to different named curves at the same timestamp. Saving merges the keys into a single stop and the later track's ease silently replaces the earlier track's edit. The editor should preserve the requested eases or reject an edit that its stop format cannot represent.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: design
- cause: per-track easing merged into one stop-level field
- confidence: sure

## Moving a key drops its step easing
- where: apps/playground/src/blits/keys.ts:63 (stopsOf)
- scenario: Import a scale stop at phase 0.5 with ease { steps: 4 }. Drag its key to phase 0.6. The track has no easing for the key because the adapter cannot display steps, and reconstruction searches the old stops at 0.6. The moved key loses its stepped segment even though only its time changed.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: design
- cause: unsupported eases tracked by timestamp instead of key identity
- confidence: sure

## Named easing selections make saved compositions fail to load
- where: apps/playground/src/blits/easing.ts:36 (toBlits)
- scenario: Select easeOutQuad in the key editor or the patch EaseField, then export the composition and import it again. The adapter stores the Penner name and playback accepts it, but load's easing predicate accepts only CSS names, linear, Béziers and supported step objects. The exported composition should load with the selected curve.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/load.ts
- size: line
- cause: easing adapter and saved-file validator accept different names
- confidence: sure

## Score traces skip stateful playback on frames between samples
- where: apps/playground/src/blits/course.ts:126 (tracing)
- scenario: Use a four-second or longer composition with stepMs off and a function patch whose step increments a counter on each frame. For a six-second composition the default track samples only 241 of 361 frames. The trace syncs on the other frames but never pulls or probes a solo on those frames, so its subject's step runs fewer times than in Player playback and the plotted counter is wrong.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: solo contributions evaluated only when recording samples
- confidence: sure

## A solo blend can take a different share from the full blend
- where: apps/playground/src/blits/cueBlend.ts:38 (cueBlend)
- scenario: Blend two function patches whose state factories initialize a selector to 0 and 1 respectively. Use a blend expression that returns setting.state.selector, and activate both members together. The full blend reads the signal once and shares the result between its members. The second member's solo reads the signal on the second member itself, so where the first member supplies the full blend's read of 0, the second member can plot a solo share of 1 while its full-mix share is 0.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: solo signal runs with the selected member's setting instead of the blend reader's setting
- confidence: sure

## Invalid packed RGB key values silently become other colors
- where: apps/playground/src/blits/spec.ts:187 (mixedStop)
- scenario: Import a key patch whose color is 16711680.5 or -1. The loader accepts finite numbers and mixedStop passes the value to oklab, whose bitwise extraction silently yields red or white. The same invalid packed RGB in a function patch is reported as a fault. Key patches should report the invalid color instead of drawing a coerced one.
- evidence: read
- severity: low
- fix:
- size: function
- cause: key color conversion skips packed RGB validation
- confidence: sure

## The score can sample the wrong frame when the composition ends between frames
- where: apps/playground/src/blits/course.ts:54 (frames)
- scenario: Set the composition length to 1001 ms. The midpoint of the default 241 samples is 500.5 ms, whose nearest played frame is 500 ms. The sampler rounds half of 61 frame intervals up to frame 31 at 516.67 ms because it treats the shortened last frame as a full interval. The trace and weights should sample the nearest frame to the requested score time.
- evidence: read
- severity: low
- fix:
- size: function
- cause: frame index rounded against a ceiled duration
- confidence: sure

## Invalid weight-expression results bypass the voice fault handler
- where: apps/playground/src/blits/spec.ts:85 (specOf)
- scenario: Set a voice's weight expression to () => undefined, or omit a return in one branch of a subject-dependent expression. The compiler sees a function and its runtime wrapper sees no exception. The mixer computes NaN for affected subjects and the fault readout stays empty. The author should see a weight fault, and those subjects should receive the zero fallback used when the expression throws.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: expression weight lacks return-value validation
- confidence: sure

## Files read

apps/playground/src/blits/course.ts
apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/easing.ts
apps/playground/src/blits/frame.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/spec.ts
<!-- done: 8 findings, files read: 7 -->
