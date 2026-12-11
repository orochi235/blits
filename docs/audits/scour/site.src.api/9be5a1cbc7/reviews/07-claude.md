## Optional methods in an inline object type print without their `?`
- where: site/src/api/print.ts:176 (object)
- scenario: a signature whose parameter or return is an inline object type with an optional method, `{ onDone?(): void }` → the method branch emits `tok('param', c.name)` and drops the `opt` it computed one line above, so the reference shows `{ onDone(): void }`, a required member. Should print `onDone?(): void`.
- evidence: read
- severity: low
- size: line
- cause: `opt` applied only on the property branch
- confidence: sure

## Readonly fields of an inline-object parameter get rows named `opts.readonly foo`
- where: site/src/api/entries.ts:134 (paramsOf)
- scenario: an exported function `f(opts: { readonly foo: number })` → `member()` builds the row name as `readonly foo`, and `paramsOf` prefixes it whole, `${x.name}.${r.name}`, so the parameter table shows `opts.readonly foo`. Should be `readonly opts.foo` or `opts.foo` with the modifier kept apart from the path. The `key` stays `opts.foo`, so the anchor is right and only the displayed name is wrong.
- evidence: read
- severity: low
- size: line
- cause: decorated display name reused as a path segment
- confidence: sure

## Accessor members get the type `unknown` and lose their doc
- where: site/src/api/entries.ts:103 (member)
- scenario: KIND maps 262144 to `accessor`, so accessors are expected, but TypeDoc stores an accessor's type and comment on `getSignature` or `setSignature`, not on `type`, `signatures` or `comment`. A `get length(): number` on an exported class or interface would get a row typed `unknown` with no doc. No accessor is exported at 03589f2 (grep), so this hits the first time someone adds one.
- evidence: read
- severity: low
- fix: site/src/api/entries.ts, site/src/api/schema.ts
- size: function
- cause: schema lacks getSignature/setSignature
- confidence: likely

## The line-break threshold ignores the `: ` or ` => ` before the return type
- where: site/src/api/print.ts:213 (head)
- scenario: `head` checks `lead + width(flat) + width(type(s.type)) <= WIDE`, but `call` and `arrow` then add `: ` (2 chars) or ` => ` (4 chars) between them. A signature 70–72 characters wide by that count prints on one line of up to 76 characters, past the 72 that the `WIDE` doc comment promises.
- evidence: read
- severity: low
- fix: site/src/api/print.ts
- size: function
- cause: separator width not counted
- confidence: sure

## A type-parameter reference that shares an export's name is linked to that export
- where: site/src/api/print.ts:38 (type, case 'reference')
- scenario: `tok(exported.has(name) ? 'ref' : 'type', name)` decides by bare name. A generic written `<Value>` or `<Channel>` (both are exports) prints its uses of the type parameter as `ref`, and Sig.astro links them to the exported `Value`/`Channel` entry. The same happens for an external lib type with an export's name. It should check the reference's target or `refersToTypeParameter`, not just the name.
- evidence: read
- severity: low
- fix: site/src/api/print.ts, site/src/api/schema.ts
- size: line
- cause: link decision keyed on name only
- confidence: likely

## Files read
site/src/api/entries.ts
site/src/api/index.ts
site/src/api/links.ts
site/src/api/print.ts
site/src/api/prose.ts
site/src/api/typedoc.ts

<!-- done: 5 findings, files read: 6 -->
