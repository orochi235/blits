## File loading accepts linear easing points that the engine refuses
- where: apps/playground/src/blits/easing.ts:26 (inputsOf)
- scenario: Import a keys patch with ease {"linear":[[0,0,0.25,0.5],1]}. The loader counts three inputs on the first point and accepts the score, but blits' linearPoints refuses any point with more than two inputs. The timeline then calls curve on the imported ease while building its tracks and throws. Import should reject the malformed ease.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing tuple length cap
- confidence: sure

## A channel delayed for its whole pass still animates in the key timeline
- where: apps/playground/src/blits/keys.ts:26 (timeOf)
- scenario: Set a scale patch's period and scale delay both to 1000 ms, with scale keys 1 at phase 0 and 2 at phase 1. The timeline puts its keys at 0 and 1000 ms and interpolates to 1.5 halfway through. The engine's shift holds phase 0 until the end, where it jumps to phase 1. The timeline should show that hold and jump.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: collapsed delay represented by an interpolation segment
- confidence: sure

## Timeline edits erase authored vector path handles
- where: apps/playground/src/blits/keys.ts:119 (stopsOf)
- scenario: Open a composition whose offset stops have valid incoming or outgoing handles. The runtime receives those handles via mixedStop. Edit an unrelated scale key in the same patch. The timeline rebuilds all stops, copying their ease but omitting their handles, so the offset path becomes straight. Editing scale should preserve the surviving offset keys' handles.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stop reconstruction drops per-channel metadata
- confidence: sure

## A valid vector path is shown as a straight line in the key timeline
- where: apps/playground/src/blits/keys.ts:10 (interpolateOf)
- scenario: Import offset keys from [0,0] to [100,0] with outgoing and incoming handles of [0,100]. Playback follows the cubic and passes through [50,75] at halfway, while the key timeline samples [50,0]. The timeline should show the authored path.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: componentwise interpolation ignores the authored handles
- confidence: sure

## Fast angle tracks can show rotation in the opposite direction
- where: apps/playground/src/blits/course.ts:238 (advanceTurn)
- scenario: Use the looping function patch from the course test with turn equal to 360 times phase and an angle rule, and set its rate to 4 and its patch period to 100 ms. At that rate it turns 240 degrees per 60 Hz frame. The unwrapping assumes every interval took the shorter arc and records a negative 120-degree step, so the graph shows backward rotation during forward playback.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: shortest-arc inference aliases fast turns
- confidence: sure

## The loader admits malformed vector handles that disable the voice
- where: apps/playground/src/blits/load.ts:55 (stop)
- scenario: In a two-key offset path, import a first stop with handles {"offset":{"out":null}}. The stop validator accepts it unchanged. mixedStop passes it through to blits, where path construction treats null as an offset vector and tries to index it, so the imported voice fails to compile. Import should reject the malformed handle.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing validation of stop handles
- confidence: sure

## Files read
apps/playground/src/blits/color.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/easing.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/load.ts
apps/playground/src/blits/weight.ts

<!-- done: 6 findings, files read: 7 -->
