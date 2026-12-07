## The score shortens clips cued with a negative seek
- where: apps/playground/src/blits/clip.ts:60 (playOf)
- scenario: A one-pass 1000 ms voice at rate 1 is cued at 0 with seek -200. The clip ends at 1000 ms because the score clamps the seek to zero. The voice starts its clock at -200 and reaches its end at 1200 ms. The loop-edit stops use the same shortened lengths.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: clamping the cue's signed local time
- confidence: sure

## A Symbol returned from a stagger expression crashes the score and flow previews
- where: apps/playground/src/blits/clip.ts:22 (spreadOf), apps/playground/src/blits/stamps.ts:48 (delaysOf)
- scenario: An edited stagger expression returns Symbol() for one subject. The expression returns successfully, then Number throws outside its fault wrapper. Opening or updating the score or Flow fails instead of showing an unknown delay for that subject.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stamps.ts
- size: line
- cause: unchecked numeric coercion outside the expression wrapper
- confidence: sure

## Indirect calls to around can leave every subject outside the pointer effect
- where: apps/playground/src/blits/pointer.ts:45 (usesAround)
- scenario: Enter `(() => { const circle = around; return circle(3); })()` as a voice weight. It compiles to a valid circle signal, but the regex sees no direct call, so compile skips plot. The mix's signal returns zero for every subject.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/compile.ts
- size: function
- cause: deciding whether to plot by scanning source text before evaluation
- confidence: sure

## Calling around from a running expression grows the pointer's circle list indefinitely
- where: apps/playground/src/blits/pointer.ts:36 (Pointer.aroundIn)
- scenario: A weight such as `s => around(3)(s)` reads the pointer successfully, but every evaluation appends a fresh circle retained by the build even after the temporary signal is discarded. Memory and the work of moving the pointer keep growing during playback.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/pointer.ts
- size: function
- cause: strong retention of every allocated circle
- confidence: sure

## A named-score announcement appears once per solo in the full mix
- where: apps/playground/src/blits/compile.ts:87 (compile)
- scenario: Give a composition with two working voices one announcement with a named score. The normal player builds the full mix and both solos on one transport, and each mix announces it. Named-score announcements are visible across mixes, so the full mix lists and books three copies of the one authored mark.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/compile.ts
- size: function
- cause: registering a transport-visible announcement once per mix
- confidence: sure

## Score sampling and outline builds create unnamed mixes
- where: apps/playground/src/blits/compile.ts:79 (compile)
- scenario: Open a composition whose score samples solo tracks or whose flow requests a fresh outline. Those callers omit the name, so the full mix and any solo are constructed unnamed and registered that way before being closed. CLAUDE.md requires a name for every demo mix.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/compile.ts
- size: line
- cause: propagating an optional label into mix construction
- confidence: sure

## Blended voices display a weight the engine discards
- where: apps/playground/src/blits/flow.ts:81 (flowOf)
- scenario: Set a voice's numeric weight to 0.2, then put it in a blend. The flow shows a weight of 0.2 alongside the blend step even though cueMembers replaces the member's weight with 1 and derives its actual contribution from the blend signal.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/params.ts
- size: line
- cause: displaying a superseded constant weight
- confidence: sure

## A runtime stagger that reads around disappears from the score and flow previews
- where: apps/playground/src/blits/stamps.ts:44 (delaysOf), apps/playground/src/blits/clip.ts:17 (spreadOf)
- scenario: Enter `around(3)` directly as the stagger for a centered dot stage. The playable build gives the cue a plotted mix and a valid circle signal. The flow omits the grid, and the score shows no spread, because each preview compiles without the around binding provided to the playable build.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts, apps/playground/src/app/FlowPanel.tsx
- size: design
- cause: sampling in a scope with no plotted mix
- confidence: sure

## A finite clip draws its fade-out before the engine starts it
- where: apps/playground/src/blits/clip.ts:100 (clipOf), apps/playground/src/blits/clip.ts:162 (placeFrom)
- scenario: Cue an unanchored 1000 ms one-pass voice with fade.out 200. The score draws the slope from 800 to 1000 ms and puts the fade handle at 800 ms. The mix's out mark is at 1000 ms and its end mark is at 1200 ms. placeFrom only handles ends earlier than the computed clip end, so the authoritative later end never reaches the bar.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts, apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
- size: design
- cause: using the pass boundary as the fade end
- confidence: sure

## A backward voice inside a backward owner can collapse to a zero-length clip
- where: apps/playground/src/blits/clip.ts:152 (placeFrom)
- scenario: Give an owner rate -1 and seek 2000, then cue a child at owner time 1000 with rate -1, one 1000 ms pass and no explicit seek. The child's clock advances from 0 to 1000 during the first 1000 ms on the score. enteredAt finds that interval, but placeFrom passes 1000 as a forward entry seek and computes zero remaining passes.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: treating elapsed playback length as the local phase at entry
- confidence: sure

## Inline level reads lose input tracking
- where: apps/playground/src/blits/expr.ts:94 (compileIn)
- scenario: Use `s => level("amount")(s)` as a weight. The wrapper declares only the raw arrow as its dependency, and that arrow has no input flag or registered parts. Unlike the equivalent `level("amount")` expression, the weight is therefore ineligible for the mix's input-history recording and can read the current level when the mix is read back.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/expr.ts
- size: design
- cause: deriving dependencies from function metadata that closure reads never populate
- confidence: sure

## The score omits a freeze inherited from an owner
- where: apps/playground/src/blits/clip.ts:34 (freezeOf)
- scenario: Set an owner's freeze to after and leave a finite keyframe child's freeze unset. Blits inherits the owner's value and holds the child's final frame. The child clip treats the unset value as no freeze, so the score never draws the child's freeze hatch.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: looking only at the child's authored freeze
- confidence: sure

## A rejected async expression escapes the playground's fault handling
- where: apps/playground/src/blits/expr.ts:79 (compileIn), apps/playground/src/blits/expr.ts:86 (compileIn)
- scenario: Enter `async () => { throw new Error("bad weight"); }` as a weight and play the voice. The compiler accepts the async function, and its call returns a rejected promise through the wrapper. A synchronous signal has no consumer for that rejection, so it becomes an unhandled rejection and the expression fault counter stays at zero.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/expr.ts
- size: function
- cause: accepting asynchronous functions for synchronous expression slots
- confidence: sure

## Retiring a player leaves its look-ahead bookings active
- where: apps/playground/src/blits/events.ts:36 (EventLog.attach)
- scenario: Unmount the playground after the booker takes a future hit. The unmount calls player.list(false), whose close only unregisters the mixes from the debug panel. EventLog only cancels its booker on a subsequent attach, so the retired build retains the booker and its future hit remains uncanceled.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/player.ts, apps/playground/src/app/App.tsx
- size: function
- cause: cancellation tied only to replacing a build
- confidence: sure

## Files read

apps/playground/src/blits/both.ts
apps/playground/src/blits/clip.ts
apps/playground/src/blits/compile.ts
apps/playground/src/blits/events.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flow.ts
apps/playground/src/blits/outline.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stage.ts
apps/playground/src/blits/stamps.ts

<!-- done: 14 findings, files read: 10 -->
