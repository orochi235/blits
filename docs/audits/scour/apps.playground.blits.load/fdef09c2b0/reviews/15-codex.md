## Filename sanitization splits ordinary Persian words at their join controls
- where: apps/playground/src/blits/file.ts:11 (fileName)
- scenario: Save a composition named `می‌روم` with the standard Persian zero-width non-joiner between the prefix and verb. The filename becomes `می-روم.blits.json` because the filter turns the internal join control into punctuation. It should preserve the spelling in the filename, including the join control that shapes the letters.
- evidence: read
- severity: low
- fix: apps/playground/test/file.test.ts
- size: line
- cause: sanitization removes join controls before grapheme segmentation
- confidence: sure

## A fully delayed timeline lane shows its final value early when the last key precedes the end
- where: apps/playground/src/blits/keys.ts:101 (tracksOf)
- scenario: In a 1000 ms keys patch, put scale 1 at 0 and scale 2 at 500 ms, then set the scale lane's delay to 1000 ms. Timeline sampling at 750 ms is past its final plotted key and reads 2. Playback still reads 1 through 999 ms because the engine holds channel phase at 0, then switches to 2 at 1000 ms.
- evidence: read
- severity: medium
- fix: apps/playground/test/keys.test.ts
- size: function
- cause: held playback is represented by editable keys at authored times with no endpoint sample
- confidence: sure

## A fully delayed graph can show an intermediate plateau even for numeric keys
- where: apps/playground/src/blits/keys.ts:43 (holdAt)
- scenario: Give a 1000 ms scale lane values 1 at 0, 2 at 250 ms, 2 at 750 ms, and 3 at 1000 ms, and wait 1000 ms. The graph's segment between the two 2s stays at 2, since an easing between equal endpoints cannot produce 1. Playback holds scale 1 across that segment.
- evidence: read
- severity: low
- fix: apps/playground/test/keys.test.ts
- size: design
- cause: graph hold encoded as an ease between authored endpoints
- confidence: sure

## A fully delayed lane can hold the wrong value when imported stops are out of order
- where: apps/playground/src/blits/keys.ts:88 (tracksOf)
- scenario: Open a file with a 1000 ms scale lane delayed by 1000 ms and stops listed at phases 0.5, 0, and 1 with values 2, 1, and 3. The loader accepts that order and blits sorts by phase before playing, holding scale 1. The timeline picks the first entry in file order, so its interpolator holds scale 2 between keys.
- evidence: read
- severity: low
- fix: apps/playground/test/keys.test.ts
- size: function
- cause: hold value and predecessor derived from file order
- confidence: sure

## The timeline drops color path handles when sampling between keys
- where: apps/playground/src/blits/keys.ts:103 (tracksOf)
- scenario: Open a keys patch with identical red color values at phases 0 and 1 and an outgoing color handle `[0.2, 0, 0, 0]` on the first stop. The file loader accepts the handle and playback applies it to the converted OKLab values, so the color lightens between the stops. The timeline interpolator only builds handled paths for offset and samples constant red throughout.
- evidence: read
- severity: low
- fix: apps/playground/test/keys.test.ts
- size: function
- cause: handled vector interpolation only wired for offset
- confidence: sure

## Files read

apps/playground/src/blits/easing.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/load.ts

<!-- done: 5 findings, files read: 4 -->
