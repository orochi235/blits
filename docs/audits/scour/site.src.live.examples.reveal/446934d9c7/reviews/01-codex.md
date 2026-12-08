## Stopping the glow demo leaves its card row in the supplied root
- where: site/src/live/examples/glow.ts:22 (demo setup)
- scenario: Mount glow directly in an existing root, call the returned stop function, and mount it again in the same root → the old cards stay visible in their last pose next to the new cards. The stop function should remove the row it added. The gallery's Live component masks this by clearing the stage itself.
- evidence: read
- severity: low
- fix: site/src/live/examples/glow.ts
- size: line
- cause: appended row has no teardown callback
- confidence: sure

## Stopping the reveal demo leaves its text in the supplied root
- where: site/src/live/examples/reveal.ts:38 (demo setup)
- scenario: Mount reveal directly in an existing root, stop it during the hold, and mount it again in the same root → the old phrase stays frozen above the new animation. The stop function should remove the paragraph it added. The gallery's Live component masks this by clearing the stage itself.
- evidence: read
- severity: low
- fix: site/src/live/examples/reveal.ts
- size: line
- cause: appended paragraph has no teardown callback
- confidence: sure

## The reveal can wrap in the middle of a word
- where: site/src/live/examples/reveal.ts:39 (demo setup)
- scenario: Open the demo in a narrow viewport or zoom until the line needs to wrap → each character is a separate inline-block, so the browser can break a word such as “Concurrent” wherever the next letter stops fitting. Ordinary wrapping should keep words together while their letters animate individually.
- evidence: read
- severity: low
- fix: site/src/live/examples/reveal.ts, site/src/styles/examples.css
- size: function
- cause: per-character inline blocks lack word grouping
- confidence: sure

## Glow's seek history omits the pointer input that drives the animation
- where: site/src/live/examples/glow.ts:48 (demo setup)
- scenario: Hover Channel, move to Patch, then use the debug panel to scrub back through Channel's rise → the tape has no record of which card the input selected at those times, so replay between saved states can hold the input instead of reproducing the recorded rise. The mix needs input recording for historical poses to follow the historical pointer changes.
- evidence: read
- severity: medium
- fix: site/src/live/examples/glow.ts
- size: line
- cause: mix history leaves input recording disabled
- confidence: sure

## Files read

site/src/live/examples/glow.ts
site/src/live/examples/reveal.ts

<!-- done: 4 findings, files read: 2 -->
