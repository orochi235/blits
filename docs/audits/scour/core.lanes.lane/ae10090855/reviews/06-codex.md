## Retargeting can write a saved tween sample into a vacated lane row
- where: src/engine/lanes/lane.ts:336 (Lane.fix)
- scenario: A laned tween has two subjects with different durations and its last row has a bare sample. Retarget that subject between fills. Reconstructing its previous sample calls the tween's custom easing on a cache miss. If that callback drops the first subject, `Lane.remove` immediately swap-moves the last row into the first. `fix` resumes and stamps the old row, leaving the live row marked bare. A later read can reconstruct the old sample after the stretch has changed, instead of keeping the sample from before the retarget.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/bare.ts, src/engine/lanes/crowd/sample.ts
- size: design
- cause: callback during bare sample reconstruction invalidates the saved row index
- confidence: likely

## Files read

src/engine/lanes/lane.ts

<!-- done: 1 findings, files read: 1 -->
