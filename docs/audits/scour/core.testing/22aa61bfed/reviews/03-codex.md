## The default clone check accepts a state whose prototype is lost
- where: src/testing.ts:203 (checkPatch)
- scenario: A state factory returns a fresh instance of a class with a numeric counter and an increment method on its prototype. Without a custom clone, the engine's default clone returns a plain object with the counter, so a read that calls the increment method on restored state fails. The checker discards the clone and reports success because cloning itself did not throw.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: default clone result discarded
- confidence: sure

## A check with a kit accepts a wave whose depth channel is missing from writes
- where: src/testing.ts:120 (checkPatch)
- scenario: Spread a wave with depth on x and y into a copy that declares only x in writes and replaces at with a callback returning only x. With a kit containing both channels, the checker accepts the declared writes and clean deltas. Cue rejects the same patch because the retained wave plan still declares depth on y.
- evidence: read
- severity: medium
- fix: src/testing.ts, src/engine/voice/cue.ts
- size: function
- cause: cue and testing use different patch validation
- confidence: sure

## Step checks ignore state accumulated through keep
- where: src/testing.ts:196 (checkPatch)
- scenario: Following the keep-in-step pattern in test/values/motion/testing.test.ts, a patch with void declared state keeps a counter whose step adds a random value. Its at callback returns a constant channel value. The step runs land on different kept counters, but both explicit states are undefined and checkPatch reports success.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: determinism comparison omits the keep store
- confidence: sure

## Clone and pack can mutate state descriptors without a mutation report
- where: src/testing.ts:227 (checkClone), src/testing.ts:256 (checkPack)
- scenario: A custom clone makes a copy of a plain counter state, freezes the input, and returns the copy. A pack callback can likewise freeze its input and return the same numeric fields for unpack. Both mutation checks compare values without descriptors or extensibility and give a clean report, even though the next step cannot update the frozen counter.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: line
- cause: mutation comparisons disable descriptor checks
- confidence: sure

## Byte comparison accepts clones that break aliases between views
- where: src/testing/deep.ts:16 (copyView), src/testing/deep.ts:115 (equal)
- scenario: A patch keeps a Uint8Array and a DataView over the same buffer. Its clone copies each view into its own buffer. At clone time the bytes match, so checkPatch accepts it. A subsequent write through the typed array no longer reaches the DataView. Snapshots also split those buffers, so the comparison has no record of the original alias.
- evidence: read
- severity: medium
- fix: src/testing/deep.ts
- size: design
- cause: view backing buffers omitted from snapshot and equality graphs
- confidence: sure

## Snapshot and equality ignore properties attached to buffers and views
- where: src/testing/deep.ts:28 (keysOf), src/testing/deep.ts:114 (equal)
- scenario: A caller uses Object.assign to attach a mutable metadata object to a Uint8Array in its subject. A patch changes the metadata but leaves the bytes intact. The checker misses the subject mutation because it drops custom own properties. The same omission lets separate views in fresh states share an attached metadata object without detection.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: function
- cause: byte containers bypass own-property traversal
- confidence: sure

## Omitted state and host fields are typed as present
- where: src/testing.ts:24 (setting), src/testing.ts:69 (CheckOptions)
- scenario: A library author follows the README's direct at call with a patch whose setting requires a counter state and writes setting<Counter>({ weight: 0.5 }). The call typechecks, but reading setting.state.n throws because the helper inserted undefined. The same problem applies to a required host, and checkPatch allows its omission even when at uses it.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: design
- cause: unconditional generic return types for optional required data
- confidence: sure

## A motion sample bypasses the supplied kit's runtime shape constraints
- where: src/testing.ts:165 (checkPatch)
- scenario: A spring on a numeric channel accepts a per-subject target. With a channel typed number | number[] and a scalar rest, let the supplied subject select a two-number target and start. Cue's initial check cannot infer the callback's return kind. The cued motion rejects that subject when it initializes, while checkPatch uses a scratch motion without the kit binding and accepts its vector.
- evidence: read
- severity: medium
- fix: src/testing.ts, src/engine/voice/cue.ts
- size: function
- cause: scratch motion lacks cue channel configuration
- confidence: sure

