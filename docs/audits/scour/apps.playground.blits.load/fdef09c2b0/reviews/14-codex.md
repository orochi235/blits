## The ease-in-out editor previews a different curve from playback
- where: apps/playground/src/blits/easing.ts:12 (toWeasel)
- scenario: Select the CSS ease-in-out preset in EaseField. Its preview uses a second control point of (0, 1), while the playback curve uses (0.58, 1). Conversely, editing a custom cubic to (0.42, 0, 0, 1) saves it as ease-in-out and changes the played curve. The preview and saved curve should agree in both directions.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: incorrect CSS control point in the shared conversion table
- confidence: sure

## A fully delayed lane can show its final value before playback does
- where: apps/playground/src/blits/keys.ts:101 (tracksOf)
- scenario: Give a 1000 ms scale lane keys 1 at 0% and 2 at 75%, then set its channel delay to 1000 ms through ChannelTiming. The sampled track has its last key at 750 ms and holds 2 thereafter, so the timeline shows 2 at 900 ms. Engine shift still returns phase 0 at 900 ms and the voice stays at 1 until 1000 ms. The preview needs to hold through the end even when the last authored key is earlier.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: authored key positions also serve as playback sampling endpoints
- confidence: sure

## Fully delayed lanes can hold the wrong stop when the input is out of order
- where: apps/playground/src/blits/keys.ts:88 (tracksOf)
- scenario: Open a valid composition with scale stops listed in order 100% (value 3), 0% (value 1), 50% (value 2), and delay equal to its period. At 25%, the timeline interpolator holds 3 because it selects the first listed stop, while the engine sorts stops and holds 1. The held graph also computes segment endpoints in input order.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: held values and graph segments use input order instead of chronological order
- confidence: sure

## The delayed graph shows a plateau at the wrong scale
- where: apps/playground/src/blits/keys.ts:43 (holdAt)
- scenario: Set scale keys to 1 at 0%, 2 at 33%, 2 at 67%, and 3 at 100%, then set a full-period delay. The graph's segment between the middle keys stays at 2 because holdAt falls back to zero when both authored endpoints are equal. Playback stays at 1 through that segment. A graph interpolating between two displayed endpoint values of 2 cannot express the hold at 1 through easing alone.
- evidence: read
- severity: low
- fix:
- size: function
- cause: held graph encodes a value override only as an easing fraction
- confidence: sure

## Filename sanitization breaks joined text before grapheme segmentation
- where: apps/playground/src/blits/file.ts:11 (fileName)
- scenario: Use the Hindi title क्‍ष, containing a zero-width joiner between the virama and ष. The sanitizer replaces the joiner with a hyphen and downloads क्-ष.blits.json. The joiner is inside the title's letter cluster, so it should not introduce a word separator.
- evidence: read
- severity: low
- fix:
- size: function
- cause: code-point filtering splits letter clusters before segmenting them
- confidence: sure

## Files read
apps/playground/src/blits/easing.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/load.ts

<!-- done: 5 findings, files read: 4 -->
