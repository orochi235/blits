## The handover chart marks the requested time even when the fade starts later
- where: site/src/explainers/blending/Handover.tsx:62 (handoverScene)
- scenario: If a browser frame skips from 1880 ms to 2000 ms, the after-sync event first calls fade at 2000 ms. Ramp mode starts there despite the 1900 ms marker, and rest mode with the default 2500 ms deadline drops the restless dot at or after 4500 ms despite its 4400 ms marker. The marks should describe the timing of the fade the engine actually runs.
- evidence: read
- severity: medium
- fix: site/src/explainers/blending/Handover.tsx
- size: function
- cause: fixed chart marks for a fade relative to the accepting frame
- confidence: sure

## Retarget can miss its second target at the end of the run
- where: site/src/explainers/blending/Retarget.tsx:65 (retargetScene)
- scenario: Set Cut over at to 2400 ms and play live. If the first frame accepting the event lands at 2410 ms, the handoff is announced at 2410 ms and the second voice finishes at 4010 ms. Scrubbing to the 4000 ms endpoint after that handoff leaves the dot short of 1, whereas a fresh fixed-step preview cuts at 2400 ms and reaches 1 at the same endpoint.
- evidence: read
- severity: medium
- fix: site/src/explainers/blending/Retarget.tsx
- size: function
- cause: handoff announced at the accepting frame rather than the scheduled cut
- confidence: sure

## A stacked event caption shortens the time cursor across the entire chart
- where: site/src/explainers/blending/shared.ts:67 (timeline)
- scenario: On a 320 px mobile viewport with a 288 px canvas, set Handover's deadline to 0. The coincident fade and deadline captions use two rows, leaving the time cursor about 16 px tall in a 54 px plot even when scrubbing anywhere far from those labels. It ends above the resting trace, so it cannot show which point on that trace is current. The cursor should span the plot where there is no caption in its path.
- evidence: read
- severity: low
- fix: site/src/explainers/blending/shared.ts
- size: function
- cause: cursor clipping uses caption heights without testing horizontal overlap
- confidence: sure

## Files read

site/src/explainers/blending/Blend.tsx
site/src/explainers/blending/Fade.tsx
site/src/explainers/blending/Handover.tsx
site/src/explainers/blending/Retarget.tsx
site/src/explainers/blending/index.ts
site/src/explainers/blending/shared.ts

<!-- done: 3 findings, files read: 6 -->
