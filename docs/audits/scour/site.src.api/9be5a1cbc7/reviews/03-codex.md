## The reference omits the count-and-channel overload of vec
- where: site/src/api/entries.ts:97 (signature)
- scenario: A caller looking up `vec(3, sum())` sees only the channel-array form. The separate `vec<N extends number>(n: N, of: Channel<number>): Channel<Vec<N>>` overload and its explanatory doc comment in src/engine/fold/vec/vec.ts are discarded.
- evidence: read
- severity: medium
- fix: site/src/components/ApiEntry.astro
- size: design
- cause: export rendering uses the first signature only
- confidence: sure

## Named prose links cannot resolve inherited public members
- where: site/src/api/links.ts:67 (target)
- scenario: A site author writes a prose link with destination `Glide.push`. `Glide` inherits `push` from `Moving`, so it has no local row. `target` returns undefined and the prose plugin throws, even though the TypeDoc link path has a mapping to the original member.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: name lookup searches rendered rows only
- confidence: sure

## Mix.plot's member row drops the numeric cell overload
- where: site/src/api/entries.ts:65 (member)
- scenario: A caller checking how to pass a numeric cell size to `mix.plot(subjects, xy, cell)` only sees the `opts?: PlotOptions` form. The second overload in src/types/mix.ts is omitted.
- evidence: read
- severity: medium
- fix: site/src/components/Rows.astro
- size: design
- cause: method rows use the first signature only
- confidence: sure

## Function alternatives in Easing are printed as a different type
- where: site/src/api/print.ts:133 (body)
- scenario: The reference prints the first arm of `Easing` as `| (u: number) => number` without parentheses around the function. The printed alias is invalid TypeScript, and the same missing grouping in nested unions makes `Patch.lerpBy` read like a function returning a union instead of a union containing a function.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: union and intersection operands are emitted without precedence-aware grouping
- confidence: sure

## Conditional aliases appear as the word conditional
- where: site/src/api/print.ts:77 (type)
- scenario: A caller reading `Vec<N>` or `VecOf<A>` sees `= conditional` in place of the declaration. The reference hides the branch that determines fixed tuple width versus an arbitrary-length array.
- evidence: read
- severity: medium
- fix: site/src/api/typedoc.ts
- size: function
- cause: conditional TypeDoc nodes fall through to printing their discriminator
- confidence: sure

## Columns loses its key filter and optional fields
- where: site/src/api/print.ts:66 (type)
- scenario: The reference prints `Columns<O>` as `{ [K in keyof O]: Float64Array }`. The declaration in src/types/mix.ts remaps keys to omit nonnumeric fields and marks the remaining columns optional, so readers are shown a required column for every field.
- evidence: read
- severity: medium
- fix: site/src/api/typedoc.ts
- size: function
- cause: mapped types omit key remapping and additive optional modifiers
- confidence: sure

## Generic defaults disappear from public signatures
- where: site/src/api/print.ts:94 (generics)
- scenario: A caller copying the reference for `Mix<I, O>` or `spring<I, O>(...)` sees a third type parameter with no default. The declarations allow callers to omit it and supply `unknown` and `number`, respectively.
- evidence: read
- severity: medium
- fix: site/src/api/typedoc.ts
- size: function
- cause: type parameter model and printer omit defaults
- confidence: sure

## A normal relative Markdown destination can fail the build as a missing export
- where: site/src/api/prose.ts:16 (link)
- scenario: A site author writes `[Guide](guide)` or `[Download](example.json)`. The destination is a valid relative URL but matches NAMED, so the build throws if no export/member has that name.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: relative URLs and shorthand API names share the same syntax
- confidence: sure

## Patch.writes is printed with an invalid readonly type
- where: site/src/api/print.ts:45 (type)
- scenario: The public `Patch.writes` member has type `readonly (keyof O)[]`. The array printer omits the parentheses around its `keyof O` element, so the reference shows `readonly keyof O[]`, which does not express a readonly list of keys.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: array grouping ignores type-operator elements
- confidence: sure

## String literal types containing apostrophes are printed as invalid TypeScript
- where: site/src/api/print.ts:54 (type)
- scenario: A public option with a literal type of `"don't"` prints as `'don't'`, where the apostrophe ends the literal. Backslashes in option values can also change meaning when the printed type is copied.
- evidence: read
- severity: low
- fix:
- size: line
- cause: string literal values are interpolated without escaping
- confidence: sure

## Prose autolinking can insert a link into a Markdown reference link
- where: site/src/api/prose.ts:24 (linkExports)
- scenario: A page author writes an external reference link with `Mix` as its inline-code label, such as ``[`Mix`][guide]`` with a matching `[guide]: https://example.com/guide` definition. The ancestor is a `linkReference`, so the plugin still wraps the label in a second link to the local API. The links compete for the same label instead of preserving the author's destination.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: ancestor guard skips inline links but misses reference links
- confidence: likely

## Space-only blank lines fail to split doc comment paragraphs
- where: site/src/api/entries.ts:46 (paragraphs)
- scenario: A doc summary has two paragraphs separated by a line containing indentation. With a text part such as `First.\n  \nSecond.`, the reference makes one paragraph instead of recognizing the Markdown blank line.
- evidence: read
- severity: low
- fix:
- size: line
- cause: paragraph delimiter only recognizes adjacent newlines
- confidence: sure

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 12 findings, files read: 6 -->
