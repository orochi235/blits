## checkPatch rejects independent clones of callbacks carrying mutable state
- where: src/testing/deep.ts:224 (snapshot), src/testing/deep.ts:310 (equal)
- scenario: A patch keeps a callable counter created with Object.assign(() => {}, { count: 0 }). Its custom clone calls the same factory and copies count so each state can update its counter independently. The baseline retains the original function and equality requires the cloned callback to be the same function. Returning the original function fails the shared-state check because count is writable, so neither implementation can pass.
- evidence: read
- severity: medium
- size: design
- cause: clone equality treats callbacks with own state as opaque identities
- confidence: sure

## Historical snapshots let later callback data writes rewrite earlier samples
- where: src/testing/deep.ts:224 (snapshot), src/testing/deep.ts:310 (equal)
- scenario: A patch returns a callback-valued field and changes the returned callback's own count between samples. A replay that produces a different count at an earlier sample but later converges can pass checkPatch's sample comparison when the patch reuses the callback. Each saved sample still points to the callable and equality then considers only identity. The checker should preserve and compare the own data at each sample, as it does for an object counter.
- evidence: read
- severity: medium
- size: design
- cause: ordinary snapshots retain live callable data by reference
- confidence: sure

## Subject mutation checks count class statics and callback methods as state
- where: src/testing/deep.ts:245 (snapshot), src/testing/deep.ts:389 (equal)
- scenario: Give checkPatch a subject with a property naming a class, as the existing clone tests do for patch state. Its patch updates a public static counter on that class while leaving the subject's reference intact. The identity snapshot copies the class's own properties and equality reports a subject mutation. The Behavior entry on callable state excludes class statics and callable methods. The same path reports replacing an attached callback method even though that entry expressly excludes it.
- evidence: read
- severity: low
- size: function
- cause: identity snapshots and equality bypass the callable data filter
- confidence: sure

## A clone can replace a shared backing buffer with an ordinary buffer without detection
- where: src/testing/deep.ts:299 (equal)
- scenario: A patch holds a single Int32Array backed by a fixed SharedArrayBuffer so its worker-side consumer can call Atomics.wait on the view. A custom clone returns Int32Array.from(state.view), which preserves the bytes but uses an ordinary ArrayBuffer. The checker accepts the independent copy even though Atomics.wait on it throws. A compact copy of a lone view can preserve its backing kind without preserving its offset.
- evidence: read
- severity: medium
- size: line
- cause: lone views compare bytes without comparing backing kind
- confidence: sure

## Files read

src/testing/deep.ts

<!-- done: 4 findings, files read: 1 -->
