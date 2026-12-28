## The Cloned reference drops the abstract constructor type
- where: site/src/api/print.ts:143 (isArrow)
- scenario: The exported Cloned<T> in src/types/watch.ts includes `abstract new (...args: never[]) => unknown` so class values pass through unchanged. The reflection printer treats a lone signature as a function arrow and its explicit constructor path emits only `new`. The reference cannot show the abstract construct signature, which is needed to describe the branch for abstract classes and distinguishes constructors from callable functions.
- evidence: read
- severity: low
- fix: site/src/api/schema.ts
- size: function
- cause: constructor signature kind and abstract modifier are ignored
- confidence: likely

## Prose links take readers from option values and fields to unrelated functions
- where: site/src/api/links.ts:69 (resolve)
- scenario: The score guide's `last` is a value of Query.resolver, but the generated link goes to the channel constructor `last()`. The start guide's `scale` is a pose field using `mul`, but the link goes to the `scale()` signal constructor. Both code spans should either stay plain or link to the API they describe.
- evidence: read
- severity: low
- fix: site/src/pages/score.mdx, site/src/pages/start.mdx
- size: line
- cause: bare name matches ignore the meaning of the code span
- confidence: sure

## Files read

site/src/api/blocks.ts
site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/schema.ts
site/src/api/typedoc.ts

<!-- done: 2 findings, files read: 8 -->
