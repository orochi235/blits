## The reference drops public overloads
- where: site/src/api/entries.ts:97 (signature)
- scenario: A reader looks up color(multiply()) after seeing it in the color documentation → the reference only shows color(opts?: ColorOptions) and omits the overload that accepts a channel and optional options. Overloaded members similarly print only the first call shape.
- evidence: read
- severity: medium
- fix: site/src/api/print.ts, site/src/components/ApiEntry.astro
- size: design
- cause: first signature selected
- confidence: sure

## Inline object parameters lose their own documentation
- where: site/src/api/entries.ts:81 (params)
- scenario: An exported function documents an inline options object with both a parameter description and documented fields → the field rows replace the parameter row, dropping the description that applies to the whole object.
- evidence: read
- severity: low
- fix:
- size: function
- cause: field expansion bypasses parameter comment
- confidence: sure

## Index-only object types print as empty objects
- where: site/src/api/print.ts:82 (object)
- scenario: A reader consults Json or Kind and sees the shape originating from { readonly [key: string]: Json } → it is printed as { }, hiding both the dictionary value type and its readonly contract.
- evidence: read
- severity: medium
- fix: site/src/api/typedoc.ts
- size: function
- cause: index signatures ignored
- confidence: sure

## Generic defaults disappear from published signatures
- where: site/src/api/print.ts:94 (generics)
- scenario: The mix reference prints its H parameter with no default even though the declaration supplies H = unknown → readers cannot see the default and the displayed signature cannot be used with only the earlier explicit type arguments as the real declaration can.
- evidence: read
- severity: medium
- fix: site/src/api/typedoc.ts
- size: function
- cause: type parameter defaults omitted
- confidence: sure

## Positive mapped modifiers are erased
- where: site/src/api/print.ts:65 (type)
- scenario: The reference prints Velocities<O>, whose readonly mapped keys are optional → the displayed mapped type requires every key because the optional modifier is emitted only for -?. A mapped type removing readonly also loses that modifier.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: incomplete mapped modifier cases
- confidence: sure

## Function arms are printed without the parentheses required in unions
- where: site/src/api/print.ts:41 (type)
- scenario: The Easing reference shows its callback arm as (u: number) => number alongside string and object arms without grouping the callback. The printed TypeScript cannot be pasted as the original union. Short unions such as PerSubject also lose that grouping.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: union arms printed without precedence context
- confidence: sure

## Mapped key remapping is absent from the Columns signature
- where: site/src/api/print.ts:65 (type)
- scenario: Reading Columns<O> suggests that all keys of O are eligible for Float64Array columns. Its actual as clause removes keys whose non-nullable values are neither numbers nor readonly number arrays.
- evidence: read
- severity: medium
- fix: site/src/api/typedoc.ts
- size: function
- cause: mapped name type ignored
- confidence: sure

## Conditional types print as the word conditional
- where: site/src/api/print.ts:77 (type)
- scenario: The NumberChannel<O> reference displays conditional as the mapped value type and hides the test that returns K for numeric channels and never otherwise.
- evidence: read
- severity: medium
- fix: site/src/api/typedoc.ts
- size: function
- cause: conditional type falls through
- confidence: sure

## Bare member references prefer an unrelated same-named export
- where: site/src/api/links.ts:46 (resolve)
- scenario: In the Channel member documentation, scale(v, w) refers to Channel.scale → it links to the exported scale signal helper because the global name is checked before the documented owner.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: global lookup precedes owner lookup
- confidence: sure

## Prose links cannot name inherited members that TypeDoc links support
- where: site/src/api/links.ts:67 (target)
- scenario: A page author writes an explicit link to Glide.push → the prose build throws even though push is a real inherited member and the TypeDoc-ID path has a redirect for it to Moving.push. An inline Glide.push span also remains unlinked.
- evidence: read
- severity: low
- fix:
- size: function
- cause: name lookup only searches rendered rows
- confidence: sure

## Reference-style Markdown links bypass API target resolution
- where: site/src/api/prose.ts:15 (linkExports)
- scenario: A page author uses [seek][seek-doc] with a definition of [seek-doc]: Mix.seek → the link keeps the relative Mix.seek URL instead of reaching the API anchor. An inline code label in a link reference is also eligible for wrapping because the ancestor guard recognizes only direct links.
- evidence: read
- severity: low
- fix:
- size: function
- cause: reference links and definitions unhandled
- confidence: sure

## Relative page links can be mistaken for API names
- where: site/src/api/prose.ts:5 (NAMED)
- scenario: A page author links to a sibling page using [Guide](guide) or to a sibling file using [Download](example.json) → the build throws on a missing API target instead of preserving the relative URL.
- evidence: read
- severity: low
- fix:
- size: design
- cause: implicit target grammar overlaps relative URLs
- confidence: sure

## Callable interfaces omit their call signatures
- where: site/src/api/entries.ts:96 (signature)
- scenario: A reader looks up Signal<I, H> to implement or invoke it → the reference shows the interface header and its input property, but omits (subject: I, setting: Setting<void, H>): number because the call lives in the interface's signatures array rather than in its children.
- evidence: read
- severity: medium
- fix: site/src/api/print.ts
- size: function
- cause: interface call signatures ignored
- confidence: sure

## Array printing changes the meaning of keyof element types
- where: site/src/api/print.ts:45 (type)
- scenario: The Patch.writes declaration readonly (keyof O)[] prints as readonly keyof O[] → the reference loses the grouping that makes this a readonly array of keys, and displays an invalid TypeScript type.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: array precedence excludes type operators
- confidence: sure

## Files read

site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 14 findings, files read: 6 -->
