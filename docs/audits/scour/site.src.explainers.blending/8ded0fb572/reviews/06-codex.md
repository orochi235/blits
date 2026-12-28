## The blend readout overlaps the pose on a narrow stage
- where: site/src/explainers/blending/Blend.tsx:135 (Blend)
- scenario: Hold the blend at 0 on a 256 px stage → the readout is centered at x=60 with baseline y=70, inside the vertical span of the nearby solid flat dot centered at x=51 and y=59. The readout needs clearance below the row so both are legible.
- evidence: read
- severity: low
- fix:
- size: line
- cause: no minimum height for the two drawing bands
- confidence: sure

## The handover marks precede the actual fade and deadline on late frames
- where: site/src/explainers/blending/Handover.tsx:62 (handoverScene)
- scenario: Play through 1.9 s with the last browser frame at 1.88 s and the next at 1.95 s → both options start the fade at 1.95 s because the callback discards the event time. In ramp mode, scrubbing through fixed preview frames starts the ramp at 1.9 s instead. In rest mode with the default 2.5 s deadline, the restless dot survives the plotted 4.4 s deadline until at least 4.45 s. The marks and the actual schedule should agree.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: untimed fade dispatched from an after-sync event with fixed chart marks
- confidence: sure

## The retarget cuts at the accepting frame rather than the selected time
- where: site/src/explainers/blending/Retarget.tsx:65 (retargetScene)
- scenario: Set the cut to 1100 ms and play from a browser frame at 1090 ms to the next at 1140 ms → the unqualified announcement places both anchors at 1140 ms while the chart marks 1100 ms. Scrubbing through the same cut on the player's fixed sampling grid places it at 1100 ms. The selected cut should set the anchor time in both paths.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: handoff announcement uses the current host timestamp
- confidence: sure

## The chart cursor trails the latest plotted sample
- where: site/src/explainers/blending/Retarget.tsx:128 (Retarget)
- scenario: Scrub to 1116 ms in Retarget → the player probes and records the position at 1116 ms but exposes the 1100 ms grid time in frame.t. The cursor is drawn left of the sample it is supposed to identify. Fade and Handover pass the same grid time to their charts.
- evidence: read
- severity: low
- fix: site/src/explainers/blending/Fade.tsx, site/src/explainers/blending/Handover.tsx
- size: line
- cause: chart cursor uses grid time while samples use exact time
- confidence: sure

## Files read

site/src/explainers/blending/Blend.tsx
site/src/explainers/blending/Fade.tsx
site/src/explainers/blending/Handover.tsx
site/src/explainers/blending/Retarget.tsx
site/src/explainers/blending/index.ts
site/src/explainers/blending/shared.ts

<!-- done: 4 findings, files read: 6 -->
