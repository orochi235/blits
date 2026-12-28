## Clone checking accepts a copy that splits shared memory behind distinct wrappers
- where: src/testing/deep.ts:229 (snapshot), src/testing/deep.ts:295 (equal)
- scenario: Use the nonempty SharedArrayBuffer and structuredClone wrapper pattern from test/values/motion/testing-deep.test.ts to keep two views of the same bytes in patch state. A custom clone allocates one independent buffer per view and copies both views' bytes. The checker accepts it because the snapshot already split the storage by wrapper identity, equality counts views by wrapper identity, and sharedIn only checks for sharing across the two graphs. A write through one view in the accepted clone no longer appears through the other.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: backing storage identity is tracked by wrapper identity within each graph
- confidence: sure

## A concurrent write and restore can hide shared storage from the clone checker
- where: src/testing/deep.ts:589 (sameStorage)
- scenario: Use the same nonempty buffer, structuredClone wrapper and concurrent writer exercised by test/values/motion/testing-deep.test.ts. After xor installs the probe, the writer stores another byte, the source load reads it, and the writer restores the probe value before the copy load. The two wrappers address the same byte, but the two loads disagree and the second matches the probe, so sameStorage returns false immediately. A clone with two wrappers over the same live memory can escape the sharing diagnostic.
- evidence: read
- severity: low
- fix:
- size: design
- cause: two separate loads treat a restored probe as evidence that it was undisturbed
- confidence: sure

## A callback clone can silently drop its constructor prototype's inheritance
- where: src/testing/deep.ts:515 (untouched)
- scenario: Extend the ordinary function-with-data factory in test/values/motion/testing-deep.test.ts so its function prototype inherits from a base prototype with a method. Recreate the function with the same source, name, length and count but omit the prototype inheritance setup in clone(). Each prototype's only own key is constructor, so both are accepted as untouched even though instances constructed by the clone lose the inherited method. The callback copy rule requires the prototypes to read the same.
- evidence: read
- severity: low
- fix:
- size: function
- cause: default prototype test checks own keys without checking the parent prototype
- confidence: sure

## Files read

src/testing/deep.ts

<!-- done: 3 findings, files read: 1 -->
