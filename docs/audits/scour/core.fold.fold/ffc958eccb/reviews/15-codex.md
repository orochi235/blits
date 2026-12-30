## A failed copy into a sealed output leaves the fold's lending state live
- where: src/engine/fold/take.ts:37 (closeLent)
- scenario: Probe into an Object.seal output with a writable, rest-backed object field. Give its channel an identity scale, a merge that returns the incoming contribution, and a copy that can throw for that contribution while succeeding for the rest. The probe reaches closeLent, where copy throws and the cleanup tries to delete the sealed field. That second throw replaces the copy error, leaves the original contribution in out, and skips restoring the lending cursor and truncating the global lists. Repeated failed probes retain more entries. The copy error should leave the fold bookkeeping usable.
- evidence: read
- severity: medium
- fix: src/engine/fold/blank.ts
- size: function
- cause: throwing pose cleanup precedes restoration of shared fold state
- confidence: sure

## A copied regular expression makes an untouched channel appear active
- where: src/engine/fold/rest-equality.ts:56 (nativeNear)
- scenario: Give a custom channel a plain object rest such as { pattern: /draft/i }, with the usual rest scale and merge. Probe the mix with nothing playing, then ask atRest. Copying the plain object clones the nested RegExp, but nativeNear rejects the two distinct RegExp objects even though the source and flags match. The mix should recognize the pose it just made from rest.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no comparison for cloned regular expressions
- confidence: sure

## Clamping a frozen array loses the channel metadata carried by its copy
- where: src/engine/fold/fold.ts:222 (bound)
- scenario: Combine the tagged-array and frozen-copy patterns from test/engine/fold/take.test.ts. A channel's copy freezes its fresh array and transfers its unit tag in a WeakMap. With bounds [0, 2.5], fold [2, 3] tagged em. The output becomes [2, 2.5], but the tag is lost because clampIndexed makes an untagged generic copy and bound gives that copy to the channel's copy callback. The bounded pose should retain em.
- evidence: read
- severity: medium
- fix: src/engine/fold/typed-bounds.ts
- size: design
- cause: the clamping copy breaks identity-based metadata before the channel can transfer it
- confidence: sure

## Probe throws on an inherited getter when the channel has a rest
- where: src/engine/fold/fold.ts:335 (foldWith)
- scenario: Adapt the class-based Output in test/engine/fold/stack.test.ts to expose an inherited get aim() returning a number, and use sum() for aim. Pass new Output() to probe as a { aim: number } output. Rest initialization uses assignment and throws on the getter before folding any voice. The same output shape works for a rest-less channel because the reset defines a writable own property over the getter. A rest-backed field should also be initialized as a writable output field.
- evidence: read
- severity: low
- fix: src/engine/fold/blank.ts
- size: function
- cause: rest initialization assigns through the prototype
- confidence: sure

## Mix.pose keeps using a replaced channel copy callback
- where: src/engine/fold/blank.ts:29 (blanks)
- scenario: Construct a mix with an array channel, then install a copy callback that registers the copies in a WeakMap, following the customized vector copy pattern in test/engine/fold/channels.test.ts. Mix.pose() still returns unregistered arrays because blanks captured the earlier copy function at mix construction. A fresh probe uses owned with the channel's current copy and returns a registered array. Mix.pose() promises to make a fresh rest pose using the channel copy.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the pose factory snapshots copy while the fold reads it live
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/fold.ts
src/engine/fold/rest-equality.ts
src/engine/fold/stack.ts
src/engine/fold/take.ts
src/engine/fold/typed-bounds.ts

<!-- done: 5 findings, files read: 6 -->
