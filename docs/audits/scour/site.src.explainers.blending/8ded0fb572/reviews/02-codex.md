## The blend marker keeps showing a blend after the poses settle to rest
- where: site/src/explainers/blending/Blend.tsx:109 (Blend)
- scenario: Play Sweep and switch away while the row is lifted. The explainer settles the rendered poses toward rest, but the draw callback keeps computing the marker from the frozen timestamp, so its indicated blend no longer describes the solid row. CLAUDE.md also requires the frame loop to draw motion supplied by voices. The marker should read a channel driven by the scene.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: draw-time recomputation of the blend signal
- confidence: sure

## The blend scale labels are clipped on phone-width canvases
- where: site/src/explainers/blending/Blend.tsx:126 (Blend)
- scenario: At a canvas width of 320 px, the stage is about 147 px tall and the shape label baselines are at about 149 px. The labels are cropped at the bottom, hiding parts of the names that identify the three stops. They should fit inside the stage.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed label offset from a proportional baseline
- confidence: sure

## Late timeline annotations run off the canvas
- where: site/src/explainers/blending/shared.ts:48 (timeline)
- scenario: Set Handover's deadline to 4100 ms. Its mark lands at the right edge of the plot and the left-aligned label starts within the last 7 px of the canvas. Most of “deadline” is clipped. Fade's late settings can clip “fade()” the same way. The labels should fit alongside their marks.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unbounded right-side label placement
- confidence: sure

## A zero deadline makes the two Handover annotations overwrite each other
- where: site/src/explainers/blending/shared.ts:48 (timeline)
- scenario: Set Handover to At rest with a 0 ms deadline. The fade and deadline are both at 1900 ms, so their labels have the same origin and baseline and are drawn over each other. Both events should remain legible.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: marks share an annotation row without collision handling
- confidence: sure

## Retarget can play both voices before the advertised cut
- where: site/src/explainers/blending/Retarget.tsx:55 (retargetScene)
- scenario: Set Cut over at to 100 ms and leave “Second voice starts where the dot is” enabled. The player first syncs the mix at 16.67 ms while displaying time 0. At the displayed 83.33 ms frame the accumulated sync time has already reached 100 ms, so the second voice starts from the preceding pose and is added to the still-live first voice. The first voice is removed by the scene event at displayed time 100 ms. The user sees a forward jump and a snap back instead of a continuous handoff. The start and the removal should use the same cut.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: voice start and fade scheduled on different clocks
- confidence: sure

## The retargeted dot jumps back to zero before the run ends
- where: site/src/explainers/blending/Retarget.tsx:54 (retargetScene)
- scenario: With the default 1100 ms cut, the second voice ends about 2700 ms into the 4000 ms run. It retires without holding its last stop, so the sum channel returns to its rest value of 0 and the dot and trace jump back to the origin. They should hold the demonstrated target of 1 through the end of the run.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: finite target voice has no end freeze
- confidence: sure

## Retarget's target names are cut off on narrow screens
- where: site/src/explainers/blending/Retarget.tsx:109 (Retarget)
- scenario: On a 288 px canvas, the stage is 132 px tall and both target-name baselines sit about 2 px below its top. Most of both labels is drawn outside the canvas. The target flags should retain readable names.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed label offset above a proportional position
- confidence: sure

## Late fade settings cut off most of the advertised fade
- where: site/src/explainers/blending/Fade.tsx:24 (fadeConfig)
- scenario: Set Call fade() at to 4200 ms. Only 200 ms of the 1200 ms fade fits in the 4400 ms run. Once mode stops with the wave still lifted, and Boomerang reverses before the voice reaches rest. The control should allow the full documented fade to play at every offered setting.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: slider maximum reserves less time than the fade duration
- confidence: sure

## The Handover caption promises a downward motion the ramp does not produce
- where: site/src/explainers/blending/Handover.tsx:83 (Handover)
- scenario: Choose Over 400 ms and watch the unstaggered first dot around the 1.9 s call. It is at the zero-lift part of its hop then, but begins another hop around 2 s while fade weight remains positive. The caption says every dot sinks at once. It should describe the simultaneous reduction in weight while the hop continues.
- evidence: read
- severity: low
- fix:
- size: line
- cause: caption describes weight reduction as decreasing lift
- confidence: sure

## Files read

site/src/explainers/blending/Blend.tsx
site/src/explainers/blending/Fade.tsx
site/src/explainers/blending/Handover.tsx
site/src/explainers/blending/Retarget.tsx
site/src/explainers/blending/index.ts
site/src/explainers/blending/shared.ts

<!-- done: 9 findings, files read: 6 -->
