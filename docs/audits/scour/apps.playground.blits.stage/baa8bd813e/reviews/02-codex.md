## An invalid stagger result can crash score construction
- where: apps/playground/src/blits/clip.ts:22 (spreadOf)
- scenario: A stagger expression `() => Symbol()` compiles and returns normally. The score then throws while converting the result with `Number`, where a bad delay should be ignored.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stamps.ts
- size: function
- cause: throwing result conversion outside expression guard
- confidence: sure

## Reduced-motion clips still draw authored fade ramps
- where: apps/playground/src/blits/clip.ts:101 (clipOf)
- scenario: Enable `mix.reduce` and cue a finite clip with a 200 ms fade-in. Blits resolves its in mark at the start and applies the fade immediately, but the score polygon still draws a 200 ms ramp and disagrees with its own mark.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: clip ramps use authored fades instead of effective fades
- confidence: sure

## A child played backward through its owner loses the phase of an authored seek
- where: apps/playground/src/blits/clip.ts:152 (placeFrom)
- scenario: Give a forward child two 1,000 ms passes and a 250 ms cue seek. When its backward owner traverses the entire child, the child enters at the end of pass two and leaves 1,750 ms later at its seek point. The score treats the 1,750 ms window as a seek to 1,750 ms and puts the divider 750 ms after entry instead of 1,000 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: remaining window length used as absolute voice position
- confidence: sure

## The auxiliary playground mixes are created without explicit names
- where: apps/playground/src/blits/compile.ts:80 (compile)
- scenario: Open a score, flow outline, or course preview. Those callers omit `opts.name`, so the shared compiler creates mixes without a `name` option. The repository requires every demo mix to be named, including the score and preview builds.
- evidence: read
- severity: low
- fix:
- size: line
- cause: names depend on an optional caller argument
- confidence: sure

## An authored error can escape the expression fallback while being formatted
- where: apps/playground/src/blits/expr.ts:43 (message)
- scenario: An expression body throws `Object.create(null)`. The wrapper catches it and tries to record the first fault, but `String(err)` throws because the value has no primitive conversion. The call escapes instead of returning the field fallback. The same value thrown during expression creation escapes the compile error result.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: error formatting can throw inside the catch handler
- confidence: sure

## A SyntaxError thrown during expression creation loses its author line
- where: apps/playground/src/blits/expr.ts:76 (compileIn)
- scenario: Enter a valid multiline expression that calls `JSON.parse('{')` in an immediately invoked function while constructing its signal. Evaluation throws a SyntaxError with an author frame, but the compiler reparses the valid expression and returns a null line instead of locating the failing call.
- evidence: read
- severity: low
- fix:
- size: function
- cause: runtime and compile-time SyntaxErrors share a handler
- confidence: sure

## Formatting a call across lines can disable the pointer signal
- where: apps/playground/src/blits/pointer.ts:45 (usesAround)
- scenario: Insert a newline between `around` and `(5)` in the weight editor. The JavaScript still calls the same function, but JSON encoding escapes the newline, so the detection regex misses the call. With no other matching call, compile skips plotting and the pointer weight is always zero.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/compile.ts
- size: function
- cause: call detection scans JSON-escaped text
- confidence: sure

## Creating an around signal inside a weight callback retains a circle on every sample
- where: apps/playground/src/blits/pointer.ts:36 (aroundIn)
- scenario: Set weight to `s => around(5)(s)` and let a looping voice run. Each read creates a short-lived signal, but its circle stays in the pointer's array for the lifetime of the build. Memory and the work on every pointer move grow with the number of reads.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the pointer retains circles after their signals are unreachable
- confidence: sure

## Pointer-based staggers disappear from the delay grid
- where: apps/playground/src/blits/stamps.ts:44 (delaysOf)
- scenario: Use `around(5)` as a stagger. The playable mix supplies a plotted stage and the returned signal can be called with only a subject, so the delay varies across the stage. The Flow grid compiles it with a scope that lacks `around` and silently omits the grid. The score spread also compiles without that binding and shows no spread.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/blits/score.ts
- size: function
- cause: delay previews use levels-only scopes
- confidence: sure

## A score clip omits a freeze inherited from its owner
- where: apps/playground/src/blits/clip.ts:104 (clipOf)
- scenario: Put a keys voice with no explicit freeze under an owner set to freeze before and give the child a positive start. Blits inherits the owner's freeze and can show the child's first pose before that start. The clip draws no pre-start hatch because it reads only the child's own setting.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: clip flags use authored freeze instead of effective freeze
- confidence: sure

## Decomposed accented letters occupy multiple stage positions
- where: apps/playground/src/blits/stage.ts:16 (subjectsOf)
- scenario: Paste decomposed `café` into the letters stage. The final letter and its combining acute become two independently animated subjects, putting the accent in a separate column and changing the positions seen by expressions compared with precomposed `café`.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/pointer.ts, apps/playground/src/blits/edit.ts, apps/playground/src/blits/load.ts
- size: function
- cause: splitting text by code point instead of grapheme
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

<!-- done: 11 findings, files read: 10 -->
