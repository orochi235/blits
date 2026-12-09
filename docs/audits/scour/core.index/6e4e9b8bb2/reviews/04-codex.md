## checkPatch accepts a clone that breaks sharing between a buffer and its views
- where: src/testing/deep.ts:103 (equal)
- scenario: A patch stores an ArrayBuffer and a Uint8Array view into it. Its clone slices the buffer and independently copies the view's bytes. checkPatch accepts the clone because equal compares only the view's bytes and sharedIn finds no objects shared with the original. Writing through the cloned view should still update the cloned buffer, as it does in the original state.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: snapshots and equality treat view backing storage independently of the object graph
- confidence: sure

## checkPatch misses changes to SharedArrayBuffer contents
- where: src/testing/deep.ts:28 (shellOf)
- scenario: A patch changes a byte of a subject's SharedArrayBuffer via a Uint8Array. The original and snapshot compare equal because the snapshot holds only a prototype shell and equal never compares SharedArrayBuffer bytes. The mutation should be reported.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: buffer handling recognizes only ArrayBuffer
- confidence: sure

## checkPatch misses private state changes in class instances
- where: src/testing/deep.ts:114 (equal)
- scenario: A patch state is an instance of a Counter with a private #count, an increment method and a public count getter. A custom clone returns a fresh Counter at zero after step increments the original. checkPatch accepts it because the prototypes and own keys match even though the clone reads a different count.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: design
- cause: reflective equality cannot observe private fields and silently treats the comparison as conclusive
- confidence: sure

## checkPatch misses changes to a subject's property descriptors
- where: src/testing/deep.ts:119 (equal)
- scenario: A patch's at freezes a plain subject such as { id: 'a' }. The subject's fields become non-writable and non-configurable, but checkPatch still accepts it because equal ignores descriptor flags and extensibility. The checker should report that the patch changed its subject.
- evidence: read
- severity: low
- fix: src/testing.ts
- size: function
- cause: mutation verification uses value equality instead of comparing captured object metadata
- confidence: sure

## The standalone keep helper recurses when a mix would stop at the second call
- where: src/testing.ts:34 (setting)
- scenario: Two patch helpers each initialize a kept value by calling the other helper. In a live mix the second entry for the same owner throws the explicit recursive-initialization error and unwinds. With the documented standalone setting helper, neither owner enters the map until its initializer finishes, so it recurses until the stack overflows.
- evidence: read
- severity: low
- fix: src/engine/voice/setting.ts
- size: function
- cause: standalone keep omits the in-progress marker and error cleanup
- confidence: sure

## Cue ease makes endless patches fail to play
- where: src/show.ts:65 (eased)
- scenario: A show adds ease to a cue whose kind returns an Infinity-duration patch, the endless form used in test/engine/voice/handle.test.ts. Its phase always reads 0. play nevertheless supplies a curve-only remap, and remapFor rejects the implicit [0, Infinity] window. A phase-less patch should play unchanged when given ease without a window.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: phase detection treats an infinite duration as a finite pass
- confidence: sure

## A layered show cue can retain several voices bearing the cue's name
- where: src/show.ts:183 (playKind)
- scenario: The named cue "glow" layers two factory voices that already carry the name "glow", for example when layering copies of a base spec. play overwrites the first name and leaves the second intact. marks then sees two named starts and anchors can select a helper voice's timing. The show documentation promises only the first voice carries the cue's name.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: applying the cue name to the first voice leaves matching names on later voices
- confidence: sure

## A kind voice can declare replaces even though play always gives it a forbidden anchor
- where: src/show.ts:182 (playKind)
- scenario: A factory returns a fresh spring with explicit subjects and replaces: 'drag', which KindVoice accepts. Even a cue at time 0 gets an anchor, so the stock mix always throws that replaces needs to start at its cue without an anchor. The factory type should exclude this option if show playback cannot honor it.
- evidence: read
- severity: medium
- fix: src/types/show.ts
- size: design
- cause: kind cue factory inherits options that require immediate unanchored placement
- confidence: sure

## play rejects an explicitly undefined score from a typed kind factory
- where: src/show.ts:87 (voicesOf)
- scenario: A factory uses a shared voice-building helper, spreads its result and clears score with score: undefined to leave routing to the show. This typechecks as KindVoice under the repository's TypeScript configuration. play still throws that the kind supplied a score, even though the value gives it no score override.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: presence check conflates an undefined option with an override
- confidence: sure

## checkPatch samples impossible phases and timestamps for endless patches
- where: src/testing.ts:138 (checkPatch)
- scenario: A library checks an Infinity-duration hold patch like the one in test/engine/voice/handle.test.ts. A time-dependent patch can handle phase 0 at finite timestamps and throw at Infinity when converting a timestamp to an ISO date. The mix supplies phase 0 indefinitely, but checkPatch samples phases 0.25 through 1 with an infinite timestamp and reports a spurious callback failure.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: phase sampling treats Infinity as a bounded pass
- confidence: sure

## checkPatch accepts a kit that rejects the patch's motion
- where: src/testing.ts:102 (checkPatch)
- scenario: A library tests a bounded glide against a quat channel of the same name. fitsKit only checks the channel declarations, so checkPatch can report no problem, but cue rejects the bound when motionChannel checks the quaternion's space. The kit check should report that the documented combination cannot be cued.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: testing checks structural kit compatibility without motion channel validation
- confidence: sure

## checkPatch can throw when subject data comes from another browser realm
- where: src/testing/deep.ts:13 (typedBaseOf)
- scenario: A host checks a patch with a subject that carries a Uint8Array created by a same-origin iframe. ArrayBuffer.isView accepts it, but its prototype chain never visits this realm's typed-array prototype. The walk reaches null and Object.getPrototypeOf throws before the checker calls the patch.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: typed array recognition mixes a cross-realm predicate with a realm-specific prototype sentinel
- confidence: sure

## Checking a fresh spring can make its subsequent replaces cue fail
- where: src/testing.ts:146 (checkPatch)
- scenario: A patch author checks a fresh spring against the same subject they then cue with replaces: 'drag'. The check's call to spring.at creates a motion slot for the subject. checkReplaces then refuses the cue because the spring has already met that subject. A checker on the spring should leave it eligible for the same cue it could take before the check.
- evidence: read
- severity: medium
- fix: src/values/motion/motion.ts
- size: function
- cause: the checker samples the original motion through its state-allocating live entry point
- confidence: sure

## A throw at one phase erases stray-write findings from the other phases
- where: src/testing.ts:142 (checkPatch)
- scenario: A patch whose writes is ['x'] returns { x: 1, y: 1 } at phase 0 and throws at phase 0.5. Both runs discard their entire sample arrays at the throw. checkPatch reports only the exception and never reports the stray y it already sampled, or examines phases after the throw.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: exception handling wraps the whole phase sweep instead of each read
- confidence: sure

## checkPatch does not exercise the default state clone
- where: src/testing.ts:171 (checkPatch)
- scenario: A state factory returns a new object containing a helper function each time, and the patch supplies no clone callback. checkPatch can report no problem because the state and output are repeatable. The documented default structuredClone refuses the helper function when the engine needs a copy for a read at another time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clone validation skips patches that rely on the default clone path
- confidence: sure

## Files read

src/gpu.ts
src/index.ts
src/lean.ts
src/shared.ts
src/show.ts
src/testing.ts
src/testing/deep.ts
src/types.ts
src/warn.ts
<!-- done: 15 findings, files read: 9 -->
