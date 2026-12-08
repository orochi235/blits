## Blend animates its sweep readout separately from the mix
- where: site/src/explainers/blending/Blend.tsx:109 (Blend draw)
- scenario: Play the default sweep → every draw recomputes the cosine and chooses the indicator position independently of the mix output. The explainer should represent the sweep with blits voices or weights and draw the signal it probes, as CLAUDE.md requires.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: sweep calculated in the draw callback
- confidence: sure

## Blend clips all three pose names at phone widths
- where: site/src/explainers/blending/Blend.tsx:126 (Blend draw)
- scenario: Display the explainer at a 300 px stage width → the 138 px canvas gives the pose labels a baseline near y=141, cutting them off. The three pose names should fit beneath the scale.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed label offset below a proportional scale position
- confidence: sure

## Timeline labels run off the right edge at late event times
- where: site/src/explainers/blending/shared.ts:48 (timeline)
- scenario: Set Handover's deadline to 4100 ms → its marker is at 6000 ms, 12 px from the canvas edge, and the left-aligned label starts 5 px farther right. Only 7 px remain for the word deadline. Late Fade calls also clip their label on normal phone widths. Marker labels should stay within the canvas.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unconditional left alignment at the marker
- confidence: sure

## Timeline labels overlap when the handover deadline is short
- where: site/src/explainers/blending/shared.ts:49 (timeline)
- scenario: Set Leave to At rest and Deadline to 0 ms → fade() and deadline have identical text origins, so the labels overprint each other. The chart should identify both events legibly when they coincide or are close.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: marker labels share one baseline without collision handling
- confidence: sure

## The retargeted dot drops out as it reaches its second target
- where: site/src/explainers/blending/Retarget.tsx:54 (retargetScene)
- scenario: Play with the default 1100 ms cut → the second voice finishes about 1.6 s later and is retired without an ending hold. The drawn dot disappears when x is absent, and record() turns that absence into a jump to zero for the remainder of the four-second run. The demonstration should show the dot arriving at and holding its stated target of 1.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: finite voice has no freeze after its final key
- confidence: sure

## The second retarget voice can contribute before the first is cut
- where: site/src/explainers/blending/Retarget.tsx:55 (retargetScene)
- scenario: Set Cut over at to 100 ms with current enabled → on the scene frame at about 83.33 ms, the player's sixth sync has already reached mix time 100 ms and starts the second voice. The event still waits for scene time 100 ms. Since both voices sum x, the new voice briefly adds its captured position on top of the old voice instead of replacing it at a single cut.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: scheduled start uses mix time while retirement uses scene time
- confidence: sure

## Retarget target names are clipped on narrow phones
- where: site/src/explainers/blending/Retarget.tsx:109 (Retarget draw)
- scenario: Display the explainer at a 280 px stage width → its height is 129 px and the target text baseline is about 1.5 px from the top, cutting off the names. The two targets should remain labeled on the smallest supported page widths.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed upward label offset on a proportional stage
- confidence: sure

## Late Fade settings cut off most of the advertised fade-out
- where: site/src/explainers/blending/Fade.tsx:24 (fadeConfig)
- scenario: Set Call fade() at to 4200 ms → the 4400 ms run shows only about 200 ms of the promised 1200 ms fade-out. The default repeat then reverses or the viewer's repeat setting restarts or stops, so the trace never shows this setting fading to zero. Every offered call time should leave room to see the full ramp.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: latest call time reserves only 200 ms
- confidence: sure

## The 400 ms handover can start a new hop while the caption says all dots sink
- where: site/src/explainers/blending/Handover.tsx:83 (Handover)
- scenario: Select Over 400 ms → the second dot, staggered by 170 ms, sits at rest when fade is called at 1900 ms. It begins another hop around 2170 ms while the envelope is still positive and rises off the baseline before the envelope ends. The caption should describe the shared decrease in weight, since the underlying hop keeps running during the fade.
- evidence: read
- severity: low
- fix:
- size: line
- cause: caption equates a decreasing envelope with monotonically decreasing lift
- confidence: sure

## Files read

site/src/explainers/blending/Blend.tsx
site/src/explainers/blending/Fade.tsx
site/src/explainers/blending/Handover.tsx
site/src/explainers/blending/Retarget.tsx
site/src/explainers/blending/index.ts
site/src/explainers/blending/shared.ts

<!-- done: 9 findings, files read: 6 -->
