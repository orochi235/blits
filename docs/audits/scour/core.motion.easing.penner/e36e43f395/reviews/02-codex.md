## Fitted easing curves reverse direction where the Penner functions are monotonic
- where: src/values/motion/easing/penner.ts:48 (penner)
- scenario: In a 0-to-1000 scalar tween using easeInOutCubic (line 50), phase 0.03 produces about -1.11 and phase 0.97 produces about 1001.11 before settling at 1000. The Penner cubic stays between the endpoints and moves forward throughout. The same unconstrained fit introduces smaller reversals in easeInCubic, easeOutCubic, easeOutQuart, easeInQuint, easeOutQuint, easeOutSine, and easeInOutSine.
- evidence: read
- severity: low
- fix: scripts/penner/fit.mjs
- size: function
- cause: fit minimizes value error without preserving monotonicity
- confidence: sure

## Editing exported easing data can change the built-in name or make it disagree with exported data
- where: src/values/motion/easing/penner.ts:10 (penner)
- scenario: A JavaScript host obtains penner.easeInQuad.bezier to customize its own exported animation and writes to its second coordinate. The nested array is writable at runtime. If the write precedes the first curve('easeInQuad') call, it changes the built-in named curve for every consumer. If the curve was already built, the named curve still uses the old coordinates while hosts reading penner.easeInQuad export the new ones. The built-in name and its public data should remain in agreement regardless of who requested the name first.
- evidence: read
- severity: low
- fix: scripts/penner/fit.mjs
- size: function
- cause: public writable data is also the input to an identity-cached curve
- confidence: sure

## Files read

src/values/motion/easing/penner.ts

<!-- done: 2 findings, files read: 1 -->
