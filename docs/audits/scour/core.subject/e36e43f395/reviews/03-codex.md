## Cueing an array with a custom iterator ignores the subjects it yields
- where: src/engine/subject/named.ts:28 (Named.constructor)
- scenario: Pass an array containing A whose Symbol.iterator yields B as cue subjects. The array fast path copies A and asks stagger about A, while passing the same iterator through a generator names B. An Iterable input should name the subjects it yields.
- evidence: read
- severity: low
- fix: src/engine/subject/named.ts
- size: function
- cause: indexed array fast path bypasses iterable protocol
- confidence: sure

## An array's slice implementation can corrupt a voice's subject list
- where: src/engine/subject/named.ts:36 (Named.constructor)
- scenario: Cue a distinct array subclass whose slice returns a filtered array, or whose valid Symbol.species constructor returns an object without array methods. Named uses that result as its internal list, so a subject can disappear, or has can throw calling includes. The cue should copy the yielded subjects into its own ordinary array.
- evidence: read
- severity: low
- fix: src/engine/subject/named.ts
- size: function
- cause: copying through caller-controlled slice and species
- confidence: sure

## Sparse subject arrays are treated as naming undefined by probes but skip it during replacement
- where: src/engine/subject/named.ts:36 (Named.constructor)
- scenario: Cue a tagged voice with a two-element subject array containing A and one hole, in a mix where undefined is a valid subject. The voice reaches undefined because includes treats the hole as undefined, and its cue-time stagger is called for undefined. Replacing just A ends the entire tagged voice because the replacement's every check skips the hole. The tagged voice should keep reaching undefined.
- evidence: read
- severity: low
- fix: src/engine/subject/named.ts
- size: function
- cause: the array copy preserves holes in the normalized subject list
- confidence: sure

## A long array with computed entries can give a voice different subjects for listing and membership
- where: src/engine/subject/named.ts:31 (Named.constructor)
- scenario: Cue nine distinct entries with an indexed getter at index 0 that materializes a new object each time. placesOf indexes the first object, while slice copies the second. The voice is filed and staggered under the second object but rejects it in has and delayOf. Membership and stagger lookup should use the same snapshot as the list.
- evidence: read
- severity: low
- fix: src/engine/subject/named.ts
- size: function
- cause: the list and its index are built from separate reads of caller-owned entries
- confidence: sure

## A collected first object keeps its lane slot and rows until another object is numbered
- where: src/engine/subject/numbers.ts:55 (Numbers.take)
- scenario: In a mix accepting object and string IDs, probe one object and let it be collected after the lanes release their temporary reference. Keep probing and dropping string IDs. subject reports absent for the collected object, but the owner never gets forget for its number, so its lane rows and records can remain in the live mix indefinitely even while the numbering table handles other subjects.
- evidence: read
- severity: low
- fix: src/engine/subject/numbers.ts
- size: function
- cause: a lone weak reference has no cleanup and is checked only on the next object allocation
- confidence: sure

## Renumbering during pull can overwrite a slot that an earlier queued output block still needs
- where: src/engine/subject/renumber.ts:55 (renumber)
- scenario: With a readable lane and distinct values, arrange live subjects at slots 0–16 and 18 with 17 free. Pull the subjects in slot order 1–16, then repeat the subject at 1, then read 0 and 18. On the path that visits changed positions, the first 16 rows queue a contiguous block starting at 1. The repeat renumbers 1 to 17, and the last row renumbers 18 to 1. The queued block stores its original starting slot directly, so flushing it returns the value from 18 for the first row. Both occurrences of the repeated subject should return its own value.
- evidence: read
- severity: medium
- fix: src/engine/subject/renumber.ts, src/engine/lanes/pull/columns.ts
- size: function
- cause: deferred contiguous output reads from mutable lane slots across a renumber
- confidence: likely

## Files read

src/engine/subject/named.ts
src/engine/subject/numbers.ts
src/engine/subject/renumber.ts
src/engine/subject/subject.ts

<!-- done: 6 findings, files read: 4 -->