## Testing a live motion skips its initialization callbacks
- where: src/testing.ts:163 (checkPatch)
- scenario: Cue and sample a spring whose from callback reads a subject's current pose. After the application clears that pose, run checkPatch for the same subject to check whether a new run can start with its current data. The checker reads the existing slot and never calls from, so it returns success even if starting a fresh run would throw. The same check on an unused instance would report the throw.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: samples depend on existing runtime slots
- confidence: sure

## Removing a private field from the unpacked state can pass a round trip
- where: src/testing.ts:265 (checkPack)
- scenario: Use the Counter with a private value and a public getter from test/values/motion/testing-deep.test.ts. Give it a correct clone and pack, but have unpack construct a Counter with a fixed zero instead of using the packed value. The restored counter's getter returns zero, yet equality only sees matching prototypes and zero own properties. The same test fixture already supplies a pack callback that exposes the difference.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: unpacked state is never compared in its packed representation
- confidence: sure

## Cross-realm collections and buffers lose their contents in comparisons
- where: src/testing/deep.ts:35 (shellOf), src/testing/deep.ts:108 (equal)
- scenario: Use the cross-realm subject pattern from test/values/motion/testing-deep.test.ts with a Map created in the other realm. When at updates an entry, neither the snapshot nor equality visits entries because the foreign map fails the local instanceof check. Standalone buffers, dates, sets and regexps from that realm have the same issue for their internal data.
- evidence: read
- severity: low
- fix: src/testing/deep.ts
- size: design
- cause: built-in detection relies on the current realm's constructors
- confidence: sure

## A patch without a step can be diagnosed as taking a nondeterministic step
- where: src/testing.ts:198 (checkPatch)
- scenario: A patch uses state to allocate a unique per-instance diagnostic ID and at returns a constant delta. The allocations are independent and the patch has no step callback, but the checker compares the IDs and reports that step landed somewhere else from the same start. With a step present, different initial values are also attributed to the step without first comparing the starts.
- evidence: read
- severity: low
- fix: src/testing.ts
- size: function
- cause: landing comparison assumes equivalent starts and an executed step
- confidence: sure

## A clone can keep sharing memory through a distinct SharedArrayBuffer object
- where: src/testing/deep.ts:214 (sharedIn)
- scenario: A patch state owns a SharedArrayBuffer for numeric data and uses structuredClone as its custom clone. The two buffer wrappers are distinct and have equal bytes, so checkPatch accepts the clone. Writing the copied state through a view also changes the original state because structuredClone retains the backing memory.
- evidence: read
- severity: low
- fix: src/testing.ts, src/testing/deep.ts
- size: design
- cause: sharing check compares buffer wrapper identity only
- confidence: sure

## A transient subject mutation can vanish before the checker compares it
- where: src/testing.ts:210 (checkPatch)
- scenario: At phase zero, a patch sorts a subject's list in place to derive its delta. At phase one it restores the original order. The sequence runs twice and ends with the subject identical to its initial snapshot, so no mutation is reported. A real mix can read phase zero and leave the list reordered for other consumers.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: subject mutation checked only after all callbacks
- confidence: sure

## Keyframe samples ignore the supplied kit's interpolator
- where: src/testing.ts:161 (checkPatch)
- scenario: Build a two-stop keys patch without an authoring kit and pass checkPatch the custom kit it will play on. If the kit's lerp throws at the midpoint for the two ordinary stop values, checkPatch returns no problems because standalone at uses its fallback interpolator. A cued read passes the kit's lerps to readKeys and throws at that midpoint.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: function
- cause: opts.kit is used for validation and omitted during keyframe sampling
- confidence: sure

## Zero stepMs simulates repeated steps at a single frame
- where: src/testing.ts:149 (checkPatch)
- scenario: Run checkPatch with stepMs: 0 on a patch that tracks the last timestamp at which it stepped and rejects a second step at that timestamp. A mix with stepMs: 0 invokes step once per sampled frame with the elapsed frame gap. The checker instead invokes step 30 times at timestamp zero with dt zero and reports a failure from a sequence the mix never supplies.
- evidence: read
- severity: medium
- fix: src/testing.ts
- size: design
- cause: zero interval treated as a fixed tick instead of a per-frame step
- confidence: sure

## Files read

src/testing.ts
src/testing/deep.ts

<!-- done: 16 findings, files read: 2 -->
