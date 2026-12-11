## Returning to a hidden tab before its next frame lets the trip jump ahead
- where: site/src/live/guides/frame-loop.ts:199 (focus)
- scenario: Switch tabs during a trip and return several seconds later, with animation frames suspended in between. Focus arrives before the next frame, clears resting and rises the voice without rebasing. The next ticker sync counts the entire background gap, potentially finishing the trip instead of resuming from its settled position.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: focus bypasses the settle deadline and resume rebase
- confidence: sure

## Refocusing after a debug seek can replace the frame-loop demo's recorded future
- where: site/src/live/guides/frame-loop.ts:178 (going)
- scenario: Record a blur fade and its recovery during a trip. Blur again during that same trip, then use the detached debug panel to seek to the earlier fade and free the clock. On return the saved settle rises the now-restored fading trip. This records a new rise and cuts off the recorded recovery and any later calls that should replay from the seek.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: future tape checked when settling starts and ignored when rising
- confidence: sure

## Data loaded discards the slider's forward range while the panel preserves that history
- where: site/src/live/guides/in-order.ts:142 (onLoad)
- scenario: Run the demo, announce Data loaded, then hold and rewind with the debug panel to before the announcement. Click Data loaded on the demo while the panel still holds it. The hold suppresses tape recording behind the live edge and preserves the future, but the click resets the demo slider maximum to the current time. The slider loses access to the retained forward interval until the clock reaches it again.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unconditional frontier reset after announcing
- confidence: sure

## Refocusing the React demo can replace the recorded future after a debug seek
- where: site/src/live/guides/react-stage.tsx:93 (StageProvider)
- scenario: Record a focus fade and recovery while breathing. Blur a second time, seek with the detached debug panel to the earlier in-progress fade of that breathing voice, and free the clock. Refocusing uses the second settle's saved handle to rise the restored voice, recording a call that replaces the original recovery and later recorded interactions. The settle selector checks for recorded calls ahead, but the rise predicate does not.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: resume predicate checks hover departure only
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts

<!-- done: 4 findings, files read: 5 -->
