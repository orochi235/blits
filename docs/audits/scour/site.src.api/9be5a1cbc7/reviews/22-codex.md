## The role explainer links mathematical `min` to the channel constructor
- where: site/src/api/links.ts:64 (resolve)
- scenario: The role explainer at site/src/pages/role.mdx:20 uses `min(1, Σw)` for a numerical clamp. The auto-linker strips the arguments and links the formula to the exported `min` channel constructor, whose argument is channel options. The formula should render without that link.
- evidence: read
- severity: low
- fix: site/src/pages/role.mdx, site/src/api/prose.ts
- size: function
- cause: call-shaped code spans are resolved by name alone
- confidence: sure

## The `PatchState` signature makes `state` required in both branches
- where: site/src/api/print.ts:190 (object)
- scenario: A caller looks up why `patch` accepts a stateless options object. The exported `PatchState` in src/types/patch.ts:358, used directly by `patch` in src/values/motion/patch.ts:68, has `state?(subject: I): S` when `undefined extends S`. The printer computes `opt` but drops it on the method path, so that branch displays `state(subject: I): S`, just like the required branch. The ruled-out case occurs in the current public API.
- evidence: read
- severity: medium
- fix: site/src/api/entries.test.ts
- size: line
- cause: method rendering omits the optional marker
- confidence: sure

## The `Cloned` signature loses the abstract constructor branch's modifier
- where: site/src/api/print.ts:177 (object)
- scenario: A reader checks how `Cloned<typeof Base>` handles an abstract class. The public `Cloned` alias in src/types/watch.ts:226 explicitly matches `abstract new (...args: never[]) => unknown` to preserve constructor values, including abstract constructors. The printer has no path that emits `abstract` for a constructor type, so the reference does not show the condition that accepts an abstract class.
- evidence: read
- severity: low
- fix: site/src/api/schema.ts, site/src/api/entries.test.ts
- size: function
- cause: constructor type rendering drops abstractness
- confidence: likely

## Files read

site/src/api/blocks.ts
site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/schema.ts
site/src/api/typedoc.ts

<!-- done: 3 findings, files read: 8 -->
