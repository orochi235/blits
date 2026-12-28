## The clone checker accepts callbacks with different inherited prototype behavior
- where: src/testing/deep.ts:515 (untouched)
- scenario: A patch keeps a factory-created function with a numeric count property, as in the callable clone tests. The function returns an object created with its own prototype. Set that prototype's parent with Object.setPrototypeOf so the returned object inherits a read method. If clone rebuilds the function and copies count but forgets to set the prototype's parent, checkPatch can accept it even though calling the clone now returns an object without read. Both function prototypes have only their own constructor, so untouched accepts both without inspecting their parents.
- evidence: read
- severity: low
- fix:
- size: function
- cause: default prototype test ignores inheritance
- confidence: sure

## Files read

src/testing/deep.ts

<!-- done: 1 findings, files read: 1 -->
