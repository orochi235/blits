## Motion history can discard a stretch an owned voice will need on rewind
- where: src/engine/time/history-range.ts:10 (elapsedRange)
- scenario: Give an owner and its motion child a history window, seek the child forward with state kept while the owner reads 100 ms, then let a reversing owner ramp dip below 100 ms between syncs. When both syncs find the owner above 100 ms, no child clock switch is logged. The range applies the post-seek clock even below the seek's boundary on the owner's clock, where historical clock lookup uses the earlier stint. The forward seek offset can make the computed minimum too high and let motion pruning discard a stretch a read within the window still needs.
- evidence: read
- severity: medium
- fix: src/engine/time/history-range.ts
- size: function
- cause: clock selection uses mix-time log entries alone
- confidence: likely

## The clock can miss a mark at the exact peak of a reversing ramp
- where: src/engine/time/clock.ts:352 (timeWith)
- scenario: Start a voice from elapsed 0 at rate 0.3, then ramp it immediately to -0.1 over 240 ms. At 180 ms, elapsedWith reads exactly 27 ms. The inverse computes its peak as 26.999999999999993 ms using a different operation order, so it returns Infinity for a mark at 27 ms. crossingWith therefore misses the forward arrival even though the clock reads the mark exactly at the turn.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: the inverse and the clock round the turning value differently
- confidence: sure

## A second fade-out can raise the voice's weight
- where: src/engine/time/clock.ts:167 (envelope)
- scenario: With linear easing and no fade-in, fade a live voice at 0 ms over 100 ms, reverse the fade at 80 ms over 100 ms, then fade again at 90 ms over 100 ms. Its weight is 0.30 when the second fade starts and rises to 0.36 at 100 ms because the first rise continues under the new fade. The new fade should take the voice out from its current weight.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts, src/engine/voice/fade.ts
- size: function
- cause: the envelope advances a rise during the fade that interrupts it
- confidence: sure

## Legacy clock conversion overwrites the saved time of a rebuild
- where: src/engine/time/old-clocks.ts:80 (stintsGiven)
- scenario: Load legacy controls for an owned voice whose owner ran it back onto an earlier clock after a state-rebuilding seek. When the stored controls contain an earlier or later clock, conversion returns negative infinity even when the controls record rebuiltAt. Voice.take overwrites the saved time, so searches that must start at the rebuild can consider crossings from before it.
- evidence: read
- severity: medium
- fix: src/engine/time/old-clocks.ts, src/engine/voice/voice.ts
- size: line
- cause: inferred rebuild time takes precedence over the recorded time
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/history-range.ts
src/engine/time/old-clocks.ts

<!-- done: 4 findings, files read: 3 -->
