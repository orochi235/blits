## A nonnumeric mean can omit the interpolation required for its values
- where: src/engine/fold/mean.ts:30 (mean)
- scenario: Use `mean<string>({})` for an optional string target and crossfade voices contributing `"idle"` and `"active"` at equal weight. The call typechecks, but the fold invokes numeric subtraction on the strings and produces `"idleNaN"`. The overload should require the documented custom interpolation for strings.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: generic options make lerp optional
- confidence: sure

## Custom mean interpolation can leave the pose sharing the interpolator's scratch array
- where: src/engine/fold/mean.ts:86 (foldMean)
- scenario: Give two optional vector fields the same mean channel, with a custom lerp that writes into and returns a two-number scratch tuple. Fold a voice writing `a: [0, 0], b: [10, 10]` and a second writing `a: [2, 2], b: [14, 14]`, both at equal weight. Both pose fields end up sharing `[12, 12]`; the first should hold its own `[1, 1]`. The same alias can change a previously returned pose on the next probe.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: copies only interpolation results identical to the new contribution
- confidence: sure

## A function patch's first explicit read can use an owner's superseded input weight
- where: src/engine/fold/weigh.ts:368 (ownerBaseAhead)
- scenario: With lanes off, cue a long-running child under an owner weighted by `level(0.25)`, sync and probe a subject. In that same sampled frame, cue another immediate child under the plain owner, with a stateless function patch whose value is `setting.weight` and which provides a velocity callback. Set the level to 0.75 and call the new child's `read(subject, 0)` before probing it. The child has no recorded weight, so the read evaluates `weightAhead` and gets the owner's cached 0.25. It should see 0.75, as `ownerBase` does after a reported input change.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ahead cache checks frame without checking the input version
- confidence: likely

## A scalar mean can be assigned to a required pose field it omits at runtime
- where: src/engine/fold/mean.ts:29 (mean)
- scenario: Construct `mix<null, { goal: number }>({ goal: mean() })` and probe before any voice writes `goal`, or after the last writer stops. The call typechecks and the pose type promises a number, but `probe(null).goal` is undefined. A typed consumer such as `probe(null).goal.toFixed(2)` throws. The documented optional-field rule for a mean should be enforced like the corresponding rule for `last`.
- evidence: read
- severity: medium
- fix: src/types/channel.ts
- size: design
- cause: return type erases the rest-less channel contract
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/mean.ts
src/engine/fold/weigh.ts

<!-- done: 4 findings, files read: 3 -->
