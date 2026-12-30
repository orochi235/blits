## A fully delayed channel can show its final value before the patch ends
- where: apps/playground/src/blits/keys.ts:101 (tracksOf)
- scenario: Give a 1,000 ms scale patch stops at phases 0 and 0.75 with values 1 and 2, and set its scale delay to 1,000 ms in Channel Timing. The sampled lane's last key is at 750 ms, so at 900 ms it reads 2. The engine still reads 1 because its delayed phase stays at 0 until 1,000 ms.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: authored marker positions also drive runtime sampling
- confidence: sure

## A fully delayed lane chooses its held value in file order
- where: apps/playground/src/blits/keys.ts:88 (tracksOf)
- scenario: Import a keys patch whose scale stops are listed as phase 1 with value 2, then phase 0 with value 1. With a full-period scale delay, the lane's interpolation between those keys returns 2 because the first file entry supplies the held value. The engine sorts stops by phase and reads 1 until the end.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: held interpolation uses unsorted stops
- confidence: sure

## A fully delayed lane graphs equal intermediate values at the wrong height
- where: apps/playground/src/blits/keys.ts:43 (holdAt)
- scenario: Set a full-period delay on a scale lane with values 1, 2, 2, 3 at phases 0, 0.25, 0.75, 1. The curve graph between the two 2 keys stays at 2 because interpolating equal endpoints cannot produce 1 at any eased fraction. The engine holds 1 throughout that interval.
- evidence: read
- severity: low
- fix: apps/playground/src/app/PatchPanel.tsx
- size: design
- cause: a held value is encoded as an easing of the authored endpoints
- confidence: sure

## Setting a keys patch's period to zero stacks all of its key markers
- where: apps/playground/src/blits/keys.ts:30 (timeOf)
- scenario: Set a patch with scale keys at phases 0, 0.5, and 1 to a zero period in the Patch panel. The editor continues to display a timeline of duration 1 ms, but all three markers occupy the same position and dragging any of them cannot preserve a new authored phase because stopsOf maps every moved key to phase 0. The authored keys should remain individually editable for when the period is increased again.
- evidence: read
- severity: low
- fix: apps/playground/src/app/PatchPanel.tsx
- size: design
- cause: zero playback duration doubles as the authored editing scale
- confidence: sure

## Files read

apps/playground/src/blits/easing.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/load.ts

<!-- done: 4 findings, files read: 4 -->
