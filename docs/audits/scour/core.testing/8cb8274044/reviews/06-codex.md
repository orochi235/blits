## checkPatch reads phase zero with state already stepped past it
- where: src/testing.ts:222 (checkPatch)
- scenario: Check a 100 ms patch with stepMs: 10 and steps: 5 whose step records setting.elapsed and whose at verifies that the last step's elapsed is no greater than its own. In ordinary forward playback from the start, the invariant holds. The checker advances state through elapsed 50, then reads phase 0 with elapsed 0 at timestamp 50 and reports a callback failure.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: phase sweep rewinds elapsed without rewinding the stepped state
- confidence: sure

## checkPatch lets a clone replace a state object without reporting the mutation
- where: src/testing.ts:380 (checkClone), src/testing.ts:366 (packState)
- scenario: A clone preserves the original `state.queue` in an outer reference, replaces `state.queue` with an equal empty array, and returns a separately allocated equal copy. With a live consumer retaining the original queue, future steps work against a different queue. The checker reports no mutation because it compares against the snapshot by shape. The same omission lets pack replace a live nested object.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: input mutation checks omit snapshot origins
- confidence: sure

## checkPatch can flag an unused non-enumerable getter as a throwing channel
- where: src/testing.ts:244 (checkPatch)
- scenario: Return an ordinary delta with enumerable x and a non-enumerable own debug getter, with writes declaring only x. The mix neither warns about debug nor reads it. The checker reports debug as a stray write and invokes its getter while snapshotting, so a getter that refuses inspection also produces an at() threw diagnostic.
- evidence: read
- severity: low
- fix: src/testing.ts
- size: function
- cause: the checker reads every own key even when the engine never consumes it
- confidence: sure

## checkPatch accepts clone and unpack results that make writable state read-only
- where: src/testing.ts:381 (checkClone), src/testing.ts:431 (checkPack)
- scenario: A counter starts as { count: 0 } and increments count in step. Its clone returns Object.freeze({ ...state }), which satisfies the same TypeScript return type. The checker accepts the equal values and distinct references, but a projection that steps that copy throws on the increment. An unpack that returns a frozen counter also passes and breaks the next step after a restore.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: restored state equality ignores property descriptors and extensibility
- confidence: sure

## checkPatch accepts aliases that record copying breaks between keep owners
- where: src/testing.ts:281 (checkPatch)
- scenario: A stateful patch holds a plain counter object in its state and uses two stable keep owners to expose that same counter to two cooperating helpers. Each independent run creates a new counter. The checker validates the kept values individually and accepts the patch, but history's keptOf clones each entry separately, so a helper that writes through one owner no longer updates what the other owner reads after a copy.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: clone checks ignore aliases across separately copied parts of a record
- confidence: sure

## The checker cannot distinguish length-tracking views from fixed-length views
- where: src/testing/deep.ts:124 (viewOf), src/testing/deep.ts:159 (shellOf)
- scenario: Use a 4-byte resizable buffer with a 16-byte cap, as in the checker tests, and put new Uint8Array(buffer) in patch state. A custom clone that copies the resizable buffer and constructs its view with the current explicit length passes the check. When the next step grows the buffer to 8, the original view sees the new bytes and the clone stays at 4. The snapshot itself constructs a fixed-length view and the comparison only sees the current dimensions.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: function
- cause: view snapshots and equality omit length tracking
- confidence: sure

## A valid out-of-bounds DataView can make the checker throw
- where: src/testing/deep.ts:130 (viewOf)
- scenario: A state factory uses a resizable buffer like the one in testing-deep.test.ts and keeps a DataView of its 4-byte header. It shrinks the buffer below the header size while clearing the state and regrows it before the next use. Passing that state into the checker makes viewOf read the out-of-bounds view's byteOffset and throw TypeError during shared-state inspection or snapshotting. The view is still valid to retain and becomes usable when the buffer grows again.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: function
- cause: native DataView dimension getters assume an in-bounds view
- confidence: sure

## Distinct wrappers around an empty growable shared buffer evade alias detection
- where: src/testing/deep.ts:415 (sameStorage)
- scenario: Start a shared buffer at zero bytes with a 16-byte growth cap, using the growable shared-buffer pattern in testing-deep.test.ts, and use structuredClone to copy it as patch state. The clone is a different wrapper, so identity does not catch it, and the byte probe skips the empty buffer. The checker accepts the clone even though growing it and writing to the new space changes the live state's storage too.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: design
- cause: alias detection requires an existing byte
- confidence: sure

## The checker misses different values inside boxed primitives
- where: src/testing/deep.ts:190 (shellOf), src/testing/deep.ts:267 (equal)
- scenario: A patch state includes a Number object holding a gain of 2 and reads it with valueOf(). Its clone constructs a fresh Number holding 0. The wrappers have the same prototype and no own keys, so the checker accepts the clone while the projected gain becomes 0.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: function
- cause: boxed primitive internal values are absent from snapshots and equality
- confidence: sure

## Files read

src/refuse.ts
src/shared.ts
src/testing.ts
src/testing/deep.ts
src/warn.ts

<!-- done: 9 findings, files read: 5 -->
