## Conclude hands a composing fit skip decisions it cannot execute
- where: src/engine/time/fit.ts:278 (conclude)
- scenario: Pass a nested span and an ordinary voice to a custom fit that calls the exported `conclude()` and counts its returned skip flags to check how many children will jump. Both flags are true, although the nested span has `canSkip: false` and keeps playing. The returned decision should flag only the voice that can jump, so inspecting the plan and executing it agree.
- evidence: read
- severity: low
- fix:
- size: line
- cause: skip flags ignore child capability
- confidence: sure

## Ballast is accepted on a nested span even though no fit can honor it
- where: src/engine/time/fit.ts:126 (plannedLength)
- scenario: Give a nested span `ballast: true` under a shorter parent with `fit: shed()`. The span spec accepts the flag, but a nested span is permanently marked unskippable and runs its own children when the parent needs to shed it. The public spec should rule out ballast for a nested span, since the engine cannot honor that request.
- evidence: read
- severity: low
- fix: src/types/voice.ts, src/engine/time/span-plan.ts
- size: design
- cause: owners inherit a voice-only skip hint
- confidence: sure

## An empty plan reports a spill once a waiting span is past budget
- where: src/engine/time/fit.ts:171 (fits)
- scenario: Keep a 100 ms strong span alive with a child whose anchored `earliest` has no answer. At local time 150 cue another child with an unresolved floor. The refit has no claims to place, but its zero-length plan is compared with -50 ms left and reports `fell: true`. There is nothing for the spill policy to decide until a waiting child can be placed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: elapsed budget debt counts as unplaced work
- confidence: sure

## A forward rate write inherits a reverse write's permanent reach
- where: src/engine/time/stints.ts:334 (add)
- scenario: With an owner at local time 100 ms, turn the owner backward and set its live child's rate to 2. In the same frame turn the owner forward and set the child's rate to 3. After advancing, turn the owner back and cross local time 100 ms. The forward write has inherited the reverse write's `from: -Infinity`, so there is no prior stint for the child to return to and it keeps rate 3. The forward write should be undone at the crossing and restore rate 2, which was written while the owner ran backward.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: same-boundary replacement inherits a different application range
- confidence: sure


## Files read

src/engine/time/fit.ts
src/engine/time/limits.ts
src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/stints.ts

<!-- done: 4 findings, files read: 5 -->
