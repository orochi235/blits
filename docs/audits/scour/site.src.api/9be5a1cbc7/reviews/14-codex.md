## The PatchState alias presents its optional initializer as required
- where: site/src/api/print.ts:186 (object)
- scenario: A reader using the exported `PatchState<Item, void>` can omit `state`, as the optional method in `src/types/patch.ts:322` allows. The reference prints that branch with a required `state(subject: I): S` because the method path drops the question mark.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: the method branch ignores the optional flag
- confidence: sure

## A relative Markdown filename can be rejected as a missing API member
- where: site/src/api/prose.ts:14 (linkExports)
- scenario: A site author links a sibling document with `[Guide](guide.html)` or its reference-link equivalent. The plugin accepts the filename as an API-shaped name and aborts the build when it cannot find `guide.html` in the reference. An ordinary relative file link should keep its destination.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: bare relative filenames and API member names share the same pattern
- confidence: sure

## A chained call in prose links to the first call as if it named the whole expression
- where: site/src/api/links.ts:71 (resolve)
- scenario: A prose code span such as `mix(kit).cue(spec)` is an expression using the documented mix factory and cue method. The call-suffix regex erases everything from the first opening parenthesis through the last closing parenthesis and links the whole expression to the `mix` factory. The documented automatic syntax names a single export or member, so the chained expression should need an explicit target.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: greedy suffix removal ignores call boundaries
- confidence: sure

## Exported interfaces lose their index signatures in the reference
- where: site/src/api/entries.ts:186 (calls)
- scenario: An API author exports and categorizes a dictionary interface with `readonly [key: string]: Json`. TypeDoc puts the bracket declaration in `indexSignatures`. The entry's header prints only call signatures and its member table reads only children, so neither shows that strings can index the interface or what they return. The same dictionary written as a type alias retains its index signature through `print.ts`.
- evidence: read
- severity: medium
- fix: site/src/api/print.ts
- size: function
- cause: interface entries omit the separate index-signature collection
- confidence: sure

## Construct signatures disappear from exported interfaces and object type aliases
- where: site/src/api/entries.ts:186 (calls)
- scenario: An API author exports and categorizes `interface Factory { new (name: string): Instance }` to document a supplied constructor. TypeDoc represents the construct signature separately as a constructor child. The header reads call signatures and the member table excludes constructors, so readers cannot see how to construct an instance. In a type alias with the same shape, the reflection printer handles a constructor child as an ordinary method and loses the construct syntax.
- evidence: read
- severity: low
- fix: site/src/api/print.ts
- size: function
- cause: constructor handling is tied to class entries
- confidence: likely

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 5 findings, files read: 6 -->
