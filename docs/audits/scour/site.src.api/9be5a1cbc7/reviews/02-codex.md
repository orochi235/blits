## The reference drops public function and method overloads
- where: site/src/api/entries.ts:97 (signature)
- scenario: A reader looks up color to use its two-argument overload. The reference only prints color(opts?), leaving out the supported second call form. The parameter table also uses only the first signature. Member rows have the same issue, so Mix.plot's numeric cell overload and its deprecation are both omitted.
- evidence: read
- severity: medium
- fix: site/src/components/ApiEntry.astro
- size: design
- cause: only the first TypeDoc signature is rendered
- confidence: sure

## Optional mapped fields are printed as required
- where: site/src/api/print.ts:71 (type)
- scenario: A reader looks up Velocities<O>, whose fields are optional. The renderer drops the positive optional modifier, so the reference shows every mapped key as required.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the positive mapped optional modifier is ignored
- confidence: sure

## Conditional types lose their operands and branches
- where: site/src/api/print.ts:77 (type)
- scenario: The NumberChannel<O> reference renders the mapped value as the word conditional, losing the NonNullable check and both branches that explain which channel keys are selected.
- evidence: read
- severity: medium
- fix: site/src/api/typedoc.ts
- size: function
- cause: missing conditional type renderer
- confidence: sure

## The reference omits generic defaults
- where: site/src/api/print.ts:96 (generics)
- scenario: A reader looks up Setting<S = void, H = unknown>. The reference prints Setting<S, H>, suggesting that both type arguments must be supplied.
- evidence: read
- severity: medium
- fix: site/src/api/typedoc.ts
- size: function
- cause: generic parameter defaults are omitted
- confidence: sure

## Call signatures disappear from callable interfaces
- where: site/src/api/entries.ts:139 (entry)
- scenario: A reader looks up Signal to see how to implement it. The interface heading and member table omit the call signature (subject, setting) => number and show only the input property.
- evidence: read
- severity: medium
- fix: site/src/components/ApiEntry.astro
- size: function
- cause: interface signatures are ignored
- confidence: sure

## Union function members lose their parentheses
- where: site/src/api/print.ts:135 (body)
- scenario: The Easing reference prints its callback arm as (u: number) => number without the enclosing parentheses. In the displayed union, TypeScript requires that callback arm to be parenthesized. The flat renderer has the same defect, for example in Patch.lerpBy's return type.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: union arm rendering ignores function type precedence
- confidence: sure

## The Columns reference loses its mapped key filter
- where: site/src/api/print.ts:69 (type)
- scenario: A reader checking whether a string-valued output gets a Float64Array column sees a mapped type over every keyof O. The source remaps nonnumeric keys to never.
- evidence: read
- severity: medium
- fix: site/src/api/typedoc.ts
- size: function
- cause: the mapped type's as clause is ignored
- confidence: sure

## Class entries omit their constructor arguments
- where: site/src/api/entries.ts:140 (entry)
- scenario: A reader looking up HistoryMiss sees a class heading and member rows but no constructor signature showing the required mix, stream, and at arguments.
- evidence: read
- severity: low
- fix: site/src/components/ApiEntry.astro
- size: function
- cause: constructor reflections are filtered out without rendering their signatures
- confidence: sure

## Named Markdown links cannot reach inherited members
- where: site/src/api/links.ts:71 (target)
- scenario: A page author writes [push](Glide.push) for the method Glide inherits from Moving. The named link fails the build because Glide has no own row for push, while the reflection-ID route has an inherited-member fallback to Moving.push.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: name-based lookup ignores inherited member mappings
- confidence: sure

## Relative filenames are treated as required API links
- where: site/src/api/prose.ts:16 (linkExports)
- scenario: A page author writes [Release notes](changes.html) to link to a sibling file. The URL matches NAMED and fails the build when the API lookup misses, instead of surviving as a relative URL.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the named-target pattern also accepts dot-separated relative filenames
- confidence: sure

## Deprecation badges omit the migration guidance
- where: site/src/api/entries.ts:72 (member)
- scenario: A reader looks up the deprecated VoiceSpec.locus field. The reference marks it deprecated but drops the only text that identifies role as the replacement and explains what happens when locus is still passed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: deprecation block tags are reduced to a boolean
- confidence: sure

## The vec signature drops const tuple inference
- where: site/src/api/print.ts:96 (generics)
- scenario: A reader uses the displayed vec signature to write an equivalent wrapper. The displayed A extends constraint lacks the source's const modifier, so array literals can widen and the wrapper can lose the result's tuple width.
- evidence: read
- severity: low
- fix: site/src/api/typedoc.ts
- size: function
- cause: generic parameter flags are ignored
- confidence: sure

## Tuple inference and spreads in VecOf cannot be rendered
- where: site/src/api/print.ts:77 (type)
- scenario: With conditional rendering restored, the VecOf reference still loses infer in the pattern [infer H, ...infer R] and cannot show the tuple spreads used to concatenate widths, such as [...V] and ...VecOf<R>.
- evidence: read
- severity: low
- fix: site/src/api/typedoc.ts
- size: function
- cause: inferred and rest type nodes fall back to bare labels
- confidence: sure

## Files read
site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts
<!-- done: 13 findings, files read: 6 -->
